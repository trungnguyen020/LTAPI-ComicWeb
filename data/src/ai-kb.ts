import fs from 'fs';
import path from 'path';

export const generateAiKnowledgeBase = (db: any) => {
  try {
    const mangas = db.prepare('SELECT id, title, description, author, status FROM mangas').all();
    const formatted = mangas.map((m: any) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      author: m.author,
      status: m.status
    }));
    fs.writeFileSync(path.join(process.cwd(), 'mangas_for_ai.json'), JSON.stringify(formatted, null, 2));
    console.log('AI Knowledge base generated to mangas_for_ai.json', formatted.length, 'mangas');
    return formatted;
  } catch (error) {
    console.error('Failed to generate AI Knowledge Base', error);
    return [];
  }
};
