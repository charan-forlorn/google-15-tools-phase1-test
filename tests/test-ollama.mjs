import assert from 'node:assert/strict';
import { buildOllamaRequest, recommendDrink } from '../src/ai-recommendation.mjs';
import { geminiToOllamaPayload, ollamaToGeminiResponse } from '../scripts/gemini-ollama-proxy.mjs';

const req = buildOllamaRequest('อยากได้ความสดชื่น', ['Iced Americano'], 'gemma4:e2b');
assert.equal(req.model, 'gemma4:e2b');
assert.equal(req.think, false);

const translated = geminiToOllamaPayload({
  contents: [{ role: 'user', parts: [{ text: 'แนะนำกาแฟ 1 แก้ว' }] }],
  generationConfig: { temperature: 0.3, maxOutputTokens: 120 }
}, 'gemma4:e2b');
assert.equal(translated.model, 'gemma4:e2b');
assert.equal(translated.think, false);

const backToGemini = ollamaToGeminiResponse({ model: 'gemma4:e2b', message: { content: 'Iced Americano' } });
assert.equal(backToGemini.candidates[0].content.parts[0].text, 'Iced Americano');

// Live probe to local Ollama
const liveRes = await recommendDrink('อยากได้ความสดชื่น', ['Dirty Latte'], '', { provider: 'ollama', ollamaModel: 'gemma4:e2b' });
console.log('Ollama Probe Mode:', liveRes.mode);
console.log('Ollama Output:', liveRes.recommendation.replace(/\n/g, ' '));
assert.ok(liveRes.mode.startsWith('live-ollama'), `Expected live-ollama mode, got ${liveRes.mode} (${liveRes.reason})`);
console.log('PASS: Live Ollama (gemma4:e2b) & Gemini-to-Ollama bridge verified.');
