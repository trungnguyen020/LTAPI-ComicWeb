import fs from "fs";
import path from "path";

import Database from 'better-sqlite3';

async function main() {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  const apiKey = config.apiKey;

  const dbPath = path.join(process.cwd(), 'data', 'manga.db');
  const db = new Database(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT,
      role TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const insertUser = db.prepare('INSERT OR REPLACE INTO users (id, email, role) VALUES (?, ?, ?)');

  async function createUser(email, password, displayName, role) {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true })
    });
    const data = await res.json();
    
    let idToken = data.idToken;
    let localId = data.localId;
    
    if (data.error && data.error.message === "EMAIL_EXISTS") {
      console.log(`${email} already exists. Attempting login...`);
      const loginRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true })
      });
      const loginData = await loginRes.json();
      if (!loginData.error) {
        idToken = loginData.idToken;
        localId = loginData.localId;
      }
    } else if (data.error) {
      console.error(`Error creating ${email}:`, data.error.message);
      return;
    }

    if (idToken) {
      await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:update?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, idToken, returnSecureToken: true })
      });
      console.log(`Successfully processed ${email} with ID: ${localId}`);
      insertUser.run(localId, email, role);
      return localId;
    }
  }

  await createUser("admin@gmail.com", "Abc@123", "System Admin", "admin");
  await createUser("thot@gmail.com", "Abc@123", "Uploader User", "uploader");
}

main().catch(console.error);
