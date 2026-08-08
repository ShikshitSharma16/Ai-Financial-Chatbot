import test from 'node:test';
import assert from 'node:assert/strict';
import { initDb } from '../src/database/db.js';
import { UserDAO } from '../src/database/models.js';
import { FinancialDataService } from '../src/services/financialData.js';
import { OnboardingManager } from '../src/bot/onboarding.js';
import { FinancialAgent } from '../src/core/agent.js';

test('Node.js Database Initialization & DAO', async () => {
  await initDb();
  const user = await UserDAO.getOrCreateUser('node_test_user_1', 'NodeTester');
  assert.equal(user.user_id, 'node_test_user_1');
  assert.equal(user.role, 'Finance Professional');
  assert.ok(Array.isArray(user.watchlist));
});

test('Yahoo Finance Data Service', async () => {
  const quote = await FinancialDataService.getStockQuote('AAPL');
  assert.equal(quote.symbol, 'AAPL');
  assert.ok(quote.price > 0);
  assert.ok(quote.market_cap_fmt);

  const comp = await FinancialDataService.compareCompanies(['MSFT', 'GOOGL']);
  assert.equal(comp.data.length, 2);
});

test('Conversational Onboarding Engine', async () => {
  await initDb();
  const testUserId = 'node_test_onboarding_isolated';
  await UserDAO.updateUserProfile(testUserId, { onboarding_completed: 0, onboarding_step: 0 });

  const step0 = await OnboardingManager.processOnboardingStep(testUserId, 'Equity Research Analyst');
  assert.equal(step0.isCompleted, false);
  assert.ok(step0.reply.includes('Which companies'));

  const step1 = await OnboardingManager.processOnboardingStep(testUserId, 'AAPL, NVDA, TSLA');
  assert.equal(step1.isCompleted, false);
  assert.ok(step1.reply.includes('insights'));

  const user = await UserDAO.getOrCreateUser(testUserId);
  assert.equal(user.role, 'Equity Research Analyst');
  assert.ok(user.watchlist.includes('AAPL'));
});

test('Financial Agent Ambiguity & Comparison', async () => {
  await initDb();
  const agent = new FinancialAgent();

  const replyAmbiguous = await agent.processMessage('test_node_agent', 'Tell me about Tesla');
  assert.ok(replyAmbiguous.includes('focus on') || replyAmbiguous.includes('1️⃣'));

  const replyComp = await agent.processMessage('test_node_agent', 'Compare Microsoft and Google financials');
  assert.ok(replyComp.includes('MSFT') || replyComp.includes('Microsoft'));
});
