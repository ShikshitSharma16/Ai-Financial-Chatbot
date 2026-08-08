import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { UserDAO, ConversationDAO } from '../database/models.js';
import { OnboardingManager, ONBOARDING_STEPS } from '../bot/onboarding.js';
import { FinancialAgent } from '../core/agent.js';
import { FinancialDataService } from '../services/financialData.js';
import { DocumentProcessorService } from '../services/documentProcessor.js';
import { SchedulerService } from '../services/scheduler.js';

const router = express.Router();
const upload = multer({ dest: 'uploads/' });
const agent = new FinancialAgent();

router.get('/user/:userId', async (req, res) => {
  try {
    const user = await UserDAO.getOrCreateUser(req.params.userId);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/user/:userId/reset_onboarding', async (req, res) => {
  try {
    await UserDAO.updateUserProfile(req.params.userId, { onboarding_completed: 0, onboarding_step: 0 });
    res.json({ status: 'reset', next_question: ONBOARDING_STEPS[0].question });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/chat', async (req, res) => {
  try {
    const { user_id = 'demo_user', message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message empty' });

    const user = await UserDAO.getOrCreateUser(user_id);
    if (user.onboarding_completed === 0) {
      const { isCompleted, reply } = await OnboardingManager.processOnboardingStep(user_id, message);
      if (reply) {
        return res.json({ reply, onboarding: true });
      }
      if (!isCompleted) {
        return res.json({ reply: 'Step updated.', onboarding: true });
      }
    }

    const reply = await agent.processMessage(user_id, message);
    res.json({ reply, onboarding: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const userId = req.body.user_id || 'demo_user';
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const filePath = req.file.path;
    const filename = req.file.originalname;

    let parsedMeta = {};
    if (filename.toLowerCase().endsWith('.pdf')) {
      const parsed = await DocumentProcessorService.processPdf(filePath);
      parsedMeta = { type: 'pdf', file_name: filename, text: parsed.text };
    } else if (filename.toLowerCase().endsWith('.csv') || filename.toLowerCase().endsWith('.xlsx')) {
      const parsed = await DocumentProcessorService.processExcelOrCsv(filePath);
      parsedMeta = { type: 'csv', file_name: filename, preview: parsed.preview, anomalies: parsed.anomalies };
    }

    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    const promptText = `Analyze attached document '${filename}' and highlight key metrics, anomalies, and risk factors.`;
    const reply = await agent.processMessage(userId, promptText, parsedMeta);
    res.json({ reply, parsedMeta });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/briefing/morning', async (req, res) => {
  try {
    const userId = req.query.user_id || 'demo_user';
    const briefing = await SchedulerService.generateMorningBriefing(userId);
    res.json({ briefing });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/briefing/evening', async (req, res) => {
  try {
    const userId = req.query.user_id || 'demo_user';
    const summary = await SchedulerService.generateEveningSummary(userId);
    res.json({ summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/market/overview', async (req, res) => {
  try {
    const data = await FinancialDataService.getMarketOverview();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
