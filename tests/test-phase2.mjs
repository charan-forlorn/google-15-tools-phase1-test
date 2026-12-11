import assert from 'node:assert/strict';
import { buildGeminiRequest, recommendDrink } from '../src/ai-recommendation.mjs';
import { createOrderPayload } from '../src/firebase-client.mjs';

const req = buildGeminiRequest('อยากได้ความสดชื่น', ['Iced Americano']);
assert.equal(req.model, 'gemini-2.5-flash');
assert.ok(req.contents[0].parts[0].text.includes('อยากได้ความสดชื่น'));

const fallback = await recommendDrink('อยากได้ความสดชื่น', [], '', { provider: 'gemini' });
assert.equal(fallback.mode, 'offline-fallback');
assert.ok(fallback.recommendation.includes('Americano'));

const order = createOrderPayload('user_123', ['Iced Americano'], 75);
assert.equal(order.tier, 'spark-free');
assert.equal(order.totalThb, 75);

console.log('PASS: Phase 2 (AI Studio payload + offline fallback + Firebase Spark adapter) verified.');
