// Products: all pieces, with category filters (?c=jewellery etc.)
(() => {
  function productCard(p) {
    const href = ROUTES.product(p.slug);
    return `<article class="product-card">
      <a href="${href}" aria-label="View ${esc(p.name)}" class="product-card__photo">
        <img src="${productImage(p, 0, true)}" alt="" loading="lazy" class="cover-img" />
        <span class="mono product-card__tag">${esc(categoryLabel(p.category).toUpperCase())}</span>
      </a>
      <div class="product-card__body">
        <h3 class="display" style="margin:0;font-size:36px;line-height:1.02">${esc(p.name)}</h3>
        <p style="margin:0;color:#4A4570;font-size:17px;max-width:440px">${esc(p.description)}</p>
        <div class="product-card__foot">
          <span class="display" style="font-size:38px">${cardPrice(p)}</span>
          <div style="display:flex;gap:10px">
            <a href="${href}" class="btn btn-outline-white">View</a>
            ${cardBuyButton(p, '')}
          </div>
        </div>
      </div>
    </article>`;
  }

  // Only categories that have products get a chip.
  function shownCategories() {
    const used = CATEGORIES.filter((c) => PRODUCTS.some((p) => p.category === c.id));
    return [{ id: 'all', label: 'All' }, ...used];
  }

  function currentCategory() {
    const c = new URLSearchParams(location.search).get('c');
    return shownCategories().some((cat) => cat.id === c) ? c : 'all';
  }

  function renderList() {
    const active = currentCategory();
    const shown = active === 'all' ? PRODUCTS : PRODUCTS.filter((p) => p.category === active);

    document.getElementById('filter-chips').innerHTML = shownCategories()
      .map(
        (c) =>
          `<button type="button" class="chip${active === c.id ? ' is-on' : ''}" aria-pressed="${active === c.id}" data-cat="${esc(c.id)}">${esc(c.label)}</button>`
      )
      .join('');
    document.getElementById('piece-count').textContent = `${shown.length} ${shown.length === 1 ? 'PIECE' : 'PIECES'}`;
    document.getElementById('shop').innerHTML = shown.length ? shown.map(productCard).join('') : emptyProducts();
  }

  bootPage(async () => {
    mountMiniCourses(document.getElementById('learn-courses'));
    document.getElementById('cta-mould').innerHTML = mouldIcon({ shape: 'heart', from: '#FF6FB5', to: '#6B4EFF', level: 52, width: '100%' });
    document.getElementById('custom-whatsapp').href = whatsappLink('Namaskar! I’d like a custom resin piece made. Here’s the story:');
    await loadStore();
    renderList();

    document.getElementById('filter-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-cat]');
      if (!chip) return;
      history.replaceState(null, '', ROUTES.category(chip.dataset.cat));
      renderList();
    });
    document.getElementById('shop').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-add]');
      if (btn) Cart.addItem(makeCartItem(getProduct(btn.dataset.add)));
    });
  });
})();
