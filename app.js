const MENU_ITEMS = [
  { id: 'espresso', name: 'Iced Americano', price: 75 },
  { id: 'latte', name: 'Dirty Latte', price: 95 },
  { id: 'matcha', name: 'Uji Matcha Oat', price: 110 }
];

let cartCount = 0;
let cartTotal = 0;

function addToCart(price) {
  cartCount += 1;
  cartTotal += price;
  document.getElementById('cart-count').textContent = String(cartCount);
  document.getElementById('cart-total').textContent = String(cartTotal);
}

function renderMenu() {
  const grid = document.getElementById('menu-grid');
  grid.innerHTML = MENU_ITEMS.map(item => `
    <div class="card">
      <div><strong>${item.name}</strong> — ${item.price} บาท</div>
      <button onclick="addToCart(${item.price})">สั่งซื้อ</button>
    </div>
  `).join('');
}

renderMenu();
