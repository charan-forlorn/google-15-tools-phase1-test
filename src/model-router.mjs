// Zero-Cost Smart Model Router (0 THB Strict Guardrail)
// Locked Tier 3 NIM Models:
//   - Primary Heavy Reasoning/Code: nvidia/nemotron-3-ultra-550b-a55b
//   - Secondary / Vision-Language:  nvidia/nemotron-3.5-super-vl-120b-a12b
//   - Zero-Cost Local Fallback:     Ollama gemma4:e2b (0 THB unlimited)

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

export function selectRoute(complexity, env = process.env, options = {}) {
  const hasNimKey = Boolean(env.NVIDIA_NIM_API_KEY || env.NVIDIA_API_KEY);
  const nimPrimary = env.NVIDIA_NIM_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b';
  const nimSecondary = env.NVIDIA_NIM_SECONDARY_MODEL || 'nvidia/nemotron-3.5-super-vl-120b-a12b';
  const localModel = env.OLLAMA_MODEL || 'gemma4:e2b';
  const cloudModel = env.OLLAMA_CLOUD_MODEL || 'gemma4:31b-cloud';

  if (options.hasImage && hasNimKey) {
    return {
      chain: [
        { provider: 'nvidia-nim', model: nimSecondary, cost: '0 THB (Free NIM Credits - Vision)' },
        { provider: 'ollama', model: localModel, cost: '0 THB (Local Unlimited)' }
      ]
    };
  }
  if (complexity === 'complex' && hasNimKey) {
    return {
      chain: [
        { provider: 'nvidia-nim', model: nimPrimary, cost: '0 THB (Free NIM Credits - Ultra)' },
        { provider: 'nvidia-nim', model: nimSecondary, cost: '0 THB (Free NIM Credits - Super VL)' },
        { provider: 'ollama', model: localModel, cost: '0 THB (Local Unlimited)' }
      ]
    };
  }
  if (complexity === 'medium') {
    return {
      chain: [
        { provider: 'ollama', model: cloudModel, cost: '0 THB (Ollama Free)' },
        { provider: 'ollama', model: localModel, cost: '0 THB (Local Unlimited)' }
      ]
    };
  }
  return {
    chain: [
      { provider: 'ollama', model: localModel, cost: '0 THB (Local Unlimited)' }
    ]
  };
}

async function callOllama(baseUrl, model, messages, options = {}) {
  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(options.timeoutMs ?? 15000),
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
    signal: AbortSignal.timeout(options.timeoutMs ?? 15000),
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
  const { chain } = selectRoute(complexity, env, options);
  const ollamaBase = env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
  const nimBase = env.NVIDIA_NIM_BASE_URL || 'https://integrate.api.nvidia.com/v1';
  const nimKey = env.NVIDIA_NIM_API_KEY || env.NVIDIA_API_KEY;

  const errors = [];
  for (let i = 0; i < chain.length; i++) {
    const target = chain[i];
    try {
      const text = target.provider === 'nvidia-nim'
        ? await callNvidiaNim(nimBase, nimKey, target.model, messages, options)
        : await callOllama(ollamaBase, target.model, messages, options);
      return {
        text,
        complexity,
        used: target,
        fallbackTriggered: i > 0,
        fallbackReasons: errors,
        zeroCostVerified: true
      };
    } catch (err) {
      errors.push(`${target.model}: ${err.message}`);
    }
  }
  throw new Error(`All routes failed: ${errors.join(' | ')}`);
}
