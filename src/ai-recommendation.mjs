import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'gemini-prompt-config.json'), 'utf8'));

export function buildGeminiRequest(mood, cartItems = []) {
  return {
    model: config.model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `${config.systemInstruction}\nอารมณ์ลูกค้า: ${mood}\nรายการในตะกร้า: ${cartItems.join(', ') || 'ยังไม่มี'}`
          }
        ]
      }
    ],
    generationConfig: config.generationConfig
  };
}

export function buildOllamaRequest(mood, cartItems = [], model = process.env.OLLAMA_MODEL || 'gemma4:e2b') {
  return {
    model,
    stream: false,
    think: false,
    messages: [
      { role: 'system', content: config.systemInstruction },
      { role: 'user', content: `อารมณ์ลูกค้า: ${mood}\nรายการในตะกร้า: ${cartItems.join(', ') || 'ยังไม่มี'}` }
    ],
    options: {
      temperature: config.generationConfig.temperature,
      num_predict: Math.max(config.generationConfig.maxOutputTokens || 256, 256)
    }
  };
}

export async function recommendDrink(
  mood,
  cartItems = [],
  apiKey = process.env.GEMINI_API_KEY,
  options = {}
) {
  const provider = options.provider || process.env.AI_PROVIDER || (apiKey ? 'gemini' : 'ollama');
  const ollamaBase = options.ollamaBase || process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
  const ollamaModel = options.ollamaModel || process.env.OLLAMA_MODEL || 'gemma4:e2b';

  if (provider === 'ollama') {
    try {
      const ollamaPayload = buildOllamaRequest(mood, cartItems, ollamaModel);
      const res = await fetch(`${ollamaBase}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ollamaPayload)
      });
      if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
      const data = await res.json();
      const text = (data?.message?.content || data?.message?.thinking || '').trim();
      if (!text) throw new Error('Empty Ollama response');
      return {
        mode: `live-ollama (${ollamaModel})`,
        recommendation: text,
        reason: `Local inference via Ollama at ${ollamaBase}`
      };
    } catch (err) {
      return {
        mode: 'offline-fallback',
        recommendation: mood.includes('สดชื่น') ? 'Iced Americano (75 บาท)' : 'Dirty Latte (95 บาท)',
        reason: `Ollama unreachable (${err.message}); used offline fallback`
      };
    }
  }

  const payload = buildGeminiRequest(mood, cartItems);
  if (!apiKey) {
    return {
      mode: 'offline-fallback',
      recommendation: mood.includes('สดชื่น') ? 'Iced Americano (75 บาท)' : 'Dirty Latte (95 บาท)',
      reason: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY จึงตอบกลับด้วยโหมดจำลอง (Phase 2 Ready)'
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${payload.model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: payload.contents, generationConfig: payload.generationConfig })
  });
  if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Dirty Latte';
  return { mode: 'live-gemini-api', recommendation: text.trim(), reason: 'Live response from Google AI Studio Free Tier' };
}
