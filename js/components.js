// Shared building blocks: SVG art, header, footer, the bag (cart) and the toast.
// Every builder returns an HTML string; pages drop them into placeholders.

// ---------- helpers ----------
function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let uidCounter = 0;
function uid(prefix) {
  uidCounter += 1;
  return prefix + uidCounter;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function stopsMarkup(stops) {
  return stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}" />`).join('');
}

// Where each page lives in this static build.
const ROUTES = {
  home: 'index.html',
  products: 'products.html',
  courses: 'courses.html',
  course: (id) => `course.html?c=${encodeURIComponent(id)}`,
  product: (slug) => `product.html?slug=${encodeURIComponent(slug)}`,
  category: (id) => (id === 'all' ? 'products.html' : `products.html?c=${encodeURIComponent(id)}`),
};

// ---------- drip divider ----------
const DRIP_SETS = { home: homeDrips, products: productsDrips, courses: coursesDrips, product: productDrips };

// Scalloped resin "drip" edge that hangs from the previous section's colour.
// The top band overlaps the drip shape so their shared edge never shows as a hairline when scaled.
function dripSvg(d, color) {
  return `<svg class="drip" viewBox="0 0 1440 110" preserveAspectRatio="xMidYMin slice" width="100%" height="113" aria-hidden="true">
    <path d="M0 -6 H1440 V5 H0 Z" fill="${color}" />
    <g transform="translate(0 3)"><path d="${d}" fill="${color}" /></g>
  </svg>`;
}

// <div data-drip="home:0" data-color="#FFE3F1"></div> → drip SVG
function mountDrips(root = document) {
  root.querySelectorAll('[data-drip]').forEach((el) => {
    const [set, index] = el.dataset.drip.split(':');
    el.outerHTML = dripSvg(DRIP_SETS[set][Number(index)], el.dataset.color);
  });
}

// ---------- icons ----------
const LINE = 'fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

const FACT_PATHS = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" />',
  clock: '<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" />',
  screen: '<rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4M10 8l4 2-4 2z" />',
};

function factIcon(name, size = 26, color = '#17123A') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="${color}" stroke-width="1.9" style="flex:0 0 ${size}px" ${LINE}>${FACT_PATHS[name]}</svg>`;
}

function checkIcon(size = 24, color = '#6B4EFF') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="${color}" stroke-width="1.9" style="flex:0 0 ${size}px" ${LINE}><path d="M5 12.5l4.5 4.5L19 7" /></svg>`;
}

function bagIcon(size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" ${LINE}>
    <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z" /><path d="M9 10V6.5a3 3 0 0 1 6 0V10" /></svg>`;
}

function menuIcon(open, size = 22) {
  const d = open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" ${LINE}><path d="${d}" /></svg>`;
}

function closeIcon(size = 22) {
  return menuIcon(true, size);
}

