import { routeAndGenerate } from '../src/model-router.mjs';

const CASES = [
  { name: 'Tier1-Simple', complexity: 'simple', prompt: 'แนะนำกาแฟเย็น 1 แก้ว ตอบสั้นๆ 1 ประโยค' },
  { name: 'Tier2-Medium', complexity: 'medium', prompt: 'ช่วยเปรียบเทียบ Iced Americano กับ Dirty Latte สั้นๆ 2 ข้อ' },
  { name: 'Tier3-Complex', complexity: 'complex', prompt: 'ออกแบบ database schema สำหรับระบบสะสมแต้มร้านกาแฟ 3 ตารางสั้นๆ' }
];

const ROUNDS = 3;
const results = [];

for (const c of CASES) {
  for (let round = 1; round <= ROUNDS; round++) {
    const start = Date.now();
    try {
      const res = await routeAndGenerate([{ role: 'user', content: c.prompt }], { complexity: c.complexity });
      const ms = Date.now() - start;
      results.push({
        tier: c.name,
        round,
        ok: true,
        ms,
        provider: res.used.provider,
        model: res.used.model,
        fallback: res.fallbackTriggered,
        reasons: res.fallbackReasons,
        preview: res.text.slice(0, 60).replace(/\s+/g, ' ')
      });
      console.log(`[${c.name} R${round}] OK in ${ms}ms -> ${res.used.provider}:${res.used.model} (fallback=${res.fallbackTriggered})`);
    } catch (err) {
      const ms = Date.now() - start;
      results.push({ tier: c.name, round, ok: false, ms, error: err.message });
      console.log(`[${c.name} R${round}] FAIL in ${ms}ms -> ${err.message}`);
    }
  }
}

console.log('\n=== SUMMARY ===');
for (const c of CASES) {
  const rows = results.filter((r) => r.tier === c.name);
  const okCount = rows.filter((r) => r.ok).length;
  const fbCount = rows.filter((r) => r.fallback).length;
  const avgMs = Math.round(rows.reduce((s, r) => s + r.ms, 0) / rows.length);
  console.log(`${c.name}: success=${okCount}/${ROUNDS}, fallback=${fbCount}/${ROUNDS}, avgLatency=${avgMs}ms`);
}
