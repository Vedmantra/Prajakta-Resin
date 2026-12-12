// Admin page helpers: confirmations, categories, photos, tags and sizes.

document.addEventListener('submit', (e) => {
  const message = e.target.dataset.confirm;
  if (message && !confirm(message)) e.preventDefault();
});

// ---------- categories: "Rename" unlocks the name, a second tap saves it ----------
document.querySelectorAll('.cats__rename').forEach((form) => {
  const input = form.querySelector('input[name="label"]');
  const button = form.querySelector('button');
  form.addEventListener('submit', (e) => {
    if (!input.readOnly) return;
    e.preventDefault();
    input.readOnly = false;
    input.focus();
    input.select();
    button.textContent = 'Save';
    button.classList.replace('btn-outline', 'btn-dark');
  });
});

const addCategory = document.getElementById('add-category');
if (addCategory) {
  addCategory.addEventListener('click', () => {
    addCategory.hidden = true;
    const form = document.getElementById('add-category-form');
    form.hidden = false;
    form.querySelector('input[name="label"]').focus();
  });
  document.getElementById('cancel-category').addEventListener('click', () => {
    document.getElementById('add-category-form').hidden = true;
    addCategory.hidden = false;
  });
}

// ---------- photos: every pick adds to the list; ✕ takes one out ----------
const picker = document.getElementById('new-images');
if (picker) {
  const grid = document.getElementById('photos');
  const addTile = picker.closest('.photo--add');
  let files = [];

  const mainChecked = () => grid.querySelector('input[name="main"]:checked');
  const firstMain = () => grid.querySelector('.photo:not([hidden]) input[name="main"]');

  // The browser only sends what's in the file input, so it's rebuilt from `files` each time.
  function syncInput() {
    const dt = new DataTransfer();
    files.forEach((f) => dt.items.add(f));
    picker.files = dt.files;
  }

  function renderNew(wasMain = mainChecked()?.value) {
    grid.querySelectorAll('.photo--new').forEach((tile) => {
      URL.revokeObjectURL(tile.querySelector('img').src);
      tile.remove();
    });
    files.forEach((file, i) => {
      const tile = document.createElement('div');
      tile.className = 'photo photo--new';
      tile.innerHTML = `<img alt="" class="cover-img" />
        <button type="button" class="photo__x" data-remove-new="${i}" aria-label="Remove photo">✕</button>
        <label class="photo__main"><input type="radio" name="main" value="new:${i}" /><span>Main</span></label>`;
      tile.querySelector('img').src = URL.createObjectURL(file);
      grid.insertBefore(tile, addTile);
    });
    const keep = wasMain && grid.querySelector(`input[name="main"][value="${CSS.escape(wasMain)}"]`);
    if (keep) keep.checked = true;
    else if (firstMain()) firstMain().checked = true;
    syncInput();
  }

  picker.addEventListener('change', () => {
    // `files` still holds the earlier picks; the input now holds only the new ones.
    files = [...files, ...picker.files];
    renderNew();
  });

  grid.addEventListener('click', (e) => {
    const removeNew = e.target.closest('[data-remove-new]');
    if (removeNew) {
      const i = Number(removeNew.dataset.removeNew);
      let main = mainChecked()?.value;
      files.splice(i, 1);
      // New photos after the removed one shift down by one place.
      if (main?.startsWith('new:')) {
        const j = Number(main.slice(4));
        main = j === i ? null : `new:${j > i ? j - 1 : j}`;
      }
      renderNew(main);
      return;
    }
    const removeOld = e.target.closest('[data-remove-photo]');
    if (removeOld) {
      const tile = removeOld.closest('.photo');
      tile.querySelector('input[name="remove[]"]').checked = true;
      const radio = tile.querySelector('input[name="main"]');
      tile.hidden = true;
      if (radio.checked) {
        radio.checked = false;
        firstMain()?.click();
      }
    }
  });
}

// ---------- tags: type, press Enter, get a pill with ✕ ----------
const tagBox = document.getElementById('tags');
if (tagBox) {
  const hidden = tagBox.querySelector('input[type="hidden"]');
  const input = tagBox.querySelector('.tags__input');
  let tags = hidden.value.split(',').map((t) => t.trim()).filter(Boolean);

  function render() {
    tagBox.querySelectorAll('.tag').forEach((el) => el.remove());
    tags.forEach((t, i) => {
      const pill = document.createElement('span');
      pill.className = 'tag';
      pill.textContent = t;
      const x = document.createElement('button');
      x.type = 'button';
      x.dataset.tag = i;
      x.setAttribute('aria-label', `Remove tag ${t}`);
      x.textContent = '✕';
      pill.appendChild(x);
      tagBox.insertBefore(pill, input);
    });
    hidden.value = tags.join(', ');
  }

  function addTyped() {
    const value = input.value.replace(/,/g, ' ').trim();
    if (value && !tags.some((t) => t.toLowerCase() === value.toLowerCase())) tags.push(value);
    input.value = '';
    render();
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTyped();
    } else if (e.key === 'Backspace' && !input.value && tags.length) {
      tags.pop();
      render();
    }
  });
  input.addEventListener('blur', addTyped);
  tagBox.addEventListener('click', (e) => {
    const x = e.target.closest('[data-tag]');
    if (x) {
      tags.splice(Number(x.dataset.tag), 1);
      render();
    } else {
      input.focus();
    }
  });
  render();
}

// ---------- sizes: the switch swaps the single price for a size table ----------
const sizes = document.getElementById('sizes');
if (sizes) {
  const toggle = document.getElementById('has-sizes');
  const panel = document.getElementById('sizes-panel');
  const showSizes = () => {
    panel.hidden = !toggle.checked;
    document.querySelectorAll('[data-single-price]').forEach((el) => (el.hidden = toggle.checked));
  };
  toggle.addEventListener('change', showSizes);
  showSizes();

  document.getElementById('add-size').addEventListener('click', () => {
    const row = sizes.querySelector('.size-row').cloneNode(true);
    row.querySelectorAll('input').forEach((input) => (input.value = ''));
    sizes.appendChild(row);
    row.querySelector('input').focus();
  });
  sizes.addEventListener('click', (e) => {
    if (!e.target.closest('[data-remove-size]')) return;
    const row = e.target.closest('.size-row');
    if (sizes.children.length > 1) row.remove();
    else row.querySelectorAll('input').forEach((input) => (input.value = ''));
  });
}