// ---------- logo ----------
function logoMark(size = 36) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 3 C27 13 33 19 33 26 A13 13 0 0 1 7 26 C7 19 13 13 20 3 Z" fill="#FF6FB5" />
    <circle cx="15.5" cy="24" r="3.4" fill="#FFFFFF" opacity="0.7" /></svg>`;
}

function logo(color = '#17123A', extraAttrs = '') {
  return `<a href="${ROUTES.home}" class="logo" style="color:${color}" ${extraAttrs}>${logoMark()}<span>Prajkta Resin World</span></a>`;
}

// ---------- mould ----------
const MOULD_SHAPES = {
  drop: 'M120 14 C160 74 202 116 202 156 A82 82 0 0 1 38 156 C38 116 80 74 120 14 Z',
  hex: 'M120 18 L208 68 V172 L120 222 L32 172 V68 Z',
  heart: 'M120 206 C30 150 14 96 44 62 C70 34 108 44 120 74 C132 44 170 34 196 62 C226 96 210 150 120 206 Z',
};

const RAINBOW_STOPS = [
  [0, '#2EC4B6'],
  [0.25, '#3A86FF'],
  [0.5, '#8338EC'],
  [0.75, '#FF5D8F'],
  [1, '#FFBE0B'],
];

/**
 * A silicone mould half-filled with resin. `level` is the resin surface height
 * inside the 240×240 box. Pass `from`/`to` for a diagonal gradient, or `stops`
 * for a horizontal multi-stop pour.
 */
function mouldShape({ shape = 'drop', from, to, stops, level = 83 }) {
  const clip = uid('m');
  const grad = uid('g');
  const outline = MOULD_SHAPES[shape];
  const gradient = stops
    ? `<linearGradient id="${grad}" x1="0" x2="1">${stopsMarkup(stops)}</linearGradient>`
    : `<linearGradient id="${grad}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}" /><stop offset="1" stop-color="${to}" /></linearGradient>`;
  return `<defs><clipPath id="${clip}"><path d="${outline}" /></clipPath>${gradient}</defs>
    <path d="${outline}" fill="#FFFFFF" stroke="#B9A6FF" stroke-width="18" stroke-linejoin="round" />
    <g clip-path="url(#${clip})">
      <path d="M0 ${level} C40 ${level - 10} 80 ${level + 10} 120 ${level} C160 ${level - 10} 200 ${level + 10} 240 ${level} V240 H0 Z" fill="url(#${grad})" />
      <path d="M30 ${level + 14} C70 ${level + 4} 110 ${level + 24} 150 ${level + 12}" stroke="#FFFFFF" stroke-width="4" fill="none" opacity="0.6" />
    </g>`;
}

function mouldIcon({ width = 90, ...shape }) {
  const w = typeof width === 'number' ? `${width}px` : width;
  return `<svg viewBox="0 0 240 240" style="width:${w};height:auto;display:block;overflow:visible" aria-hidden="true">${mouldShape(shape)}</svg>`;
}

// ---------- pour ----------
const DROP = 'M0 -12 C5 -5 8 -1 8 4 A8 8 0 0 1 -8 4 C-8 -1 -5 -5 0 -12 Z';

function fallingDrop({ x, y, scale = 1, color, delay = 0 }) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="${DROP}" fill="${color}" class="drop-fall" style="animation-delay:${delay}s" /></g>`;
}

/** The tipped measuring cup that pours the resin stream. */
function pourCup({ x, y, wide = false, scale = 1.25 }) {
  if (wide) {
    return `<g transform="translate(${x} ${y}) rotate(-118) translate(${(-67 * scale) / 1.25} 0) scale(${scale})">
      <path d="M0 0 H154 L139 150 Q77 162 14 150 Z" fill="#FFFFFF" stroke="#17123A" stroke-width="5" stroke-linejoin="round" />
      <path d="M3 3 H151 L151 46 H6 Z" fill="#FF4F9A" />
      <path d="M149 30 Q192 44 180 92 L143 98" stroke="#17123A" stroke-width="5" fill="none" stroke-linecap="round" />
      <path d="M29 64 L35 128" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.8" />
    </g>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(-118) translate(-45 0) scale(${scale})">
    <path d="M0 0 H102 L93 150 Q51 162 10 150 Z" fill="#FFFFFF" stroke="#17123A" stroke-width="5" stroke-linejoin="round" />
    <path d="M3 3 H99 L100 46 H4 Z" fill="#FF4F9A" />
    <path d="M99 30 Q140 44 128 92 L95 98" stroke="#17123A" stroke-width="5" fill="none" stroke-linecap="round" />
  </g>`;
}

const STREAM_STOPS = [
  [0, '#FF4F9A'],
  [0.2, '#6B4EFF'],
  [0.4, '#5536E0'],
  [0.6, '#2386E6'],
  [0.8, '#38A12A'],
  [1, '#7457FF'],
];

// ₹9,499, with the original price struck through before it when there is one.
function priceMarkup({ amount, was }) {
  return `${was ? `<s class="price-was">${formatINR(was)}</s>` : ''}${formatINR(amount)}`;
}

// ---------- product card ("You may also like" on product pages, "Our products" on home) ----------
// "Add to bag", or a link to the product page when the customer has choices to make.
function cardBuyButton(p, style) {
  return needsOptions(p)
    ? `<a href="${ROUTES.product(p.slug)}" class="btn btn-dark" style="${style}">Choose options</a>`
    : `<button type="button" class="btn btn-dark" style="${style}" data-add="${esc(p.slug)}">Add to bag</button>`;
}

function relatedCard(p) {
  const href = ROUTES.product(p.slug);
  return `<article class="related__card">
    <a href="${href}" aria-label="View ${esc(p.name)}" class="related__photo">
      <img src="${productImage(p, 0, true)}" alt="" loading="lazy" class="cover-img" />
      <span class="mono related__tag">${esc(categoryLabel(p.category).toUpperCase())}</span>
    </a>
    <div class="related__body">
      <h3 class="display" style="margin:0;font-size:26px;line-height:1.05">
        <a href="${href}" style="color:inherit;text-decoration:none">${esc(p.name)}</a>
      </h3>
      <p style="margin:0;color:#4A4570;font-size:15px;flex-grow:1">${esc(p.description)}</p>
      <div class="related__foot">
        <span class="display" style="font-size:28px">${cardPrice(p)}</span>
        ${cardBuyButton(p, 'padding:11px 18px;font-size:15px')}
      </div>
    </div>
  </article>`;
}

function emptyProducts() {
  return `<p style="grid-column:1/-1;margin:0;font-size:19px;color:#4A4570">New pieces are on their way. WhatsApp us at ${PHONE} for a custom order.</p>`;
}

// Fills `el` with product cards.
function mountProductCards(el, products) {
  el.innerHTML = products.length ? products.map(relatedCard).join('') : emptyProducts();
  el.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-add]');
    if (btn) Cart.addItem(makeCartItem(getProduct(btn.dataset.add)));
  });
}

