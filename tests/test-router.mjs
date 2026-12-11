import assert from 'node:assert/strict';
import { classifyTaskComplexity, selectRoute, routeAndGenerate } from '../src/model-router.mjs';

assert.equal(classifyTaskComplexity('แนะนำกาแฟ 1 แก้ว'), 'simple');
assert.equal(classifyTaskComplexity('ช่วยเปรียบเทียบจุดเด่นของเมนูทั้งหมดและสรุปสั้นๆ'), 'medium');
assert.equal(classifyTaskComplexity('ช่วยออกแบบระบบและวิเคราะห์เชิงลึกเรื่อง database schema'), 'complex');

const routeNoKey = selectRoute('complex', {});
assert.equal(routeNoKey.chain[0].provider, 'ollama');

const mediumWithKey = selectRoute('medium', { NVIDIA_API_KEY: 'dummy' });
assert.equal(mediumWithKey.chain[0].model, 'nvidia/nemotron-3.5-super-vl-120b-a12b');
assert.equal(mediumWithKey.chain[1].model, 'gemma4:e2b');

const complexWithKey = selectRoute('complex', { NVIDIA_API_KEY: 'dummy' });
assert.equal(complexWithKey.chain[0].model, 'nvidia/nemotron-3-ultra-550b-a55b');
assert.equal(complexWithKey.chain[0].stream, true);
assert.equal(complexWithKey.chain[1].model, 'nvidia/nemotron-3.5-super-vl-120b-a12b');
assert.equal(complexWithKey.chain[2].model, 'gemma4:e2b');

const complexRes = await routeAndGenerate([{ role: 'user', content: 'ออกแบบ database schema สำหรับระบบสะสมแต้มร้านกาแฟ 3 ตารางสั้นๆ' }]);
console.log('TIER_COMPLEX:', complexRes.used.provider, complexRes.used.model, '| fallback:', complexRes.fallbackTriggered, '| reasons:', complexRes.fallbackReasons);
assert.ok(complexRes.text.length > 0 && complexRes.zeroCostVerified);
console.log('PASS: Tier 2 (Super VL) + Tier 3 (Ultra Streaming) & 0-THB fallback verified.');
