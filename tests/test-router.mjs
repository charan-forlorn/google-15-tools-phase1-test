import assert from 'node:assert/strict';
import { classifyTaskComplexity, selectRoute, routeAndGenerate } from '../src/model-router.mjs';

assert.equal(classifyTaskComplexity('แนะนำกาแฟ 1 แก้ว'), 'simple');
assert.equal(classifyTaskComplexity('ช่วยเปรียบเทียบจุดเด่นของเมนูทั้งหมดและสรุปสั้นๆ'), 'medium');
assert.equal(classifyTaskComplexity('ช่วยออกแบบระบบและวิเคราะห์เชิงลึกเรื่อง database schema'), 'complex');

const routeNoKey = selectRoute('complex', {});
assert.equal(routeNoKey.chain[0].provider, 'ollama');

const routeWithKey = selectRoute('complex', { NVIDIA_API_KEY: 'dummy' });
assert.equal(routeWithKey.chain[0].model, 'nvidia/nemotron-3-ultra-550b-a55b');
assert.equal(routeWithKey.chain[1].model, 'nvidia/nemotron-3.5-super-vl-120b-a12b');
assert.equal(routeWithKey.chain[2].model, 'gemma4:e2b');

const visionRoute = selectRoute('simple', { NVIDIA_API_KEY: 'dummy' }, { hasImage: true });
assert.equal(visionRoute.chain[0].model, 'nvidia/nemotron-3.5-super-vl-120b-a12b');

// Live execution check
const complexRes = await routeAndGenerate([{ role: 'user', content: 'ช่วยออกแบบระบบและวิเคราะห์เชิงลึกโครงสร้าง database schema สำหรับร้านกาแฟ 3 บรรทัด' }]);
console.log('TIER_COMPLEX:', complexRes.used.provider, complexRes.used.model, '| fallback:', complexRes.fallbackTriggered, '| reasons:', complexRes.fallbackReasons);
assert.ok(complexRes.text.length > 0 && complexRes.zeroCostVerified);
console.log('PASS: Locked NIM models (Ultra + Super VL) & 0-THB fallback verified.');