// ---------- course card ("Our courses" on home, "Want to make your own?" on products) ----------
const MINI_COURSES = [
  {
    id: 'offline',
    tag: 'OFFLINE · STUDIO',
    title: 'Offline Resin Art Masterclass',
    text: 'Complete hands-on training, basic to advanced, at our studio.',
    pills: ['3 days · Pirangut, Pune', 'All materials included', 'Certificate', '30 days support'],
    mould: { shape: 'hex', from: '#C8F560', to: '#FF6FB5' },
  },
  {
    id: 'online',
    tag: 'ONLINE',
    title: 'Online Resin Art Masterclass',
    text: 'Basic to advanced resin art, live from home.',
    pills: ['Live on Zoom', '5–6 days', 'Certificate', '30 days support'],
    mould: { shape: 'drop', from: '#9FD8FF', to: '#6B4EFF' },
  },
];

function miniCourse(c) {
  return `<div class="mini-course" style="background:${COURSES[c.id].cardBg}">
    <div class="mini-course__top">
      <span class="tag-dark">${c.tag}</span>
      <div style="width:90px">${mouldIcon(c.mould)}</div>
    </div>
    <h3 class="display" style="margin:0;font-size:clamp(30px, 3.2vw, 42px);line-height:1.05">${c.title}</h3>
    <p style="margin:0;color:#4A4570">${c.text}</p>
    <div class="pill-row">${c.pills.map((p) => `<span class="pill">${p}</span>`).join('')}</div>
    <div class="mini-course__foot">
      <span class="display" style="font-size:40px">${priceMarkup(COURSES[c.id].prices[0])}</span>
      <a href="${ROUTES.course(c.id)}" class="btn btn-dark" style="font-weight:900">See more info →</a>
    </div>
  </div>`;
}

function mountMiniCourses(el) {
  el.innerHTML = MINI_COURSES.map(miniCourse).join('');
}

// ---------- cart store ----------
const Cart = (() => {
  const STORAGE_KEY = 'prw-bag-v2';
  const listeners = new Set();
  let items = load();
  let open = false;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable: keep the bag in memory */
    }
  }

  // Two lines with the same product + options merge into one.
  function lineKey(item) {
    return [item.slug, item.size, item.colour, item.text, item.giftBox ?? ''].join('|');
  }

  function emit() {
    listeners.forEach((fn) => fn());
  }

  function setItems(next) {
    items = next;
    save();
    emit();
  }

  return {
    get items() {
      return items;
    },
    get open() {
      return open;
    },
    get count() {
      return items.reduce((n, i) => n + i.qty, 0);
    },
    get subtotal() {
      return items.reduce((n, i) => n + i.unitPrice * i.qty, 0);
    },
    subscribe(fn) {
      listeners.add(fn);
    },
    setOpen(value) {
      if (open === value) return;
      open = value;
      emit();
    },
    addItem(item, { openBag = false } = {}) {
      const key = lineKey(item);
      const found = items.find((i) => i.key === key);
      setItems(found ? items.map((i) => (i.key === key ? { ...i, qty: i.qty + item.qty } : i)) : [...items, { ...item, key }]);
      if (openBag) this.setOpen(true);
      else Toast.show(`${item.name} added to your bag`);
    },
    setQty(key, qty) {
      setItems(qty <= 0 ? items.filter((i) => i.key !== key) : items.map((i) => (i.key === key ? { ...i, qty } : i)));
    },
    removeItem(key) {
      setItems(items.filter((i) => i.key !== key));
    },
    clear() {
      setItems([]);
    },
  };
})();

