// Product page (product.html?slug=…): photos, size, colour, name, gift box, quantity and bag.
(() => {
  // The resin "drips" hanging under the main photo.
  const PHOTO_DRIPS = [
    'M55.8 -8.0 V0.0 C55.8 10.0 57.4 3.0 57.4 11.5 A8.5 8.5 0 0 0 74.4 11.5 C74.4 3.0 76.0 10.0 76.0 0.0 V-8.0 Z',
    'M380.4 -8.0 V0.0 C380.4 10.5 381.6 7.7 381.6 14.4 A6.6 6.6 0 0 0 394.9 14.4 C394.9 7.7 396.2 10.5 396.2 0.0 V-8.0 Z',
    'M163.1 -8.0 V0.0 C163.1 21.6 164.4 29.5 164.4 36.4 A6.9 6.9 0 0 0 178.1 36.4 C178.1 29.5 179.4 21.6 179.4 0.0 V-8.0 Z',
    'M407.4 -8.0 V0.0 C407.4 19.9 408.7 26.2 408.7 33.0 A6.8 6.8 0 0 0 422.3 33.0 C422.3 26.2 423.6 19.9 423.6 0.0 V-8.0 Z',
    'M306.8 -8.0 V0.0 C306.8 16.1 308.5 14.8 308.5 23.5 A8.7 8.7 0 0 0 325.8 23.5 C325.8 14.8 327.4 16.1 327.4 0.0 V-8.0 Z',
    'M531.1 -8.0 V0.0 C531.1 9.7 532.2 7.3 532.2 13.3 A6.0 6.0 0 0 0 544.3 13.3 C544.3 7.3 545.4 9.7 545.4 0.0 V-8.0 Z',
  ];
  const TEXT_MAX = 10;

  let product;
  let state;

  const priceRow = () => product.sizes.find((s) => s.label === state.size) ?? product;
  const giftBox = () => (state.giftBox ? product.giftBoxPrice : 0);
  const unitPrice = () => priceRow().price + giftBox();
  const cartItem = () => makeCartItem(product, state);

  function configuratorMarkup() {
    const p = product;
    const thumbs =
      p.images.length > 1
        ? p.images
            .map(
              (_, n) => `<button type="button" aria-label="View photo ${n + 1}" class="pdp__thumb" data-photo="${n}">
                <img src="${productImage(p, n, true)}" alt="" class="cover-img" /></button>`
            )
            .join('')
        : '';

    const sizes = p.sizes.length
      ? `<fieldset class="pdp__group">
          <legend class="pdp__label">CHOOSE A SIZE</legend>
          <div class="addons">
            ${p.sizes
              .map(
                (s) => `<label class="addon size-option">
                  <span style="display:flex;gap:10px;align-items:center">
                    <input type="radio" name="size" value="${esc(s.label)}" />
                    <span style="font-weight:600">${esc(s.label)}</span>
                  </span>
                  <span class="mono">${wasPrice(s) ? `<s class="size-was">${formatINR(s.mrp)}</s> ` : ''}${formatINR(s.price)}</span>
                </label>`
              )
              .join('')}
          </div>
        </fieldset>`
      : '';

    const colours = p.colors.length
      ? `<fieldset class="pdp__group">
          <legend class="pdp__label">CHOOSE A COLOUR</legend>
          <div class="swatches">
            ${p.colors
              .map(
                (c) => `<label class="swatch">
                  <input type="radio" name="colour" value="${esc(c.name)}" />
                  <span class="swatch__dot" style="background:${esc(c.hex)}"></span>
                  <span class="swatch__name">${esc(c.name)}</span>
                </label>`
              )
              .join('')}
          </div>
        </fieldset>`
      : '';

    const personalise = p.personalise
      ? `<div class="pdp__group">
          <p class="pdp__label">YOUR NAME, WORD OR LETTER</p>
          <label>
            <span class="sr">Your name, word or letter</span>
            <input type="text" class="pdp__text" id="personal-text" maxlength="${TEXT_MAX}" placeholder="e.g. P or Priya" />
          </label>
          <p class="pdp__hint" id="personal-hint"></p>
        </div>`
      : '';

    return `<div class="pdp__gallery">
        <div class="pdp__photo"><img id="photo" src="${productImage(p, 0)}" alt="${esc(p.name)}" class="cover-img" /></div>
        <svg viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true" class="pdp__drips">
          ${PHOTO_DRIPS.map((d) => `<path d="${d}" fill="#FFFFFF" />`).join('')}
        </svg>
        <div class="pdp__thumbs" id="thumbs">${thumbs}</div>
      </div>

      <div class="pdp__info">
        <div>
          <p class="mono" style="margin:0 0 10px;color:#FF6FB5;font-size:15px">// HAND-POURED BY PRAJKTA RESIN WORLD</p>
          <h1 class="display" style="margin:0;font-size:clamp(48px, 5.6vw, 84px);line-height:0.95">${esc(p.name)}</h1>
          <p style="margin:14px 0 0;font-size:19px;color:#4A4570">${esc(p.description)}</p>
        </div>

        ${p.tags.length ? `<div class="pill-row">${p.tags.map((t) => `<span class="pill" style="padding:7px 14px;font-size:14px">${esc(t)}</span>`).join('')}</div>` : ''}

        ${sizes}
        ${colours}
        ${personalise}

        <div class="pdp__group">
          <p class="pdp__label">ADD-ONS</p>
          <div class="addons">
            <label class="addon" id="giftbox">
              <span style="display:flex;gap:10px;align-items:center">
                <input type="checkbox" name="giftbox" />
                <span style="font-weight:600">Gift box</span>
              </span>
              <span class="mono">+${formatINR(p.giftBoxPrice)}</span>
            </label>
          </div>
        </div>

        <div class="pdp__total-row">
          <div class="qty">
            <button type="button" aria-label="Decrease quantity" data-qty="-1">−</button>
            <span aria-live="polite" id="qty"></span>
            <button type="button" aria-label="Increase quantity" data-qty="1">+</button>
          </div>
          <div style="text-align:right">
            <p class="pdp__label" style="margin:0">TOTAL</p>
            <p class="display" style="margin:0;font-size:44px;line-height:1" id="total"></p>
          </div>
        </div>

        <div class="pdp__buy">
          <button type="button" class="btn btn-dark" style="flex:1 1 220px;padding:18px;font-size:18px" id="buy-now"></button>
          <button type="button" class="btn btn-outline" style="flex:0 1 180px;padding:16px;font-size:18px" id="add-to-bag">Add to bag</button>
        </div>

        <div class="pdp__meta">
          <div>
            <p style="margin:0;font-weight:800">Delivery</p>
            <p style="margin:0;color:#4A4570">Worldwide shipping</p>
          </div>
          <div>
            <p style="margin:0;font-weight:800">Payment</p>
            <p style="margin:0;color:#4A4570">Cash on delivery</p>
          </div>
          <div>
            <p style="margin:0;font-weight:800">Custom orders</p>
            <a href="${whatsappLink(`Namaskar! I’d like a custom ${p.name}.`)}" target="_blank" rel="noopener noreferrer" style="margin:0;color:#4A4570;display:block">WhatsApp ${PHONE}</a>
          </div>
        </div>
      </div>`;
  }

  // Repaints everything that depends on the chosen options.
  function update() {
    document.querySelectorAll('.pdp__thumb').forEach((btn) => {
      const on = Number(btn.dataset.photo) === state.photo;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('.swatch, .size-option, #giftbox').forEach((label) => {
      const input = label.querySelector('input');
      if (input.name === 'colour') input.checked = input.value === state.colour;
      if (input.name === 'size') input.checked = input.value === state.size;
      if (input.name === 'giftbox') input.checked = state.giftBox;
      label.classList.toggle('is-on', input.checked);
    });

    const hint = document.getElementById('personal-hint');
    if (hint) {
      hint.textContent = state.textError ? 'Please type the name, word or letter you want.' : `${state.text.length}/${TEXT_MAX} characters`;
      hint.style.color = state.textError ? '#D62F5E' : '';
    }

    const total = unitPrice() * state.qty;
    const mrp = wasPrice(priceRow());
    document.getElementById('qty').textContent = state.qty;
    document.getElementById('total').innerHTML = priceMarkup({ amount: total, was: mrp && (mrp + giftBox()) * state.qty });
    document.getElementById('buy-now').textContent = `Buy now · ${formatINR(total)}`;
  }

  function showPhoto(n) {
    if (n === state.photo) return;
    state.photo = n;
    const photo = document.getElementById('photo');
    photo.src = productImage(product, n);
    photo.style.animation = 'none';
    void photo.offsetWidth;
    photo.style.animation = '';
    update();
  }

  // The name/letter is required when the product asks for one.
  function addToBag(openBag) {
    if (product.personalise && !state.text.trim()) {
      state.textError = true;
      update();
      document.getElementById('personal-text').focus();
      return;
    }
    Cart.addItem(cartItem(), { openBag });
  }

  bootPage(async () => {
    await loadStore();
    product = getProduct(new URLSearchParams(location.search).get('slug'));
    if (!product) {
      location.replace('404.html');
      return;
    }
    state = {
      photo: 0,
      size: product.sizes[0]?.label ?? '',
      colour: product.colors[0]?.name ?? '',
      text: '',
      textError: false,
      giftBox: false,
      qty: 1,
    };

    document.title = `${product.name} — Prajkta Resin World`;
    document.getElementById('crumb-name').textContent = product.name;

    const config = document.getElementById('configurator');
    config.innerHTML = configuratorMarkup();
    update();

    config.addEventListener('click', (e) => {
      const thumb = e.target.closest('[data-photo]');
      if (thumb) showPhoto(Number(thumb.dataset.photo));
      const qtyBtn = e.target.closest('[data-qty]');
      if (qtyBtn) {
        state.qty = Math.min(20, Math.max(1, state.qty + Number(qtyBtn.dataset.qty)));
        update();
      }
    });
    config.addEventListener('change', (e) => {
      const input = e.target;
      if (input.name === 'colour') state.colour = input.value;
      if (input.name === 'size') state.size = input.value;
      if (input.name === 'giftbox') state.giftBox = input.checked;
      update();
    });
    document.getElementById('personal-text')?.addEventListener('input', (e) => {
      state.text = e.target.value;
      state.textError = false;
      update();
    });
    document.getElementById('buy-now').addEventListener('click', () => addToBag(true));
    document.getElementById('add-to-bag').addEventListener('click', () => addToBag(false));

    document.getElementById('faqs').innerHTML = FAQS.map(
      (f, i) => `<details class="faq"${i === 0 ? ' open' : ''}><summary>${f.q}</summary><p>${f.a}</p></details>`
    ).join('');

    // Same category first, then the newest of the rest.
    const others = PRODUCTS.filter((p) => p.slug !== product.slug);
    const related = [...others.filter((p) => p.category === product.category), ...others.filter((p) => p.category !== product.category)];
    mountProductCards(document.getElementById('related'), related.slice(0, 4));
  });
})();
