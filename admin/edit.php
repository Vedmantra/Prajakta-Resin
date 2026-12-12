<?php
// Add a product (no ?id) or edit one (?id=...).
require __DIR__ . '/../api/lib.php';
require __DIR__ . '/_layout.php';

ensure_store();
start_session();
require_login();

$products = read_json('products');
$categories = read_json('categories');
$id = (string) ($_GET['id'] ?? $_POST['id'] ?? '');
$index = null;
foreach ($products as $i => $p) {
    if ($p['id'] === $id) {
        $index = $i;
    }
}
if ($id !== '' && $index === null) {
    flash('That product no longer exists.');
    header('Location: index.php');
    exit;
}
$existing = $index !== null ? $products[$index] : null;

$form = $existing ?? [
    'name' => '', 'description' => '', 'category' => $categories[0]['id'] ?? '',
    'tags' => [], 'images' => [], 'colors' => [], 'personalise' => false,
    'giftBoxPrice' => null, 'mrp' => null, 'price' => null, 'sizes' => [],
];
$errors = [];

// Prices show back in the form as typed numbers; invalid ones come back empty.
function price_value($v): string
{
    return $v === null || $v < 0 ? '' : (string) $v;
}

// Whole rupees only; returns null when empty and -1 when not a number.
function parse_price($value): ?int
{
    $value = trim((string) $value);
    if ($value === '') {
        return null;
    }
    return preg_match('/^\d{1,7}$/', $value) ? (int) $value : -1;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Over post_max_size PHP drops the whole form, so explain that instead of a CSRF error.
    if (!$_POST && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
        $errors[] = 'The photos were too large to upload together. Try fewer photos at a time.';
    } else {
        check_csrf();
        $categoryIds = array_column($categories, 'id');

        $form['name'] = trim((string) ($_POST['name'] ?? ''));
        $form['description'] = trim((string) ($_POST['description'] ?? ''));
        $form['category'] = (string) ($_POST['category'] ?? '');
        $form['tags'] = array_values(array_filter(array_map('trim', explode(',', (string) ($_POST['tags'] ?? '')))));
        $picked = (array) ($_POST['colors'] ?? []);
        $form['colors'] = array_values(array_map(
            fn($c) => ['name' => $c['name'], 'hex' => $c['hex']],
            array_filter(COLOR_PALETTE, fn($c) => in_array($c['name'], $picked, true))
        ));
        $form['personalise'] = !empty($_POST['personalise']);
        $hasSizes = !empty($_POST['has_sizes']);

        $giftBox = parse_price($_POST['giftBoxPrice'] ?? '');
        $form['giftBoxPrice'] = $giftBox;
        if ($giftBox === null || $giftBox < 0) $errors[] = 'Add the gift box price in whole rupees (0 if it’s free).';

        $form['sizes'] = [];
        $form['price'] = null;
        $form['mrp'] = null;
        if ($hasSizes) {
            $sizeLabels = (array) ($_POST['size_label'] ?? []);
            $sizePrices = (array) ($_POST['size_price'] ?? []);
            $sizeMrps = (array) ($_POST['size_mrp'] ?? []);
            foreach ($sizeLabels as $n => $label) {
                $label = trim((string) $label);
                $sp = parse_price($sizePrices[$n] ?? '');
                $sm = parse_price($sizeMrps[$n] ?? '');
                if ($label === '' && $sp === null && $sm === null) {
                    continue;
                }
                if ($label === '' || $sp === null || $sp < 0 || $sm === null || $sm < 0) {
                    $errors[] = 'Every size needs a name, an MRP and a final price.';
                    break;
                }
                if ($sm < $sp) {
                    $errors[] = "The MRP for “{$label}” can’t be lower than its final price.";
                    break;
                }
                $form['sizes'][] = ['label' => $label, 'mrp' => $sm, 'price' => $sp];
            }
            if (!$form['sizes'] && !$errors) $errors[] = 'Add at least one size, or switch sizes off.';
        } else {
            $price = parse_price($_POST['price'] ?? '');
            $mrp = parse_price($_POST['mrp'] ?? '');
            if ($mrp === null || $mrp < 0) $errors[] = 'Add the MRP in whole rupees.';
            if ($price === null || $price < 0) $errors[] = 'Add the final price in whole rupees.';
            if ($mrp >= 0 && $price >= 0 && $mrp !== null && $price !== null && $mrp < $price) {
                $errors[] = 'The MRP can’t be lower than the final price.';
            }
            $form['price'] = $price;
            $form['mrp'] = $mrp;
        }

        if ($form['name'] === '') $errors[] = 'Add a product name.';
        if ($form['description'] === '') $errors[] = 'Add a description.';
        if (mb_strlen($form['description']) > DESCRIPTION_MAX) $errors[] = 'Keep the description to ' . DESCRIPTION_MAX . ' characters.';
        if (!in_array($form['category'], $categoryIds, true)) $errors[] = 'Choose a category.';

        $removed = array_intersect((array) ($_POST['remove'] ?? []), $form['images']);
        $kept = array_values(array_diff($form['images'], $removed));
        $uploads = $_FILES['new_images'] ?? null;
        $uploadCount = $uploads ? count(array_filter($uploads['error'], fn($e) => $e !== UPLOAD_ERR_NO_FILE)) : 0;
        if (!$kept && $uploadCount === 0) $errors[] = 'Add at least one photo.';

        $saved = [];
        if (!$errors && $uploadCount > 0) {
            prepare_image_memory();
            $base = slugify($form['name']);
            foreach ($uploads['error'] as $n => $err) {
                if ($err === UPLOAD_ERR_NO_FILE) {
                    $saved[$n] = null;
                    continue;
                }
                $label = 'Photo “' . $uploads['name'][$n] . '”';
                try {
                    if ($err !== UPLOAD_ERR_OK) {
                        throw new RuntimeException(upload_error_message($err));
                    }
                    $saved[$n] = save_image($uploads['tmp_name'][$n], $base);
                } catch (RuntimeException $e) {
                    $errors[] = "$label {$e->getMessage()}.";
                }
            }
            if ($errors) {
                array_map('delete_image', array_filter($saved));
                $saved = [];
            }
        }
        if ($errors && $uploadCount > 0) {
            $errors[] = 'Please pick the new photos again before saving.';
        }

        if (!$errors) {
            // The chosen main photo goes first; the rest keep their order.
            $main = (string) ($_POST['main'] ?? '');
            $images = array_merge($kept, array_values(array_filter($saved)));
            $mainName = null;
            if (str_starts_with($main, 'old:') && in_array(substr($main, 4), $kept, true)) {
                $mainName = substr($main, 4);
            } elseif (str_starts_with($main, 'new:') && !empty($saved[(int) substr($main, 4)])) {
                $mainName = $saved[(int) substr($main, 4)];
            }
            if ($mainName) {
                $images = array_values(array_unique(array_merge([$mainName], $images)));
            }
            $form['images'] = $images;

            if ($existing) {
                $products[$index] = array_merge($existing, $form);
                unset($products[$index]['short']); // older products had a separate one-liner
                array_map('delete_image', $removed);
            } else {
                $form['id'] = bin2hex(random_bytes(4));
                $form['slug'] = unique_slug(slugify($form['name']), array_column($products, 'slug'));
                $form['createdAt'] = date('c');
                array_unshift($products, $form);
            }
            write_json('products', $products);
            flash("Saved “{$form['name']}”.");
            header('Location: index.php');
            exit;
        }
    }
}

