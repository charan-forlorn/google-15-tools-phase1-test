// Zero-Cost Smart Model Router (0 THB Strict Guardrail)
// Routes tasks by complexity across:
//   1. simple  -> Local Ollama (gemma4:e2b) [0 THB, unlimited]
//   2. medium  -> Ollama Cloud (gemma4:31b-cloud) or Local fallback [0 THB]
//   3. complex -> NVIDIA NIM (mistralai/mistral-large-4-1t-a52b) with auto-fallback to Ollama on missing key / 402 / 429

export function classifyTaskComplexity(prompt, hint = '') {
  if (hint === 'simple' || hint === 'medium' || hint === 'complex') return hint;
  const text = (prompt || '').toLowerCase();
  const complexKeywords = [
    'architecture', 'refactor', 'debug', 'security', 'database', 'schema',
    'multi-file', 'algorithm', 'สถาปัตยกรรม', 'แก้บั๊ก', 'โครงสร้าง', 'วิเคราะห์เชิงลึก', 'ออกแบบระบบ'
  ];
  if (text.length > 500 || complexKeywords.some((k) => text.includes(k))) {
    return 'complex';
  }
  if (text.length > 140 || text.includes('สรุป') || text.includes('เปรียบเทียบ') || text.includes('วางแผน')) {
    return 'medium';
  }
  return 'simple';
}

export function selectRoute(complexity, env = process.env) {
  const hasNimKey = Boolean(env.NVIDIA_NIM_API_KEY || env.NVIDIA_API_KEY);
  const nimModel = env.NVIDIA_NIM_MODEL || 'mistralai/mistral-large-4-1t-a52b';
  const localModel = env.OLLAMA_MODEL || 'gemma4:e2b';
  const cloudModel = env.OLLAMA_CLOUD_MODEL || 'gemma4:31b-cloud';

  if (complexity === 'complex' && hasNimKey) {
    return {
      primary: { provider: 'nvidia-nim', model: nimModel, cost: '0 THB (Free NIM Credits)' },
      fallback: { provider: 'ollama', model: localModel, cost: '0 THB (Local Unlimited)' }
    };
  }
  if (complexity === 'medium') {
    return {
      primary: { provider: 'ollama', model: cloudModel, cost: '0 THB (Ollama Free)' },
      fallback: { provider: 'ollama', model: localModel, cost: '0 THB (Local Unlimited)' }
    };
  }
  return {
    primary: { provider: 'ollama', model: localModel, cost: '0 THB (Local Unlimited)' },
    fallback: null
  };
}

async function callOllama(baseUrl, model, messages, options = {}) {
  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      think: false,
      messages,
      options: { temperature: options.temperature ?? 0.4, num_predict: options.maxTokens ?? 300 }
    })
  });
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  const data = await res.json();
  const text = (data?.message?.content || data?.message?.thinking || '').trim();
  if (!text) throw new Error('Empty Ollama response');
  return text;
}

async function callNvidiaNim(baseUrl, apiKey, model, messages, options = {}) {
  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options.temperature ?? 0.3,
      max_tokens: options.maxTokens ?? 1024
    })
  });
  if (!res.ok) {
    const err = new Error(`NVIDIA NIM HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const msg = data?.choices?.[0]?.message;
  const text = (msg?.content || msg?.reasoning_content || '').trim();
  if (!text) throw new Error('Empty NVIDIA NIM response');
  return text;
}

export async function routeAndGenerate(messages, options = {}, env = process.env) {
  const userPrompt = messages.map((m) => m.content).join('\n');
  const complexity = classifyTaskComplexity(userPrompt, options.complexity);
  const route = selectRoute(complexity, env);
  const ollamaBase = env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
  const nimBase = env.NVIDIA_NIM_BASE_URL || 'https://integrate.api.nvidia.com/v1';
  const nimKey = env.NVIDIA_NIM_API_KEY || env.NVIDIA_API_KEY;

  const tryTarget = async (target) => {
    if (target.provider === 'nvidia-nim') {
      return await callNvidiaNim(nimBase, nimKey, target.model, messages, options);
    }
    return await callOllama(ollamaBase, target.model, messages, options);
  };

  try {
    const text = await tryTarget(route.primary);
    return {
      text,
      complexity,
      used: route.primary,
      fallbackTriggered: false,
      zeroCostVerified: true
    };
  } catch (primaryErr) {
    if (route.fallback) {
      const text = await tryTarget(route.fallback);
      return {
        text,
        complexity,
        used: route.fallback,
        fallbackTriggered: true,
        fallbackReason: primaryErr.message,
        zeroCostVerified: true
      };
    }
    throw primaryErr;
  }
}
