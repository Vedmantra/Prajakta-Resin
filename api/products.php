<?php
// Public: every product and category, for the shop pages.
require __DIR__ . '/lib.php';

ensure_store();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache');
echo json_encode(
    ['categories' => read_json('categories'), 'products' => read_json('products')],
    JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
);
