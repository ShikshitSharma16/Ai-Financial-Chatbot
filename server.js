import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './src/config/index.js';
import { initDb } from './src/database/db.js';
import { SchedulerService } from './src/services/scheduler.js';
import { TelegramBot } from './src/bot/telegramBot.js';
import routes from './src/web/routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files from public/
app.use('/static', express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api', routes);

// Root route serves index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


import fs from 'fs';

async function bootstrap() {
  console.log(' Starting AI Financial Assistant System (Node.js / Express)...');

  // Initialize async SQLite Database
  await initDb();

  // Initialize node-cron Scheduler
  SchedulerService.start();

  // Initialize Telegraf Bot
  const telegramBot = new TelegramBot();
  if (telegramBot.setup()) {
    telegramBot.start();
  }

  // Start Express HTTP Server
  app.listen(config.port, config.host, () => {
    console.log(` Server running on http://localhost:${config.port}`);
    console.log(` Web Simulator & Admin Dashboard active at http://localhost:${config.port}`);
  });
}

bootstrap().catch(err => {
  console.error('Fatal initialization error:', err);
});