// ---------- toast ----------
const Toast = (() => {
  let el;
  let timer;

  function mount() {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (e.target.closest('button')) Cart.setOpen(true);
    });
  }

  function show(message) {
    clearTimeout(timer);
    el.innerHTML = `<span>${esc(message)}</span><button type="button">View bag →</button>`;
    el.classList.add('is-on');
    timer = setTimeout(() => {
      el.classList.remove('is-on');
      el.innerHTML = '';
    }, 2600);
  }

  return { mount, show };
})();

// ---------- bag drawer ----------
const PAYMENT = 'Cash on delivery';

// "6 inch · Rose · “Priya” · Gift box +₹99"
function cartOptions(i, sep) {
  return [i.size, i.colour, i.text && `“${i.text}”`, i.giftBox != null && `Gift box +${formatINR(i.giftBox)}`]
    .filter(Boolean)
    .join(sep);
}

function buildOrderMessage(items, subtotal, form) {
  const lines = items.map((i, n) => {
    const opts = cartOptions(i, ', ');
    return `${n + 1}. ${i.name} × ${i.qty}${opts ? ` (${opts})` : ''} — ${formatINR(i.unitPrice * i.qty)}`;
  });
  return [
    'Namaskar Prajkta Resin World! I’d like to place an order:',
    '',
    ...lines,
    '',
    `Total: ${formatINR(subtotal)}`,
    '',
    `Name: ${form.name}`,
    `Phone: ${form.phone}`,
    `Address: ${form.address}`,
    `Payment: ${PAYMENT}`,
    form.note ? `Note: ${form.note}` : null,
  ]
    .filter((l) => l !== null)
    .join('\n');
}

