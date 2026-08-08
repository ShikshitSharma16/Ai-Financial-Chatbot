import { UserDAO, MemoryDAO } from '../database/models.js';

export class MemoryManager {
  static async getUserContext(userId) {
    const user = await UserDAO.getOrCreateUser(userId);
    const memories = await MemoryDAO.getAllMemories(userId);

    const contextLines = [
      `User Role: ${user.role || 'Finance Professional'}`,
      `Watchlist: ${(user.watchlist || []).join(', ')}`,
      `Preferred Insights: ${(user.insight_types || []).join(', ')}`,
      `Briefing Time: ${user.briefing_time || '08:30'}`,
      `Connected Accounts: ${(user.connected_accounts || []).join(', ')}`,
      `Active Verticals: ${(user.verticals || ['Finance']).join(', ')}`
    ];

    const keys = Object.keys(memories);
    if (keys.length > 0) {
      contextLines.push('Key Stored Memories:');
      for (const k of keys) {
        contextLines.push(`- ${k}: ${memories[k]}`);
      }
    }

    return contextLines.join('\n');
  }

  static async updateMemoriesFromText(userId, text) {
    const words = text.toUpperCase().split(/\s+/);
    for (let i = 0; i < words.length; i++) {
      const word = words[i].replace(/[.,!?()\[\]]/g, '');
      if (['TRACK', 'FOLLOW', 'ADD', 'MONITOR'].includes(word) && i + 1 < words.length) {
        const candidate = words[i + 1].replace(/[.,!?()\[\]]/g, '');
        if (candidate.length <= 5 && /^[A-Z]+$/.test(candidate)) {
          const user = await UserDAO.getOrCreateUser(userId);
          const current = new Set(user.watchlist || []);
          current.add(candidate);
          await UserDAO.updateUserProfile(userId, { watchlist: Array.from(current) });
          await MemoryDAO.saveMemory(userId, `watchlist_${candidate}`, `Tracking ${candidate}`, 'watchlist');
        }
      }
    }
  }
}
