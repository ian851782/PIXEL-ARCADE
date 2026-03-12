import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database("leaderboard.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game TEXT NOT NULL,
    playerName TEXT NOT NULL,
    score INTEGER NOT NULL,
    isBot INTEGER DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Migration: Add isBot column if it doesn't exist
try {
  db.prepare("ALTER TABLE scores ADD COLUMN isBot INTEGER DEFAULT 0").run();
} catch (e) {
  // Column already exists
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.get("/api/leaderboard/:game", (req, res) => {
    const { game } = req.params;
    
    // Logic: Show top human scores (best per player) + only the single highest bot score
    const scores = db.prepare(`
      SELECT playerName, score, createdAt, isBot
      FROM (
        -- Top human scores (best per player)
        SELECT playerName, MAX(score) as score, MAX(createdAt) as createdAt, 0 as isBot
        FROM scores 
        WHERE game = ? AND isBot = 0
        GROUP BY playerName
        
        UNION ALL
        
        -- Single best bot score
        SELECT 'ROBOT MASTER' as playerName, MAX(score) as score, MAX(createdAt) as createdAt, 1 as isBot
        FROM scores
        WHERE game = ? AND isBot = 1
        HAVING score IS NOT NULL
      )
      ORDER BY score DESC 
      LIMIT 10
    `).all(game, game);
    res.json(scores);
  });

  app.post("/api/leaderboard", (req, res) => {
    const { game, playerName, score, isBot } = req.body;
    if (!game || !playerName || score === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    db.prepare("INSERT INTO scores (game, playerName, score, isBot) VALUES (?, ?, ?, ?)").run(
      game, 
      playerName, 
      score, 
      isBot ? 1 : 0
    );
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
