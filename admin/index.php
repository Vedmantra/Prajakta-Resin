<?php
// Product list and categories.
require __DIR__ . '/../api/lib.php';
require __DIR__ . '/_layout.php';

ensure_store();
start_session();
require_login();

$products = read_json('products');
$categories = read_json('categories');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $action = $_POST['action'] ?? '';
    $id = (string) ($_POST['id'] ?? '');

    if ($action === 'delete_product') {
        foreach ($products as $i => $p) {
            if ($p['id'] === $id) {
                array_map('delete_image', $p['images']);
                array_splice($products, $i, 1);
                write_json('products', $products);
                flash("Deleted “{$p['name']}”.");
                break;
            }
        }
    } elseif ($action === 'add_category') {
        $label = trim((string) ($_POST['label'] ?? ''));
        if ($label !== '') {
            $catId = unique_slug(slugify($label), array_column($categories, 'id'));
            $categories[] = ['id' => $catId, 'label' => $label];
            write_json('categories', $categories);
            flash("Added category “{$label}”.");
        }
    } elseif ($action === 'rename_category') {
        $label = trim((string) ($_POST['label'] ?? ''));
        foreach ($categories as &$c) {
            if ($c['id'] === $id && $label !== '') {
                $c['label'] = $label;
            }
        }
        unset($c);
        write_json('categories', $categories);
        flash('Category renamed.');
    } elseif ($action === 'delete_category') {
        $used = count(array_filter($products, fn($p) => $p['category'] === $id));
        if ($used > 0) {
            flash("Can’t delete: $used product(s) are in this category. Move them first.");
        } else {
            $categories = array_values(array_filter($categories, fn($c) => $c['id'] !== $id));
            write_json('categories', $categories);
            flash('Category deleted.');
        }
    }
    header('Location: index.php');
    exit;
}

$labels = array_column($categories, 'label', 'id');

function rupees($n): string
{
    return '₹' . number_format((int) $n);
}

// "₹349", "From ₹349", with the MRP struck through before it when there is one, like the shop cards.
function price_label(array $p): string
{
    $row = !empty($p['sizes']) ? array_reduce($p['sizes'], fn($a, $s) => $a === null || $s['price'] < $a['price'] ? $s : $a) : $p;
    $from = !empty($p['sizes']) && count(array_unique(array_column($p['sizes'], 'price'))) > 1 ? 'From ' : '';
    $was = !empty($row['mrp']) && $row['mrp'] > $row['price'] ? '<s class="admin-was">' . rupees($row['mrp']) . '</s> ' : '';
    return $from . $was . rupees($row['price']);
}

admin_page_start('Products');
?>
<div class="admin-head">
  <h1 class="display admin-title">Products <span class="admin-count mono"><?= count($products) ?></span></h1>
  <a href="edit.php" class="btn btn-dark">+ Add product</a>
</div>

<?php if (!$products): ?>
  <div class="admin-card admin-empty">
    <p class="display" style="margin:0;font-size:28px">Nothing poured yet.</p>
    <p class="admin-muted" style="margin:0">Add your first product and it shows up on the website straight away.</p>
    <a href="edit.php" class="btn btn-pink">+ Add the first product</a>
  </div>
<?php else: ?>
  <ul class="plist">
    <?php foreach ($products as $p): ?>
      <li class="admin-card plist__item">
        <a href="edit.php?id=<?= h($p['id']) ?>" class="plist__photo">
          <img src="../store/uploads/<?= h(thumb_name($p['images'][0])) ?>" alt="" class="cover-img" />
        </a>
        <div class="plist__info">
          <span class="mono plist__tag"><?= h(mb_strtoupper($labels[$p['category']] ?? '—')) ?></span>
          <a href="edit.php?id=<?= h($p['id']) ?>" class="display plist__name"><?= h($p['name']) ?></a>
          <span class="display plist__price"><?= price_label($p) ?></span>
        </div>
        <div class="plist__actions">
          <a href="../product.html?slug=<?= h(rawurlencode($p['slug'])) ?>" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View</a>
          <a href="edit.php?id=<?= h($p['id']) ?>" class="btn btn-dark btn-sm">Edit</a>
          <form method="post" data-confirm="Delete “<?= h($p['name']) ?>” and its photos? This can’t be undone.">
            <?= csrf_field() ?>
            <input type="hidden" name="action" value="delete_product" />
            <input type="hidden" name="id" value="<?= h($p['id']) ?>" />
            <button type="submit" class="btn btn-danger btn-sm">Delete</button>
          </form>
        </div>
      </li>
    <?php endforeach; ?>
  </ul>
<?php endif; ?>

<section class="admin-card admin-section">
  <div class="admin-head" style="margin-bottom:12px;align-items:center">
    <h2 class="display admin-h2" style="margin:0">Categories</h2>
    <button type="button" class="btn btn-lime btn-sm" id="add-category">+ Add category</button>
  </div>
  <ul class="cats">
    <?php foreach ($categories as $c): ?>
      <li class="cats__row">
        <form method="post" class="cats__rename" autocomplete="off">
          <?= csrf_field() ?>
          <input type="hidden" name="action" value="rename_category" />
          <input type="hidden" name="id" value="<?= h($c['id']) ?>" />
          <input type="text" name="label" value="<?= h($c['label']) ?>" required aria-label="Category name" class="admin-input" autocomplete="off" readonly />
          <button type="submit" class="btn btn-outline btn-sm">Rename</button>
        </form>
        <form method="post" data-confirm="Delete the category “<?= h($c['label']) ?>”?">
          <?= csrf_field() ?>
          <input type="hidden" name="action" value="delete_category" />
          <input type="hidden" name="id" value="<?= h($c['id']) ?>" />
          <button type="submit" class="btn btn-danger btn-sm">Delete</button>
        </form>
      </li>
    <?php endforeach; ?>
  </ul>
  <form method="post" class="cats__add" id="add-category-form" autocomplete="off" hidden>
    <?= csrf_field() ?>
    <input type="hidden" name="action" value="add_category" />
    <input type="text" name="label" placeholder="New category, e.g. Name plates" required aria-label="New category name" class="admin-input" autocomplete="off" />
    <button type="submit" class="btn btn-dark btn-sm">Save</button>
    <button type="button" class="btn btn-outline btn-sm" id="cancel-category">Cancel</button>
  </form>
</section>
<?php
admin_page_end();
