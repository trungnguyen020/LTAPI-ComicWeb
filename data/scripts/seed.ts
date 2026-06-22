import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch'; // or use global fetch starting Node 18
import db from '../src/db.js';

async function seed() {
  console.log('Ensure data directory exists...');
  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  console.log('Fetching tags...');
  try {
    const tagsRes = await fetch('https://otruyenapi.com/v1/api/the-loai');
    const tagsData: any = await tagsRes.json();
    const tags = tagsData.data.items;

    const insertTag = db.prepare('INSERT OR IGNORE INTO tags (id, name) VALUES (?, ?)');
    for (const tag of tags) {
      insertTag.run(tag.slug, tag.name);
    }
    console.log(`Saved ${tags.length} tags.`);
  } catch (err: any) {
    console.error('Failed to fetch tags', err.message);
  }

  console.log('Fetching top 30 hottest mangas...');
  try {
    const limit = 30;
    const mangasRes = await fetch('https://otruyenapi.com/v1/api/danh-sach/truyen-moi?page=1');
    const mangasData: any = await mangasRes.json();
    
    let mangas = mangasData.data.items;
    if (mangas.length < limit) {
      const p2Res = await fetch('https://otruyenapi.com/v1/api/danh-sach/truyen-moi?page=2');
      const p2Data: any = await p2Res.json();
      mangas = [...mangas, ...p2Data.data.items];
    }
    mangas = mangas.slice(0, limit);

    const domain = mangasData.data.APP_DOMAIN_CDN_IMAGE;

    const insertManga = db.prepare('INSERT OR REPLACE INTO mangas (id, title, thumbnail, description, status, views, rating, author) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    const insertMangaTag = db.prepare('INSERT OR IGNORE INTO manga_tags (manga_id, tag_id) VALUES (?, ?)');
    const insertChapter = db.prepare('INSERT OR REPLACE INTO chapters (id, manga_id, title, chapter_number, url) VALUES (?, ?, ?, ?, ?)');
    const insertImage = db.prepare('INSERT INTO chapter_images (chapter_id, image_url, page_number) VALUES (?, ?, ?)');

    for (let i = 0; i < mangas.length; i++) {
      const basicManga = mangas[i];
      // Check if already seeded fully
      const existingChapters = db.prepare('SELECT COUNT(*) as c FROM chapters WHERE manga_id = ?').get(basicManga.slug) as any;
      if (existingChapters.c > 0) {
        console.log(`[${i+1}/${mangas.length}] Skipping ${basicManga.slug}, already seeded.`);
        continue;
      }

      console.log(`[${i+1}/${mangas.length}] Fetching details for ${basicManga.slug}...`);
      
      const detailRes = await fetch(`https://otruyenapi.com/v1/api/truyen-tranh/${basicManga.slug}`);
      const detailData: any = await detailRes.json();
      
      if (detailData.status !== 'success') continue;

      const item = detailData.data.item;
      insertManga.run(
        item.slug,
        item.name,
        `${domain}/uploads/comics/${item.thumb_url}`,
        item.content || '',
        item.status || 'Ongoing',
        Math.floor(Math.random() * 1000000), 
        4.5 + Math.random() * 0.5, 
        Array.isArray(item.author) ? item.author.join(', ') : (item.author || 'Updating')
      );

      if (item.category) {
        for (const cat of item.category) {
          db.prepare('INSERT OR IGNORE INTO tags (id, name) VALUES (?, ?)').run(cat.slug, cat.name);
          insertMangaTag.run(item.slug, cat.slug);
        }
      }

      if (item.chapters && item.chapters.length > 0) {
        const server = item.chapters[0].server_data;
        const toFetch = server.slice(0, 10); // LIMIT TO LATEST 10 CHAPTERS TO SAVE SEEDING TIME
        console.log(`  Found ${server.length} chapters. Fetching latest 10...`);
        
        // parallelize fetching chapter images to speed up
        const chunks = [];
        for (let j = 0; j < toFetch.length; j += 5) chunks.push(toFetch.slice(j, j + 5));

        for (const chunk of chunks) {
          await Promise.all(chunk.map(async (ch: any) => {
            const chapterId = ch.chapter_api_data.split('/').pop();
            const pNumber = parseFloat(ch.chapter_name) || 0;
            
            insertChapter.run(chapterId, item.slug, ch.filename, pNumber, ch.chapter_api_data);

            try {
              const cRes = await fetch(ch.chapter_api_data);
              const cData: any = await cRes.json();
              if (cData.status === 'success') {
                const cDomain = cData.data.domain_cdn;
                const cPath = cData.data.item.chapter_path;
                const cImages = cData.data.item.chapter_image;
                
                db.prepare('DELETE FROM chapter_images WHERE chapter_id = ?').run(chapterId);
                const imgInsertMany = db.transaction((images: any) => {
                  images.forEach((img: any) => {
                    const url = `${cDomain}/${cPath}/${img.image_file}`;
                    insertImage.run(chapterId, url, img.image_page || 0);
                  });
                });
                imgInsertMany(cImages);
              }
            } catch (err: any) {
              console.error(`  Failed chunk chapter ${chapterId}`);
            }
          }));
        }
      }
    }
    console.log('Seed fully completed.');
  } catch (err: any) {
    console.error('Failed top level seed', err.message);
  }
}

seed().catch(console.error);
