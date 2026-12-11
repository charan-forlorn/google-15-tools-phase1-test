const MENU_ITEMS = [
  { id: 'espresso', name: 'Iced Americano', category: 'Espresso', note: 'Crisp single-origin washed Ethiopian espresso over ice.', price: 75 },
  { id: 'latte', name: 'Dirty Latte', category: 'Espresso', note: 'Chilled creamy milk layered beneath a hot ristretto shot.', price: 95 },
  { id: 'matcha', name: 'Uji Matcha Oat', category: 'Matcha', note: 'Ceremonial Kyoto matcha whisked with silky oat milk.', price: 110 },
  { id: 'coldbrew', name: 'Yuzu Cold Brew', category: 'Cold Brew', note: '18-hour slow-steeped blend with bright Japanese yuzu.', price: 105 }
];

const cart = new Map();
let activeCategory = 'All';

function updateCartUI() {
  const listEl = document.getElementById('cart-list');
  let count = 0;
  let total = 0;
  const rows = [];

  for (const [id, qty] of cart.entries()) {
    const item = MENU_ITEMS.find(m => m.id === id);
    if (!item || qty <= 0) continue;
    count += qty;
    total += item.price * qty;
    rows.push(`
      <div class="cart-item">
        <div><strong>${item.name}</strong><br><small>${item.price} x ${qty} = ${item.price * qty} บาท</small></div>
        <div class="qty-ctl">
          <button class="qty-btn" onclick="changeQty('${id}', -1)">-</button>
          <span>${qty}</span>
          <button class="qty-btn" onclick="changeQty('${id}', 1)">+</button>
        </div>
      </div>
    `);
  }

  document.getElementById('cart-count').textContent = String(count);
  document.getElementById('cart-total').textContent = String(total);
  listEl.innerHTML = rows.length ? rows.join('') : '<p style="font-size:13px;color:var(--muted);margin:0;">ยังไม่มีรายการในตะกร้า</p>';
}

window.changeQty = function(id, delta) {
  const next = (cart.get(id) || 0) + delta;
  if (next <= 0) cart.delete(id);
  else cart.set(id, next);
  updateCartUI();
};

function renderMenu() {
  const grid = document.getElementById('menu-grid');
  const items = activeCategory === 'All' ? MENU_ITEMS : MENU_ITEMS.filter(m => m.category === activeCategory);
  grid.innerHTML = items.map(item => `
    <article class="card">
      <div>
        <h3>${item.name}</h3>
        <p class="note">${item.note}</p>
      </div>
      <div class="card-foot">
        <span class="price">${item.price} THB</span>
        <button class="btn" onclick="changeQty('${item.id}', 1)">Add to Cart</button>
      </div>
    </article>
  `).join('');
}

document.querySelectorAll('#category-pills .pill').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#category-pills .pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = btn.dataset.cat;
    renderMenu();
  });
});

document.getElementById('ask-ai-btn').addEventListener('click', async () => {
  const mood = document.getElementById('mood-input').value.trim() || 'อยากได้ความสดชื่น';
  const replyEl = document.getElementById('ai-reply');
  replyEl.textContent = 'กำลังถาม AI Barista (0 THB Router)...';
  const itemsInCart = [...cart.keys()].map(id => MENU_ITEMS.find(m => m.id === id)?.name).filter(Boolean);

  try {
    const res = await fetch('http://127.0.0.1:11435/v1beta/models/gemini-2.5-flash:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `แนะนำกาแฟ 1 เมนูจาก: Iced Americano (75), Dirty Latte (95), Uji Matcha Oat (110), Yuzu Cold Brew (105). อารมณ์: ${mood}. ในตะกร้า: ${itemsInCart.join(', ') || 'ยังไม่มี'}` }] }]
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    replyEl.textContent = text ? `[Live Proxy] ${text}` : '[Offline] แนะนำ Iced Americano (75 บาท)';
  } catch {
    const fallback = mood.includes('สดชื่น') ? 'Iced Americano (75 บาท) หรือ Yuzu Cold Brew (105 บาท)' : 'Dirty Latte (95 บาท)';
    replyEl.textContent = `[Offline Fallback 0 THB] แนะนำ ${fallback}`;
  }
});

function renderOrderHistory() {
  const el = document.getElementById('order-history');
  if (!el) return;
  const history = JSON.parse(localStorage.getItem('kopiflow_orders') || '[]');
  if (!history.length) {
    el.innerHTML = 'ยังไม่มีประวัติออเดอร์ในเครื่อง';
    return;
  }
  el.innerHTML = history.slice(-5).reverse().map((o, idx) => {
    const summary = (o.items || []).map(i => `${i.name} x${i.qty}`).join(', ');
    return `<div style="padding:6px 0;border-bottom:1px solid var(--border);"><strong>#${history.length - idx}</strong> · ${o.totalThb} บาท (${o.tier})<br><small>${summary}</small></div>`;
  }).join('');
}

document.getElementById('checkout-btn').addEventListener('click', () => {
  const statusEl = document.getElementById('order-status');
  const items = [];
  let totalThb = 0;
  for (const [id, qty] of cart.entries()) {
    const item = MENU_ITEMS.find(m => m.id === id);
    if (item && qty > 0) {
      items.push({ id: item.id, name: item.name, qty, price: item.price });
      totalThb += item.price * qty;
    }
  }
  if (!items.length) {
    statusEl.textContent = 'กรุณาเลือกเมนูก่อนยืนยันออเดอร์';
    return;
  }
  const payload = { userId: 'local-spark-guest', items, totalThb, tier: 'spark-free', createdAt: new Date().toISOString() };
  const history = JSON.parse(localStorage.getItem('kopiflow_orders') || '[]');
  history.push(payload);
  localStorage.setItem('kopiflow_orders', JSON.stringify(history));
  cart.clear();
  updateCartUI();
  renderOrderHistory();
  statusEl.textContent = `บันทึกออเดอร์ #${history.length} (${totalThb} บาท, spark-free) เรียบร้อยแล้ว`;
});

document.getElementById('clear-history-btn')?.addEventListener('click', () => {
  localStorage.removeItem('kopiflow_orders');
  renderOrderHistory();
});

fetch('./assets/manifest.json')
  .then(r => r.json())
  .then(m => {
    const audioFiles = (m.mediaAssets || []).filter(f => !f.endsWith('README.md'));
    document.getElementById('manifest-bar').innerHTML =
      `Manifest Synced (${m.generatedAt}): Brand ${m.brandAssets.length} ไฟล์ | Media ${audioFiles.length} ไฟล์ | Knowledge ${m.knowledgeDocs.length} ไฟล์`;
    const mediaSlot = document.getElementById('media-slot');
    if (mediaSlot) {
      if (audioFiles.length) {
        mediaSlot.innerHTML = audioFiles.map(f => `<div style="margin-bottom:8px;"><div>${f}</div><audio controls style="width:100%;margin-top:4px;" src="./${f}"></audio></div>`).join('');
      } else {
        mediaSlot.textContent = 'ยังไม่มีไฟล์เพลงใน assets/media/ — สร้างเพลงฟรีจาก flowmusic.app แล้วนำไฟล์ (.mp3/.wav) มาวางและรัน npm run sync เพื่อเล่นอัตโนมัติ';
      }
    }
  })
  .catch(() => {
    document.getElementById('manifest-bar').textContent = 'เปิดผ่าน HTTP server (เช่น npx serve) เพื่ออ่าน assets/manifest.json';
  });

renderMenu();
updateCartUI();
renderOrderHistory();