$pickedColors = array_column($form['colors'], 'name');
$posted = $_SERVER['REQUEST_METHOD'] === 'POST';

// After a failed save, fields show exactly what was typed.
function old(string $key, $fallback): string
{
    return $_SERVER['REQUEST_METHOD'] === 'POST' ? (string) ($_POST[$key] ?? '') : price_value($fallback);
}

$hasSizes = $posted ? !empty($_POST['has_sizes']) : !empty($form['sizes']);
if ($posted && !empty($_POST['size_label'])) {
    $sizeRows = array_map(fn($label, $mrp, $price) => ['label' => $label, 'mrp' => $mrp, 'price' => $price],
        (array) $_POST['size_label'], (array) ($_POST['size_mrp'] ?? []), (array) ($_POST['size_price'] ?? []));
} else {
    $sizeRows = array_map(fn($s) => ['label' => $s['label'], 'mrp' => price_value($s['mrp'] ?? null), 'price' => price_value($s['price'])], $form['sizes']);
}
$sizeRows = $sizeRows ?: [['label' => '', 'mrp' => '', 'price' => '']];
$colorGroups = ['main' => 'MAIN COLOURS', 'more' => 'MORE COLOURS'];

admin_page_start($existing ? 'Edit product' : 'Add product');
?>
<a href="index.php" class="btn btn-outline btn-sm admin-back">← All products</a>
<h1 class="display admin-title"><?= $existing ? 'Edit product' : 'Add a product' ?></h1>