const Drawer = (() => {
  let root;
  let panel;
  let body;
  let step = 'bag';
  let errors = {};
  const form = { name: '', phone: '', address: '', note: '' };

  function mount() {
    root = document.createElement('div');
    root.className = 'bag';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = `<div class="bag__scrim" data-close></div>
      <aside class="bag__panel" role="dialog" aria-modal="true" aria-label="Your bag" tabindex="-1"></aside>`;
    document.body.appendChild(root);
    panel = root.querySelector('.bag__panel');

    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('change', onInput);
    root.addEventListener('submit', placeOrder);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && Cart.open) Cart.setOpen(false);
    });

    let wasOpen = false;
    Cart.subscribe(() => {
      if (Cart.open !== wasOpen) {
        wasOpen = Cart.open;
        root.classList.toggle('is-open', Cart.open);
        root.setAttribute('aria-hidden', String(!Cart.open));
        document.body.classList.toggle('no-scroll', Cart.open);
        if (Cart.open) {
          render();
          panel.focus();
        } else if (step === 'done') {
          step = 'bag';
        }
        return;
      }
      // Items changed. The checkout form keeps its own DOM so typing isn't interrupted.
      if (step !== 'checkout') render();
    });
    render();
  }

  function heading() {
    const eyebrow = step === 'checkout' ? 'CHECKOUT' : 'YOUR BAG';
    const title = step === 'done' ? 'Order sent!' : step === 'checkout' ? 'Almost poured.' : 'Fresh from the mould.';
    return `<div class="bag__head">
      <div>
        <p class="mono" style="margin:0;font-size:13px;color:#6B4EFF">${eyebrow}</p>
        <h2 class="display" style="margin:0;font-size:36px;line-height:1">${title}</h2>
      </div>
      <button type="button" class="bag__close" data-close aria-label="Close bag">${closeIcon()}</button>
    </div>`;
  }

  function listView() {
    const rows = Cart.items
      .map((i) => {
        const opts = cartOptions(i, ' · ');
        return `<li class="bag__item">
          <div class="bag__thumb"><img src="${esc(i.image)}" alt="" class="cover-img" /></div>
          <div class="bag__info">
            <p class="display" style="margin:0;font-size:21px;line-height:1.1">${esc(i.name)}</p>
            <p class="bag__opts">${esc(opts)}</p>
            <div class="bag__row">
              <div class="qty qty--sm">
                <button type="button" aria-label="Decrease ${esc(i.name)}" data-qty="${esc(i.key)}" data-delta="-1">−</button>
                <span>${i.qty}</span>
                <button type="button" aria-label="Increase ${esc(i.name)}" data-qty="${esc(i.key)}" data-delta="1">+</button>
              </div>
              <span class="display" style="font-size:22px">${formatINR(i.unitPrice * i.qty)}</span>
            </div>
            <button type="button" class="bag__remove" data-remove="${esc(i.key)}">Remove</button>
          </div>
        </li>`;
      })
      .join('');
    return `<ul class="bag__list">${rows}</ul>
      <div class="bag__foot">
        <div class="bag__total">
          <span class="mono" style="font-size:13px;color:#4A4570">TOTAL</span>
          <span class="display" style="font-size:40px;line-height:1">${formatINR(Cart.subtotal)}</span>
        </div>
        <button type="button" class="btn btn-dark" style="width:100%;font-size:18px;padding:18px" data-step="checkout">Checkout · ${formatINR(Cart.subtotal)}</button>
      </div>`;
  }

  function field(name, label, input) {
    const err = errors[name] ? `<em>${errors[name]}</em>` : '';
    return `<label class="field"><span>${label}</span>${input}${err}</label>`;
  }

  function checkoutView() {
    const invalid = (name) => `aria-invalid="${Boolean(errors[name])}"`;
    return `<form class="bag__form" novalidate>
      ${field('name', 'Name', `<input name="name" value="${esc(form.name)}" autocomplete="name" ${invalid('name')} />`)}
      ${field('phone', 'Mobile number (with country code)', `<input name="phone" type="tel" value="${esc(form.phone)}" placeholder="+91 98765 43210" autocomplete="tel" inputmode="tel" ${invalid('phone')} />`)}
      ${field('address', 'Delivery address', `<textarea name="address" rows="3" autocomplete="street-address" ${invalid('address')}>${esc(form.address)}</textarea>`)}
      <div class="field"><span>Payment</span><p class="pay-option is-on" style="margin:0;align-self:flex-start">${PAYMENT}</p></div>
      ${field('note', 'Note (optional)', `<input name="note" value="${esc(form.note)}" placeholder="Gift message, date needed by…" />`)}
      <div class="bag__foot" style="border-top:0;padding-top:0">
        <button type="submit" class="btn btn-dark" style="width:100%;font-size:18px;padding:18px">Place order on WhatsApp · ${formatINR(Cart.subtotal)}</button>
        <button type="button" class="bag__back" data-step="bag">← Back to bag</button>
      </div>
    </form>`;
  }

  function render() {
    let content;
    if (step === 'done') {
      content = `<div class="bag__empty">
        <p>Your order opened in WhatsApp. Hit send there and we’ll confirm your pour, payment and delivery.</p>
        <button type="button" class="btn btn-dark" data-close>Keep browsing</button>
      </div>`;
    } else if (Cart.items.length === 0) {
      content = `<div class="bag__empty">
        <p>Your bag is empty. Every piece is hand-poured to order.</p>
        <a href="${ROUTES.products}" class="btn btn-dark" data-close>See all products →</a>
      </div>`;
    } else {
      content = step === 'bag' ? listView() : checkoutView();
    }
    panel.innerHTML = heading() + content;
  }

  function onClick(e) {
    const t = e.target.closest('[data-close], [data-qty], [data-remove], [data-step]');
    if (!t) return;
    if (t.hasAttribute('data-close')) {
      Cart.setOpen(false);
    } else if (t.dataset.qty) {
      const item = Cart.items.find((i) => i.key === t.dataset.qty);
      if (item) Cart.setQty(item.key, item.qty + Number(t.dataset.delta));
    } else if (t.dataset.remove) {
      Cart.removeItem(t.dataset.remove);
    } else if (t.dataset.step) {
      step = t.dataset.step;
      render();
    }
  }

  function onInput(e) {
    const { name, value } = e.target;
    if (!(name in form)) return;
    form[name] = value;
  }

  function placeOrder(e) {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = 'Please tell us your name';
    // Delivery is worldwide, so any number with 8–15 digits is accepted.
    if (!/^\+?\d{8,15}$/.test(form.phone.replace(/[\s()-]/g, ''))) next.phone = 'Enter your mobile number with country code';
    if (form.address.trim().length < 8) next.address = 'Add your full delivery address';
    errors = next;
    if (Object.keys(next).length) {
      render();
      return;
    }
    window.open(whatsappLink(buildOrderMessage(Cart.items, Cart.subtotal, form)), '_blank', 'noopener');
    step = 'done';
    Cart.clear();
    render();
  }

  return { mount };
})();

