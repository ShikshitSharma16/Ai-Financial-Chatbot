import { UserDAO } from '../database/models.js';

export const ONBOARDING_STEPS = {
  0: {
    question: 
      `👋 **Welcome to your AI Financial Assistant!**\n\n` +
      `I'm here to streamline your daily workflow—delivering real-time market research, financial document analysis, watchlist intelligence, and meeting prep right inside Telegram.\n\n` +
      `To personalize your experience, **what best describes your role?**\n` +
      `_(e.g., Investor, Equity Research Analyst, CFO, Founder, Portfolio Manager, Student, or Finance Professional)_`,
    field: 'role'
  },
  1: {
    question:
      `Got it!  **Which companies, stock tickers, or sectors do you actively follow or hold?**\n` +
      `_(e.g., AAPL, NVDA, TSLA, AI, Semiconductors, Banking, Macro)_`,
    field: 'watchlist'
  },
  2: {
    question:
      `Awesome.  **What type of financial insights are most valuable for your workflow?**\n` +
      `_(e.g., Morning market briefs, Earnings call breakdowns, SEC filings, Valuation metrics, Breaking news)_`,
    field: 'insight_types'
  },
  3: {
    question:
      ` **When would you like to receive your daily Morning Market Briefing?**\n` +
      `_(e.g., 08:30 AM, 09:00 AM, or type 'skip' to use default 08:30 AM)_`,
    field: 'briefing_time'
  },
  4: {
    question:
      `🔗 **Would you like to link Google Workspace accounts (Gmail, Calendar, Drive, Sheets)?**\n` +
      `This enables automated email summaries, meeting prep briefs, and spreadsheet model analysis.\n\n` +
      `_(Type 'connect Google' or 'skip' to connect later)_`,
    field: 'connected_accounts'
  },
  5: {
    question:
      ` **Optional Domain Customization**: Beyond Finance, would you like to follow any additional areas of interest?\n` +
      `_(e.g., Investing, Tech, Startup Ecosystem, Macro, Legal, or type 'done')_`,
    field: 'verticals'
  }
};

export class OnboardingManager {
  static async processOnboardingStep(userId, userText) {
    const user = await UserDAO.getOrCreateUser(userId);
    if (user.onboarding_completed === 1) {
      return { isCompleted: true, reply: '' };
    }

    const currentStep = user.onboarding_step || 0;
    const cleanText = userText.trim().toLowerCase();

    // Skip or direct financial query detection
    const financialTerms = ['apple', 'nvidia', 'compare', 'stock', 'price', 'market', 'tesla', 'microsoft'];
    const isDirectFinancialQuery = financialTerms.some(term => cleanText.includes(term));

    if (['skip', 'later', 'pass', 'no', 'cancel'].includes(cleanText) || isDirectFinancialQuery) {
      if (isDirectFinancialQuery) {
        await UserDAO.updateUserProfile(userId, { onboarding_completed: 1 });
        return { isCompleted: true, reply: '' };
      } else {
        if (currentStep >= 4) {
          await UserDAO.updateUserProfile(userId, { onboarding_completed: 1 });
          return { isCompleted: false, reply: 'Got it! Your onboarding is complete. Ask me any financial research question now!' };
        } else {
          const nextStep = currentStep + 1;
          await UserDAO.updateUserProfile(userId, { onboarding_step: nextStep });
          return { isCompleted: false, reply: ONBOARDING_STEPS[nextStep].question };
        }
      }
    }

    const field = ONBOARDING_STEPS[currentStep] ? ONBOARDING_STEPS[currentStep].field : null;
    if (field === 'role') {
      await UserDAO.updateUserProfile(userId, { role: userText.trim() });
    } else if (field === 'watchlist') {
      const tickers = userText.replace(/,/g, ' ').split(/\s+/).map(t => t.toUpperCase().replace(/[^A-Z]/g, '')).filter(t => t.length > 0 && t.length <= 6);
      await UserDAO.updateUserProfile(userId, { watchlist: tickers.length > 0 ? tickers : ['AAPL', 'MSFT', 'NVDA'] });
    } else if (field === 'insight_types') {
      const insights = userText.split(',').map(s => s.trim()).filter(Boolean);
      await UserDAO.updateUserProfile(userId, { insight_types: insights });
    } else if (field === 'briefing_time') {
      await UserDAO.updateUserProfile(userId, { briefing_time: userText.includes(':') ? userText.trim() : '08:30' });
    } else if (field === 'connected_accounts') {
      if (cleanText.includes('google') || cleanText.includes('yes')) {
        await UserDAO.updateUserProfile(userId, { connected_accounts: ['Gmail', 'Google Calendar', 'Google Drive', 'Google Sheets'] });
      }
    } else if (field === 'verticals') {
      if (!['done', 'no', 'skip'].includes(cleanText)) {
        const verts = ['Finance', ...userText.split(',').map(v => v.trim()).filter(Boolean)];
        await UserDAO.updateUserProfile(userId, { verticals: verts });
      }
    }

    const nextStep = currentStep + 1;
    if (ONBOARDING_STEPS[nextStep]) {
      await UserDAO.updateUserProfile(userId, { onboarding_step: nextStep });
      return { isCompleted: false, reply: ONBOARDING_STEPS[nextStep].question };
    } else {
      await UserDAO.updateUserProfile(userId, { onboarding_completed: 1 });
      const completionMsg = 
        ` **Onboarding Complete!**\n\n` +
        `Your AI Financial Assistant is now active. Here is how I can assist you throughout your day:\n\n` +
        `•  **Real-time Market & Ticker Analysis**: _"Compare Microsoft and Google valuation"_\n` +
        `•  **Document & PDF Intelligence**: Upload annual reports, 10-Ks, or earnings slides for instant breakdown.\n` +
        `•  **Spreadsheet KPI Anomaly Analysis**: Upload CSV/Excel financial models.\n` +
        `• 🎙️ **Voice Notes**: Send voice messages anytime.\n` +
        `• 📅 **Meeting Prep & Reminders**: _"Remind me 1 hour before NVDA earnings call"_\n\n` +
        `_What would you like to research today?_`;
      return { isCompleted: false, reply: completionMsg };
    }
  }
}
