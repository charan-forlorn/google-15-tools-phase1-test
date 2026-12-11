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

export async function recommendDrink(mood, cartItems = [], apiKey = process.env.GEMINI_API_KEY) {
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
  if (!res.ok) {
    throw new Error(`Gemini API HTTP ${res.status}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Dirty Latte';
  return { mode: 'live-gemini-api', recommendation: text.trim(), reason: 'Live response from Google AI Studio Free Tier' };
}
