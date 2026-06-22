import Database from 'better-sqlite3';

const db = new Database('database.sqlite');

async function seedRealData() {
  const mangaCount = db.prepare('SELECT COUNT(*) as count FROM mangas').get() as { count: number };
  
  if (mangaCount.count > 0) {
    console.log('Database already has data. Dropping and re-seeding...');
    db.exec(`
      DELETE FROM chapter_images;
      DELETE FROM chapters;
      DELETE FROM manga_tags;
      DELETE FROM tags;
      DELETE FROM mangas;
    `);
  }

  console.log('Fetching real data from public manga API (OTruyen)...');
  
  try {
    const res = await fetch('https://otruyenapi.com/v1/api/home');
    const data = await res.json();
    const items = data.data.items.slice(0, 30); // Lấy 30 truyện
    const cdnBase = data.data.APP_DOMAIN_CDN_IMAGE;

    const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)');
    const getTag = db.prepare('SELECT id FROM tags WHERE name = ?');
    const insertManga = db.prepare('INSERT INTO mangas (title, thumbnail, description, url) VALUES (?, ?, ?, ?)');
    const insertMangaTag = db.prepare('INSERT INTO manga_tags (manga_id, tag_id) VALUES (?, ?)');
    const insertChapter = db.prepare('INSERT INTO chapters (manga_id, title, chapter_number, url) VALUES (?, ?, ?, ?)');
    
    // We will do a transaction to speed up
    const seedTx = db.transaction(async () => {
      let count = 0;
      for (const item of items) {
        count++;
        console.log(`[${count}/30] Fetching details for: ${item.name}...`);
        
        try {
          const detailRes = await fetch(`https://otruyenapi.com/v1/api/truyen-tranh/${item.slug}`);
          const detailData = await detailRes.json();
          const detailItem = detailData.data.item;

          const thumbnail = `${cdnBase}/${detailItem.thumb_url}`;
          const description = detailItem.content.replace(/(<([^>]+)>)/gi, ""); // Strip HTML
          const mangaInfo = insertManga.run(detailItem.name, thumbnail, description, `https://otruyen.cc/truyen-tranh/${item.slug}`);
          const mangaId = mangaInfo.lastInsertRowid;

          // Tags
          if (detailItem.category) {
            for (const cat of detailItem.category) {
              insertTag.run(cat.name);
              const tagRow = getTag.get(cat.name) as { id: number };
              if (tagRow) {
                insertMangaTag.run(mangaId, tagRow.id);
              }
            }
          }

          // Chapters (just take the first 10 to avoid huge db size)
          if (detailItem.chapters && detailItem.chapters.length > 0) {
            const serverData = detailItem.chapters[0].server_data;
            let currentChNum = 1;
            for (const ch of serverData.slice(0, 50)) {
              // Store the OTruyen chapter API URL inside our chapter's url field so we can fetch images dynamically
              const chNumber = parseFloat(ch.chapter_name) || currentChNum;
              insertChapter.run(mangaId, ch.filename, chNumber, ch.chapter_api_data);
              currentChNum++;
            }
          }
        } catch (err) {
          console.error(`Failed to fetch ${item.name}:`, err);
        }
      }
    });

    // Execute the async transaction manually
    let count = 0;
    for (const item of items) {
      count++;
      console.log(`[${count}/30] Fetching details for: ${item.name}...`);
      try {
        const detailRes = await fetch(`https://otruyenapi.com/v1/api/truyen-tranh/${item.slug}`);
        const detailData = await detailRes.json();
        const detailItem = detailData.data.item;

        const thumbnail = `${cdnBase}/uploads/comics/${detailItem.thumb_url}` || `${cdnBase}/${detailItem.thumb_url}`;
        const description = detailItem.content.replace(/(<([^>]+)>)/gi, ""); // Strip HTML
        const mangaInfo = insertManga.run(detailItem.name, thumbnail, description, `https://otruyen.cc/truyen-tranh/${item.slug}`);
        const mangaId = mangaInfo.lastInsertRowid;

        if (detailItem.category) {
          for (const cat of detailItem.category) {
            insertTag.run(cat.name);
            const tagRow = getTag.get(cat.name) as { id: number };
            if (tagRow) {
              insertMangaTag.run(mangaId, tagRow.id);
            }
          }
        }

        if (detailItem.chapters && detailItem.chapters.length > 0) {
          const serverData = detailItem.chapters[0].server_data;
          let currentChNum = 1;
          for (const ch of serverData.slice(0, 50)) {
            const chNumber = parseFloat(ch.chapter_name) || currentChNum;
            insertChapter.run(mangaId, ch.filename, chNumber, ch.chapter_api_data);
            currentChNum++;
          }
        }
      } catch (err) {
        console.error(`Failed to fetch ${item.name}`);
      }
    }

    console.log('Successfully seeded 30 comics with chapters!');
  } catch (err) {
    console.error('Failed to seed real data:', err);
  }
}

seedRealData();
