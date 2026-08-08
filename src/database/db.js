import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { config } from '../config/index.js';

let dbInstance = null;

export async function getDb() {
  if (!dbInstance) {
    dbInstance = await open({
      filename: config.dbPath,
      driver: sqlite3.Database
    });
  }
  return dbInstance;
}

export async function initDb() {
  const db = await getDb();

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id TEXT PRIMARY KEY,
      username TEXT,
      role TEXT DEFAULT 'Finance Professional',
      watchlist TEXT DEFAULT '["AAPL", "MSFT", "NVDA", "GOOGL"]',
      insight_types TEXT DEFAULT '["Market news", "Earnings", "Valuation"]',
      briefing_time TEXT DEFAULT '08:30',
      evening_summary_enabled INTEGER DEFAULT 1,
      connected_accounts TEXT DEFAULT '[]',
      verticals TEXT DEFAULT '["Finance"]',
      onboarding_completed INTEGER DEFAULT 0,
      onboarding_step INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT,
      role TEXT,
      message TEXT,
      message_type TEXT DEFAULT 'text',
      metadata TEXT DEFAULT '{}',
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(user_id)
    );

    CREATE TABLE IF NOT EXISTS user_memory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT,
      memory_key TEXT,
      memory_value TEXT,
      category TEXT DEFAULT 'general',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, memory_key)
    );

    CREATE TABLE IF NOT EXISTS watchlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT,
      symbol TEXT,
      target_price_upper REAL,
      target_price_lower REAL,
      volatility_alert_pct REAL DEFAULT 5.0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, symbol)
    );

    CREATE TABLE IF NOT EXISTS scheduled_briefings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT,
      briefing_type TEXT,
      content TEXT,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log('[DB] SQLite database initialized successfully.');
  return db;
}
