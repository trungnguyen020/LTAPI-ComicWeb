const Database = require('better-sqlite3');
const db = new Database('./data/manga.db');
const users = db.prepare("SELECT * FROM users WHERE role='admin'").all();
console.log(users);
