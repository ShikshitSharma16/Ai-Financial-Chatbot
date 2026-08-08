#  FinAnalyst Node - AI Financial Assistant (Node.js & Express)

An AI-powered Financial Assistant built using **Node.js, Express, and Telegraf** (MERN stack architecture), accompanied by an interactive Web Simulator & Admin Dashboard. It helps finance professionals stay informed, conduct market research, analyze PDF financial reports & Excel models, receive automated daily intelligence briefings, and manage calendar reminders through natural conversations.

---

##  Key Features & Node.js Architecture

1. **Node.js & Express REST Backend (`server.js`, `src/web/routes.js`)**
   - High-performance Express server powering both Telegram webhooks/long polling and the Web Simulator API.

2. **Telegraf Bot Listener (`src/bot/telegramBot.js`)**
   - Handles text messages, Telegram voice notes, photos/charts, and document attachments (PDF 10-Ks, 10-Qs, CSV/Excel models) without relying on slash commands or rigid menus.

3. **Conversational Onboarding Engine (`src/bot/onboarding.js`)**
   - Step-by-step natural onboarding customizing role, watchlist tickers, insight preferences, notification schedules, and Google Workspace integrations. Supports instant skip and context memory persistence.

4. **Proactive Daily Intelligence (`src/services/scheduler.js`)**
   - Powered by `node-cron` for automated Morning Market Briefings (8:30 AM), Evening Recaps (6:00 PM), and Watchlist Volatility Alerts (>5%).

5. **Real-time Live Financial Data (`src/services/financialData.js`)**
   - Real-time ticker quotes, P/E, Forward P/E, EV/EBITDA, Free Cash Flow, YoY revenue growth, profit margins, analyst targets, market news, and peer comparisons (`Compare MSFT vs GOOGL`) using `yahoo-finance2`.

6. **Document & Spreadsheet Intelligence (`src/services/documentProcessor.js`)**
   - PDF financial report text extraction using `pdf-parse` and CSV/Excel model KPI anomaly detection using `xlsx`.

---

## Quick Start & Installation

### 1. Requirements
- Node.js v18+ (Node v24 recommended)
- npm v9+

### 2. Setup Environment
```bash
# Install Node.js dependencies
npm install
```

### 3. Configure API Keys (`.env`)
Create or edit `.env`:
```env
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
GEMINI_API_KEY=your_gemini_api_key_here
PORT=8000
HOST=0.0.0.0
```
> _Note: If `TELEGRAM_BOT_TOKEN` is not supplied, the system operates in Web Simulator mode at `http://localhost:8000`._

### 4. Run Server
```bash
npm start
```
Open **http://localhost:8000** in your browser to access the Web Dashboard & Telegram Chat Simulator.

---

## Running Automated Tests
Run the Node.js test suite:
```bash
npm test
```
