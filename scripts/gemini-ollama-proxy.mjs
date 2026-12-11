import http from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OLLAMA_BASE = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'gemma4:e2b';
const PORT = Number(process.env.GEMINI_PROXY_PORT || 11435);

export function geminiToOllamaPayload(geminiBody, modelOverride = DEFAULT_MODEL) {
  const messages = [];
  if (geminiBody?.systemInstruction?.parts?.length) {
    messages.push({
      role: 'system',
      content: geminiBody.systemInstruction.parts.map((p) => p.text || '').join('\n')
    });
  }
  for (const c of geminiBody?.contents || []) {
    const role = c.role === 'model' ? 'assistant' : 'user';
    const content = (c.parts || []).map((p) => p.text || '').join('\n');
    messages.push({ role, content });
  }
  return {
    model: modelOverride,
    stream: false,
    think: false,
    messages,
    options: {
      temperature: geminiBody?.generationConfig?.temperature ?? 0.4,
      num_predict: Math.max(geminiBody?.generationConfig?.maxOutputTokens ?? 512, 256)
    }
  };
}

export function ollamaToGeminiResponse(ollamaData) {
  const text = ollamaData?.message?.content || ollamaData?.message?.thinking || '';
  return {
    candidates: [
      {
        content: {
          role: 'model',
          parts: [{ text }]
        },
        finishReason: 'STOP'
      }
    ],
    modelVersion: ollamaData?.model || DEFAULT_MODEL
  };
}

export function startProxyServer(port = PORT) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  };

  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }
    if (req.method === 'POST' && req.url.includes(':generateContent')) {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', async () => {
        try {
          const geminiBody = JSON.parse(body || '{}');
          const ollamaPayload = geminiToOllamaPayload(geminiBody);
          const upstream = await fetch(`${OLLAMA_BASE}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(ollamaPayload)
          });
          const ollamaJson = await upstream.json();
          res.writeHead(upstream.status, { ...corsHeaders, 'Content-Type': 'application/json' });
          res.end(JSON.stringify(ollamaToGeminiResponse(ollamaJson)));
        } catch (err) {
          res.writeHead(500, { ...corsHeaders, 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: { message: err.message } }));
        }
      });
      return;
    }
    res.writeHead(200, { ...corsHeaders, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', bridge: 'Gemini-REST -> Ollama', target: OLLAMA_BASE, defaultModel: DEFAULT_MODEL }));
  });
  return server.listen(port, '127.0.0.1');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startProxyServer();
  console.log(`Gemini-to-Ollama Bridge listening on http://127.0.0.1:${PORT} -> ${OLLAMA_BASE} (${DEFAULT_MODEL})`);
}
