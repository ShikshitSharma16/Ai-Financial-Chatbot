import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: process.env.PORT || 8000,
  host: process.env.HOST || '0.0.0.0',
  telegramToken: process.env.TELEGRAM_BOT_TOKEN || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  dbPath: process.env.DATABASE_PATH || 'financial_assistant.db'
};