// ---------- header ----------
const NAV_LINKS = [
  { href: ROUTES.home, label: 'Home', page: 'home' },
  { href: ROUTES.courses, label: 'Courses', page: 'courses' },
  { href: ROUTES.products, label: 'Products', page: 'products' },
  { href: `${ROUTES.courses}#enquiry`, label: 'Contact', page: null },
];

/**
 * <div data-header data-bg="#FFE3F1" data-underline="false"></div>
 * `underline` shows the active-page underline used on the inner pages.
 */
function mountHeader() {
  const el = document.querySelector('[data-header]');
  if (!el) return;
  const bg = el.dataset.bg;
  const underline = el.dataset.underline !== 'false';
  const current = document.body.dataset.page;
  const links = NAV_LINKS.map((l) => {
    const active = l.page === current;
    return `<a href="${l.href}"${active ? ' class="is-active" aria-current="page"' : ''}>${l.label}</a>`;
  }).join('');

  el.className = 'site-header';
  el.style.setProperty('--header-bg', bg);
  el.innerHTML = `<header style="color:#17123A">
    <div class="site-header__bar">
      ${logo()}
      <div class="header-actions" style="gap:28px">
        <nav id="site-nav" class="site-nav${underline ? ' site-nav--underline' : ''}" aria-label="Main">${links}</nav>
        <div class="header-actions">
          <button type="button" class="bag-btn">${bagIcon()}<span class="bag-btn__label">Bag</span><span class="bag-btn__count"></span></button>
          <button type="button" class="menu-btn" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">${menuIcon(false)}</button>
        </div>
      </div>
    </div>
  </header>`;

  const nav = el.querySelector('.site-nav');
  const menuBtn = el.querySelector('.menu-btn');
  const bagBtn = el.querySelector('.bag-btn');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menuBtn.innerHTML = menuIcon(open);
  };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
  bagBtn.addEventListener('click', () => Cart.setOpen(true));

  const paintCount = () => {
    bagBtn.querySelector('.bag-btn__count').textContent = Cart.count;
    bagBtn.setAttribute('aria-label', `Open bag, ${Cart.count} items`);
  };
  paintCount();
  Cart.subscribe(paintCount);

  // Once the page scrolls, the fixed header turns white with a soft shadow.
  const paintShadow = () => el.classList.toggle('is-scrolled', window.scrollY > 4);
  paintShadow();
  window.addEventListener('scroll', paintShadow, { passive: true });
}

// ---------- footer ----------
// <div data-footer data-footer-drip="home:7" data-edge="#F4F1FF"></div>
// Without data-footer-drip the footer sits flush under a dark section, with a hairline between.
function mountFooter() {
  const el = document.querySelector('[data-footer]');
  if (!el) return;
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  let drip = '';
  if (el.dataset.footerDrip) {
    const [set, index] = el.dataset.footerDrip.split(':');
    drip = dripSvg(DRIP_SETS[set][Number(index)], el.dataset.edge);
  } else {
    footer.classList.add('site-footer--flush');
  }
  footer.innerHTML = `${drip}
    <div class="site-footer__bar">
      ${logo('#F4F1FF', 'data-to-top')}
      <span style="font-family:var(--mono);font-size:14px">© 2026 Prajkta Resin World</span>
    </div>`;
  el.replaceWith(footer);
  if (document.body.dataset.page === 'home') {
    footer.querySelector('[data-to-top]').addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

// ---------- page boot ----------
// Scrolls to the #section named in the URL once the page has rendered.
function scrollToHash() {
  if (!location.hash) return;
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target) setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}

function smoothScrollLinks(root = document) {
  root.querySelectorAll('a[data-scroll]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById(a.getAttribute('href').slice(1))?.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

/** Mounts everything shared, then runs the page's own render function (which may wait for products). */
async function bootPage(renderPage) {
  mountHeader();
  mountDrips();
  mountFooter();
  smoothScrollLinks();
  Drawer.mount();
  Toast.mount();
  if (renderPage) await renderPage();
  scrollToHash();
}
