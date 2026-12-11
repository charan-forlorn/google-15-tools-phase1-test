import assert from 'node:assert/strict';
import { buildOllamaRequest, recommendDrink } from '../src/ai-recommendation.mjs';
import { geminiToOllamaPayload, ollamaToGeminiResponse } from '../scripts/gemini-ollama-proxy.mjs';

const req = buildOllamaRequest('อยากได้ความสดชื่น', ['Iced Americano'], 'gemma4:e2b');
assert.equal(req.model, 'gemma4:e2b');
assert.equal(req.messages.length, 2);

const translated = geminiToOllamaPayload({
  contents: [{ role: 'user', parts: [{ text: 'แนะนำกาแฟ 1 แก้ว' }] }],
  generationConfig: { temperature: 0.3, maxOutputTokens: 120 }
}, 'gemma4:e2b');
assert.equal(translated.model, 'gemma4:e2b');
assert.equal(translated.messages[0].content, 'แนะนำกาแฟ 1 แก้ว');

const backToGemini = ollamaToGeminiResponse({ model: 'gemma4:e2b', message: { content: 'Iced Americano' } });
assert.equal(backToGemini.candidates[0].content.parts[0].text, 'Iced Americano');

// Live probe to local Ollama if daemon is running
const liveRes = await recommendDrink('อยากได้ความสดชื่น', [], '', { provider: 'ollama', ollamaModel: 'gemma4:e2b' });
console.log('Ollama Probe Mode:', liveRes.mode);
console.log('Ollama Output:', liveRes.recommendation.slice(0, 120).replace(/\n/g, ' '));
assert.ok(liveRes.recommendation.length > 0);
console.log('PASS: Ollama adapter & Gemini-to-Ollama bridge verified.');