<?php if ($errors): ?>
  <div class="admin-error">
    <?php foreach ($errors as $e): ?><p><?= h($e) ?></p><?php endforeach; ?>
  </div>
<?php endif; ?>

<form method="post" enctype="multipart/form-data" class="pform" autocomplete="off">
  <?= csrf_field() ?>
  <?php if ($existing): ?><input type="hidden" name="id" value="<?= h($existing['id']) ?>" /><?php endif; ?>

  <section class="admin-card admin-section">
    <h2 class="display admin-h2">Photos <span class="req">*</span></h2>
    <div class="photos" id="photos">
      <?php foreach ($form['images'] as $n => $img): ?>
        <div class="photo" data-existing>
          <img src="../store/uploads/<?= h(thumb_name($img)) ?>" alt="" class="cover-img" />
          <input type="checkbox" name="remove[]" value="<?= h($img) ?>" hidden />
          <button type="button" class="photo__x" data-remove-photo aria-label="Remove photo">✕</button>
          <label class="photo__main"><input type="radio" name="main" value="old:<?= h($img) ?>" <?= $n === 0 ? 'checked' : '' ?> /><span>Main</span></label>
        </div>
      <?php endforeach; ?>
      <label class="photo photo--add">
        <input type="file" id="new-images" name="new_images[]" accept="image/jpeg,image/png,image/webp" multiple class="sr" />
        <span class="photo--add__plus" aria-hidden="true">+</span>
        <span class="photo--add__text">Add photos</span>
      </label>
    </div>
  </section>

  <section class="admin-card admin-section">
    <h2 class="display admin-h2">Information</h2>
    <div class="pform__fields">
      <label class="field">
        <span>NAME <span class="req">*</span></span>
        <input type="text" name="name" value="<?= h($form['name']) ?>" required maxlength="120" autocomplete="off" placeholder="Custom Name Keychain" />
      </label>
      <label class="field">
        <span>DESCRIPTION <span class="req">*</span></span>
        <textarea name="description" rows="3" required maxlength="<?= DESCRIPTION_MAX ?>" autocomplete="off" placeholder="Your initial, sealed in a glossy pour with real gold flakes."><?= h($form['description']) ?></textarea>
        <small class="admin-hint">Keep it short: up to <?= DESCRIPTION_MAX ?> characters.</small>
      </label>
      <div class="grid2">
        <label class="field">
          <span>CATEGORY <span class="req">*</span></span>
          <select name="category" required autocomplete="off">
            <?php foreach ($categories as $c): ?>
              <option value="<?= h($c['id']) ?>" <?= $c['id'] === $form['category'] ? 'selected' : '' ?>><?= h($c['label']) ?></option>
            <?php endforeach; ?>
          </select>
        </label>
        <div class="field">
          <span>TAGS</span>
          <div class="tags" id="tags">
            <input type="hidden" name="tags" value="<?= h(implode(', ', $form['tags'])) ?>" />
            <input type="text" class="tags__input" autocomplete="off" placeholder="Type a tag, press Enter" aria-label="Add a tag" />
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="admin-card admin-section">
    <h2 class="display admin-h2">Price</h2>
    <div class="grid3">
      <label class="field" data-single-price>
        <span>MRP (₹) <span class="req">*</span></span>
        <input type="text" name="mrp" inputmode="numeric" value="<?= h(old('mrp', $form['mrp'] ?? null)) ?>" autocomplete="off" placeholder="499" />
      </label>
      <label class="field" data-single-price>
        <span>FINAL PRICE (₹) <span class="req">*</span></span>
        <input type="text" name="price" inputmode="numeric" value="<?= h(old('price', $form['price'])) ?>" autocomplete="off" placeholder="349" />
      </label>
      <label class="field">
        <span>GIFT BOX (₹) <span class="req">*</span></span>
        <input type="text" name="giftBoxPrice" inputmode="numeric" value="<?= h(old('giftBoxPrice', $form['giftBoxPrice'])) ?>" required autocomplete="off" placeholder="99" />
      </label>
    </div>

    <div class="option-box">
      <label class="switch">
        <input type="checkbox" name="has_sizes" value="1" id="has-sizes" <?= $hasSizes ? 'checked' : '' ?> />
        <span class="switch__track" aria-hidden="true"></span>
        <span class="mono option-box__title">SIZES</span>
      </label>
      <div id="sizes-panel" <?= $hasSizes ? '' : 'hidden' ?>>
        <div class="size-head mono"><span>SIZE</span><span>MRP ₹</span><span>FINAL ₹</span><span></span></div>
        <div id="sizes">
          <?php foreach ($sizeRows as $s): ?>
            <div class="size-row">
              <input type="text" name="size_label[]" value="<?= h($s['label']) ?>" autocomplete="off" placeholder="6 inch" aria-label="Size name" class="admin-input" />
              <input type="text" name="size_mrp[]" value="<?= h($s['mrp']) ?>" inputmode="numeric" autocomplete="off" placeholder="799" aria-label="Size MRP" class="admin-input" />
              <input type="text" name="size_price[]" value="<?= h($s['price']) ?>" inputmode="numeric" autocomplete="off" placeholder="649" aria-label="Size final price" class="admin-input" />
              <button type="button" class="size-row__remove" data-remove-size aria-label="Remove size">✕</button>
            </div>
          <?php endforeach; ?>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="add-size">+ Add size</button>
      </div>
    </div>
  </section>

  <section class="admin-card admin-section">
    <h2 class="display admin-h2">Customise</h2>
    <div class="option-box">
      <label class="switch">
        <input type="checkbox" name="personalise" value="1" <?= $form['personalise'] ? 'checked' : '' ?> />
        <span class="switch__track" aria-hidden="true"></span>
        <span class="mono option-box__title">NAME OR LETTER</span>
      </label>
      <p class="admin-hint" style="margin:8px 0 0">The customer types up to 10 characters, e.g. for a custom keychain.</p>
    </div>

    <div class="option-box">
      <p class="mono option-box__title" style="margin:0 0 14px">COLOURS</p>
      <?php foreach ($colorGroups as $group => $label): ?>
        <p class="mono colors__group"><?= $label ?></p>
        <div class="colors">
          <?php foreach (array_filter(COLOR_PALETTE, fn($c) => $c['group'] === $group) as $c): ?>
            <label class="color">
              <input type="checkbox" name="colors[]" value="<?= h($c['name']) ?>" <?= in_array($c['name'], $pickedColors, true) ? 'checked' : '' ?> class="sr" />
              <span class="color__dot" style="background:<?= h($c['hex']) ?>"></span>
              <span class="color__name"><?= h($c['name']) ?></span>
            </label>
          <?php endforeach; ?>
        </div>
      <?php endforeach; ?>
    </div>
  </section>

  <div class="save-bar">
    <div class="save-bar__inner">
      <a href="index.php" class="btn btn-outline">Cancel</a>
      <button type="submit" class="btn btn-dark">Save product</button>
    </div>
  </div>
</form>
<?php
admin_page_end();
