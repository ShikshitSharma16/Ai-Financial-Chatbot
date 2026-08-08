import { getDb } from './db.js';

export class UserDAO {
  static async getOrCreateUser(userId, username = 'User') {
    const db = await getDb();
    const row = await db.get('SELECT * FROM users WHERE user_id = ?', [String(userId)]);
    
    if (row) {
      return {
        ...row,
        watchlist: JSON.parse(row.watchlist || '[]'),
        insight_types: JSON.parse(row.insight_types || '[]'),
        connected_accounts: JSON.parse(row.connected_accounts || '[]'),
        verticals: JSON.parse(row.verticals || '["Finance"]')
      };
    }

    const defaultWatchlist = JSON.stringify(['AAPL', 'MSFT', 'NVDA', 'GOOGL']);
    const defaultInsights = JSON.stringify(['Market news', 'Earnings', 'Valuation']);
    const defaultVerticals = JSON.stringify(['Finance']);
    const defaultAccounts = JSON.stringify([]);

    await db.run(
      `INSERT INTO users (user_id, username, watchlist, insight_types, verticals, connected_accounts)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [String(userId), username, defaultWatchlist, defaultInsights, defaultVerticals, defaultAccounts]
    );

    return {
      user_id: String(userId),
      username,
      role: 'Finance Professional',
      watchlist: ['AAPL', 'MSFT', 'NVDA', 'GOOGL'],
      insight_types: ['Market news', 'Earnings', 'Valuation'],
      briefing_time: '08:30',
      evening_summary_enabled: 1,
      connected_accounts: [],
      verticals: ['Finance'],
      onboarding_completed: 0,
      onboarding_step: 0
    };
  }

  static async updateUserProfile(userId, updates) {
    const db = await getDb();
    const keys = Object.keys(updates);
    if (keys.length === 0) return;

    const setClauses = [];
    const values = [];

    for (const key of keys) {
      let val = updates[key];
      if (typeof val === 'object') {
        val = JSON.stringify(val);
      }
      setClauses.push(`${key} = ?`);
      values.push(val);
    }

    values.push(String(userId));
    const query = `UPDATE users SET ${setClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?`;
    await db.run(query, values);
  }
}

export class ConversationDAO {
  static async addMessage(userId, role, message, messageType = 'text', metadata = {}) {
    const db = await getDb();
    await db.run(
      `INSERT INTO conversations (user_id, role, message, message_type, metadata)
       VALUES (?, ?, ?, ?, ?)`,
      [String(userId), role, message, messageType, JSON.stringify(metadata)]
    );
  }

  static async getRecentHistory(userId, limit = 15) {
    const db = await getDb();
    const rows = await db.all(
      `SELECT role, message, message_type, metadata, timestamp
       FROM conversations
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT ?`,
      [String(userId), limit]
    );
    return rows.reverse().map(r => ({
      ...r,
      metadata: JSON.parse(r.metadata || '{}')
    }));
  }
}

export class MemoryDAO {
  static async saveMemory(userId, memoryKey, memoryValue, category = 'general') {
    const db = await getDb();
    await db.run(
      `INSERT INTO user_memory (user_id, memory_key, memory_value, category)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, memory_key) DO UPDATE SET
         memory_value = excluded.memory_value,
         category = excluded.category,
         updated_at = CURRENT_TIMESTAMP`,
      [String(userId), memoryKey, memoryValue, category]
    );
  }

  static async getAllMemories(userId) {
    const db = await getDb();
    const rows = await db.all(
      'SELECT memory_key, memory_value FROM user_memory WHERE user_id = ?',
      [String(userId)]
    );
    const map = {};
    for (const r of rows) {
      map[r.memory_key] = r.memory_value;
    }
    return map;
  }
}
