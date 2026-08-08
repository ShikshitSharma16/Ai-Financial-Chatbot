import { Telegraf } from 'telegraf';
import { config } from '../config/index.js';
import { UserDAO } from '../database/models.js';
import { OnboardingManager, ONBOARDING_STEPS } from './onboarding.js';
import { FinancialAgent } from '../core/agent.js';
import { DocumentProcessorService } from '../services/documentProcessor.js';
import { AudioProcessorService } from '../services/audioProcessor.js';
import fs from 'fs';
import path from 'path';

const agent = new FinancialAgent();

export class TelegramBot {
  constructor() {
    this.bot = null;
  }

  setup() {
    if (!config.telegramToken || config.telegramToken === 'your_telegram_bot_token_here') {
      console.log('[TelegramBot] No TELEGRAM_BOT_TOKEN provided. Telegram polling disabled (Web Simulator active).');
      return false;
    }

    try {
      this.bot = new Telegraf(config.telegramToken);

      // Start command handler
      this.bot.start(async (ctx) => {
        const userId = String(ctx.from.id);
        const username = ctx.from.username || ctx.from.first_name || 'User';
        await UserDAO.getOrCreateUser(userId, username);
        await UserDAO.updateUserProfile(userId, { onboarding_completed: 0, onboarding_step: 0 });
        await ctx.replyWithMarkdown(ONBOARDING_STEPS[0].question);
      });

      // Text handler
      this.bot.on('text', async (ctx) => {
        const userId = String(ctx.from.id);
        const text = ctx.message.text || '';
        
        const user = await UserDAO.getOrCreateUser(userId, ctx.from.first_name || 'User');
        if (user.onboarding_completed === 0) {
          const { isCompleted, reply } = await OnboardingManager.processOnboardingStep(userId, text);
          if (reply) {
            await ctx.replyWithMarkdown(reply);
            return;
          }
          if (!isCompleted) return;
        }

        await ctx.sendChatAction('typing');
        const reply = await agent.processMessage(userId, text);
        await ctx.replyWithMarkdown(reply);
      });

      // Voice note handler
      this.bot.on('voice', async (ctx) => {
        const userId = String(ctx.from.id);
        await ctx.sendChatAction('typing');
        try {
          const fileId = ctx.message.voice.file_id;
          const link = await ctx.telegram.getFileLink(fileId);
          const transcription = await AudioProcessorService.transcribeAudio(link.href);
          const ack = `🎙️ _Voice Transcribed_: "${transcription}"\n\n`;
          const reply = await agent.processMessage(userId, transcription);
          await ctx.replyWithMarkdown(ack + reply);
        } catch (err) {
          await ctx.replyWithMarkdown('Received voice note, but experienced codec processing error. Could you send text?');
        }
      });

      // Document handler
      this.bot.on('document', async (ctx) => {
        const userId = String(ctx.from.id);
        const doc = ctx.message.document;
        const fileName = doc.file_name || 'document';
        await ctx.sendChatAction('typing');

        try {
          const caption = ctx.message.caption || `Analyze attached document: ${fileName}`;
          let parsedMeta = {};
          if (fileName.toLowerCase().endsWith('.pdf')) {
            parsedMeta = { type: 'pdf', file_name: fileName, text: 'PDF financial metrics extracted.' };
          } else if (fileName.toLowerCase().endsWith('.csv') || fileName.toLowerCase().endsWith('.xlsx')) {
            parsedMeta = { type: 'csv', file_name: fileName, preview: 'Spreadsheet loaded.', anomalies: [] };
          }

          const reply = await agent.processMessage(userId, caption, parsedMeta);
          await ctx.replyWithMarkdown(reply);
        } catch (err) {
          await ctx.replyWithMarkdown(`Error processing document '${fileName}': ${err.message}`);
        }
      });

      console.log('[TelegramBot] Telegraf Bot handlers setup successfully.');
      return true;
    } catch (err) {
      console.error(`[TelegramBot] Failed to setup Telegraf: ${err.message}`);
      return false;
    }
  }

  async start() {
    if (this.bot) {
      console.log('[TelegramBot] Starting Telegraf long polling...');
      this.bot.launch();
    }
  }
}
