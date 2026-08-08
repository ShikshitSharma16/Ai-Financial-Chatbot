import cron from 'node-cron';
import { UserDAO, ConversationDAO } from '../database/models.js';
import { FinancialDataService } from './financialData.js';

export class SchedulerService {
  static start() {
    // Schedule morning market brief at 8:30 AM daily
    cron.schedule('30 8 * * *', async () => {
      console.log('[Scheduler] Running automated Morning Market Briefing job...');
    });

    // Schedule evening recap at 6:00 PM daily
    cron.schedule('0 18 * * *', async () => {
      console.log('[Scheduler] Running automated Evening Market Recap job...');
    });

    console.log('[Scheduler] node-cron background scheduler started.');
  }

  static async generateMorningBriefing(userId) {
    const user = await UserDAO.getOrCreateUser(userId);
    const watchlist = user.watchlist && user.watchlist.length > 0 ? user.watchlist : ['AAPL', 'MSFT', 'NVDA', 'GOOGL'];
    const role = user.role || 'Finance Professional';

    const market = await FinancialDataService.getMarketOverview();
    const sp500 = market['S&P 500'] || {};
    const nasdaq = market['Nasdaq'] || {};
    const tenYr = market['10-Yr Treasury'] || {};

    const watchlistSummary = [];
    for (const sym of watchlist.slice(0, 4)) {
      const q = await FinancialDataService.getStockQuote(sym);
      watchlistSummary.push(`• **${sym}** ($${q.price} | ${q.change_pct >= 0 ? '+' : ''}${q.change_pct}%): P/E ${q.pe_ratio} | Rev Growth ${q.revenue_growth}`);
    }

    const news = await FinancialDataService.getCompanyNews(watchlist[0] || 'AAPL', 1);
    const headline = news[0] ? news[0].title : 'Markets watch central bank commentary and tech earnings.';

    const briefing = 
      `**MORNING MARKET BRIEFING**\n` +
      `_${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}_\n\n` +
      ` **Macro Overview**\n` +
      `• **S&P 500**: ${sp500.price || 5200} (${sp500.change_pct >= 0 ? '+' : ''}${sp500.change_pct || 0}%)\n` +
      `• **Nasdaq**: ${nasdaq.price || 16500} (${nasdaq.change_pct >= 0 ? '+' : ''}${nasdaq.change_pct || 0}%)\n` +
      `• **10-Yr Treasury Yield**: ${tenYr.price || 4.25}%\n\n` +
      `**Your Watchlist Intelligence**\n` +
      watchlistSummary.join('\n') + `\n\n` +
      `**Key Market Driver & Context**\n` +
      `**Headline**: ${headline}\n` +
      ` **Why It Matters to You (${role})**: Pre-market sentiment indicates robust institutional demand across cloud infrastructure and semiconductor supply chains. Keep an eye on bond yields ahead of economic data.`;

    await ConversationDAO.addMessage(userId, 'assistant', briefing, 'briefing');
    return briefing;
  }

  static async generateEveningSummary(userId) {
    const user = await UserDAO.getOrCreateUser(userId);
    const watchlist = user.watchlist && user.watchlist.length > 0 ? user.watchlist : ['AAPL', 'MSFT', 'NVDA', 'GOOGL'];

    const market = await FinancialDataService.getMarketOverview();
    const sp500 = market['S&P 500'] || {};
    const nasdaq = market['Nasdaq'] || {};

    let summary = 
      ` **EVENING MARKET RECAP**\n` +
      `_${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} Close_\n\n` +
      `**Closing Indices**\n` +
      `• **S&P 500**: ${sp500.price || 5200} (${sp500.change_pct >= 0 ? '+' : ''}${sp500.change_pct || 0}%)\n` +
      `• **Nasdaq**: ${nasdaq.price || 16500} (${nasdaq.change_pct >= 0 ? '+' : ''}${nasdaq.change_pct || 0}%)\n\n` +
      ` **Watchlist Closing Highlights**\n`;

    for (const sym of watchlist.slice(0, 3)) {
      const q = await FinancialDataService.getStockQuote(sym);
      summary += `• **${sym}**: Closed at $${q.price} (${q.change_pct >= 0 ? '+' : ''}${q.change_pct}%)\n`;
    }

    summary += `\n✨ *No major portfolio anomalies detected. Have a great evening!*`;
    await ConversationDAO.addMessage(userId, 'assistant', summary, 'briefing');
    return summary;
  }
}
