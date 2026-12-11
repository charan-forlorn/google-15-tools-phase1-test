import assert from 'node:assert/strict';
import { classifyTaskComplexity, selectRoute, routeAndGenerate } from '../src/model-router.mjs';

// 1. Unit checks for complexity classification & routing
assert.equal(classifyTaskComplexity('แนะนำกาแฟ 1 แก้ว'), 'simple');
assert.equal(classifyTaskComplexity('ช่วยเปรียบเทียบจุดเด่นของเมนูทั้งหมดและสรุปสั้นๆ'), 'medium');
assert.equal(classifyTaskComplexity('ช่วยออกแบบระบบและวิเคราะห์เชิงลึกเรื่อง database schema'), 'complex');

const routeNoKey = selectRoute('complex', {});
assert.equal(routeNoKey.primary.provider, 'ollama');

const routeWithKey = selectRoute('complex', { NVIDIA_API_KEY: 'dummy' });
assert.equal(routeWithKey.primary.provider, 'nvidia-nim');

// 2. Live 3-Tier Execution Test on charan
const simpleRes = await routeAndGenerate([{ role: 'user', content: 'แนะนำเมนูเย็น 1 แก้ว ตอบ 1 ประโยค' }]);
console.log('TIER_SIMPLE:', simpleRes.used.provider, simpleRes.used.model, '| fallback:', simpleRes.fallbackTriggered);
assert.equal(simpleRes.used.provider, 'ollama');

const mediumRes = await routeAndGenerate([{ role: 'user', content: 'ช่วยสรุปข้อดีของกาแฟคั่วกลางและคั่วเข้มแบบเปรียบเทียบสั้นๆ' }]);
console.log('TIER_MEDIUM:', mediumRes.used.provider, mediumRes.used.model, '| fallback:', mediumRes.fallbackTriggered);

const complexRes = await routeAndGenerate([{ role: 'user', content: 'ช่วยออกแบบระบบและวิเคราะห์เชิงลึกโครงสร้าง database schema สำหรับร้านกาแฟ 3 บรรทัด' }]);
console.log('TIER_COMPLEX:', complexRes.used.provider, complexRes.used.model, '| fallback:', complexRes.fallbackTriggered, '| cost:', complexRes.used.cost);
assert.ok(complexRes.text.length > 0 && complexRes.zeroCostVerified);

console.log('PASS: 3-Tier Zero-Cost Model Router (Ollama + NVIDIA NIM) verified.');
