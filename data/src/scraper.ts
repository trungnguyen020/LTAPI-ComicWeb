/**
 * Script để lấy dữ liệu từ nettruyen
 * 
 * Lưu ý: Việc lấy dữ liệu (cào/scrape) trực tiếp có thể gặp rào cản từ Cloudflare
 * hoặc các công nghệ chống bot của trang web. Chạy script này trên máy cá nhân (Local)
 * bằng lệnh: `npx tsx src/scraper.ts`
 */

import axios from 'axios';
import * as cheerio from 'cheerio';
import db from './db.js'; // SQLite Database

const BASE_URL = 'https://nettruyen.gg/trang-chu';

async function fetchMangaData() {
  try {
    console.log('Đang truy cập nettruyen.gg...');
    // Cài đặt User-Agent để tránh bị block cơ bản
    const response = await axios.get(BASE_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36'
      }
    });

    const $ = cheerio.load(response.data);
    const mangas: any[] = [];

    // Chọn phần tử chứa các truyện (Cần điều chỉnh selector chính xác theo DOM của web)
    $('.item').slice(0, 30).each((index, element) => {
      const titleElement = $(element).find('.title a');
      const title = titleElement.text().trim();
      const url = titleElement.attr('href');
      const thumbnail = $(element).find('.image img').attr('src');
      
      const tags: string[] = [];
      $(element).find('.message_main').each((i, el) => {
          tags.push($(el).text().trim());
      });

      if (title && url) {
        mangas.push({
          title,
          url,
          thumbnail,
          tags,
          description: 'Mô tả truyện (có thể lấy từ trang chi tiết)'
        });
      }
    });

    console.log(`Đã lấy được ${mangas.length} truyện từ trang chủ.`);

    // Insert vào Database SQLite
    const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)');
    const insertManga = db.prepare('INSERT INTO mangas (title, thumbnail, description, url) VALUES (?, ?, ?, ?)');
    const insertMangaTag = db.prepare('INSERT INTO manga_tags (manga_id, tag_id) VALUES (?, ?)');
    const getTagId = db.prepare('SELECT id FROM tags WHERE name = ?');

    // Mở transaction để insert nhanh
    const insertTransaction = db.transaction((mangaList: any[]) => {
      for (const manga of mangaList) {
        // Thêm truyện
        const mangaInfo = insertManga.run(manga.title, manga.thumbnail, manga.description, manga.url);
        const mangaId = mangaInfo.lastInsertRowid;

        // Thêm Tags
        for (const tag of manga.tags) {
          insertTag.run(tag);
          const tagRow = getTagId.get(tag) as { id: number };
          if (tagRow) {
             insertMangaTag.run(mangaId, tagRow.id);
          }
        }
      }
    });

    insertTransaction(mangas);
    console.log('Đã lưu thành công vào Database SQLite.');

  } catch (error) {
    console.error('Lỗi khi lấy dữ liệu. Web có thể đang chặn Bot/Cloudflare:', error);
  }
}

// Bỏ comment dòng dưới để chạy trực tiếp
// fetchMangaData();
export { fetchMangaData };
