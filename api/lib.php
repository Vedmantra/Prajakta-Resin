<?php
// Shared by the public API and the admin pages: the store/ data folder, auth and photo processing.
declare(strict_types=1);

// store/ holds everything the admin creates. It is never part of a deploy.
const STORE_DIR = __DIR__ . '/../store';
const UPLOADS_DIR = STORE_DIR . '/uploads';
const MAX_IMAGE_SIDE = 1600;
const THUMB_SIDE = 600;
const DESCRIPTION_MAX = 200;

// The colours the admin can tick for a product: main colours first, then the rest.
const COLOR_PALETTE = [
    ['name' => 'Red', 'hex' => '#E53935', 'group' => 'main'],
    ['name' => 'Pink', 'hex' => '#FF6FB5', 'group' => 'main'],
    ['name' => 'Orange', 'hex' => '#FB8C00', 'group' => 'main'],
    ['name' => 'Yellow', 'hex' => '#FDD835', 'group' => 'main'],
    ['name' => 'Green', 'hex' => '#43A047', 'group' => 'main'],
    ['name' => 'Blue', 'hex' => '#1E88E5', 'group' => 'main'],
    ['name' => 'Purple', 'hex' => '#8E24AA', 'group' => 'main'],
    ['name' => 'Brown', 'hex' => '#795548', 'group' => 'main'],
    ['name' => 'Black', 'hex' => '#111111', 'group' => 'main'],
    ['name' => 'White', 'hex' => '#FFFFFF', 'group' => 'main'],
    ['name' => 'Grey', 'hex' => '#9E9E9E', 'group' => 'main'],
    ['name' => 'Gold', 'hex' => '#D4AF37', 'group' => 'more'],
    ['name' => 'Silver', 'hex' => '#C0C0C0', 'group' => 'more'],
    ['name' => 'Maroon', 'hex' => '#800000', 'group' => 'more'],
    ['name' => 'Peach', 'hex' => '#FFCBA4', 'group' => 'more'],
    ['name' => 'Beige', 'hex' => '#E8D9B5', 'group' => 'more'],
    ['name' => 'Cream', 'hex' => '#FFF8DC', 'group' => 'more'],
    ['name' => 'Lavender', 'hex' => '#C8B6FF', 'group' => 'more'],
    ['name' => 'Mint', 'hex' => '#98E5C5', 'group' => 'more'],
    ['name' => 'Sky blue', 'hex' => '#87CEEB', 'group' => 'more'],
    ['name' => 'Navy blue', 'hex' => '#1F2A5A', 'group' => 'more'],
    ['name' => 'Teal', 'hex' => '#008080', 'group' => 'more'],
    ['name' => 'Transparent', 'hex' => 'linear-gradient(135deg, #FFFFFF 0%, #E8F1F8 45%, #FFFFFF 55%, #DDE9F3 100%)', 'group' => 'more'],
];

const DEFAULT_CATEGORIES = [
    ['id' => 'keychains', 'label' => 'Keychains'],
    ['id' => 'home-decor', 'label' => 'Home décor'],
    ['id' => 'jewellery', 'label' => 'Jewellery'],
    ['id' => 'wall-art', 'label' => 'Wall art'],
];

// Creates store/ on first run, so a fresh deploy works without uploading it.
function ensure_store(): void
{
    if (!is_dir(UPLOADS_DIR)) {
        mkdir(UPLOADS_DIR, 0755, true);
    }
    $htaccess = STORE_DIR . '/.htaccess';
    if (!is_file($htaccess)) {
        file_put_contents($htaccess, "Options -Indexes\n<FilesMatch \"\\.(json|tmp)$\">\n  Require all denied\n</FilesMatch>\n");
    }
    $uploadsHtaccess = UPLOADS_DIR . '/.htaccess';
    if (!is_file($uploadsHtaccess)) {
        file_put_contents($uploadsHtaccess, "Options -Indexes\nRequire all denied\n<FilesMatch \"\\.webp$\">\n  Require all granted\n</FilesMatch>\n");
    }
    if (!is_file(STORE_DIR . '/products.json')) {
        write_json('products', []);
    }
    if (!is_file(STORE_DIR . '/categories.json')) {
        write_json('categories', DEFAULT_CATEGORIES);
    }
}

function read_json(string $name, $default = [])
{
    $path = STORE_DIR . "/$name.json";
    if (!is_file($path)) {
        return $default;
    }
    $data = json_decode((string) file_get_contents($path), true);
    return $data ?? $default;
}

// Writes to a temp file and swaps it in, so a reader never sees a half-written file.
function write_json(string $name, $data): void
{
    $path = STORE_DIR . "/$name.json";
    $tmp = $path . '.' . bin2hex(random_bytes(4)) . '.tmp';
    file_put_contents($tmp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    rename($tmp, $path);
}

function slugify(string $text): string
{
    $text = strtolower(trim($text));
    $text = str_replace(['é', 'è', 'ê', '&'], ['e', 'e', 'e', 'and'], $text);
    $text = preg_replace('/[^a-z0-9]+/', '-', $text);
    return trim((string) $text, '-') ?: 'item';
}

function unique_slug(string $base, array $taken): string
{
    $slug = $base;
    $n = 2;
    while (in_array($slug, $taken, true)) {
        $slug = "$base-$n";
        $n++;
    }
    return $slug;
}

function h($value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

// ---------- auth ----------
function start_session(): void
{
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Strict',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    ]);
    session_name('prw_admin');
    session_start();
}

function admin_exists(): bool
{
    return is_file(STORE_DIR . '/admin.json');
}

function is_logged_in(): bool
{
    return !empty($_SESSION['admin']);
}

function require_login(): void
{
    if (!is_logged_in()) {
        header('Location: login.php');
        exit;
    }
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(16));
    }
    return $_SESSION['csrf'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf" value="' . h(csrf_token()) . '" />';
}

function check_csrf(): void
{
    if (!hash_equals(csrf_token(), (string) ($_POST['csrf'] ?? ''))) {
        http_response_code(400);
        exit('Your session expired. Go back, reload the page and try again.');
    }
}

function flash(?string $message = null): ?string
{
    if ($message !== null) {
        $_SESSION['flash'] = $message;
        return null;
    }
    $msg = $_SESSION['flash'] ?? null;
    unset($_SESSION['flash']);
    return $msg;
}

// ---------- photos ----------
// Phone photos are 12MP+; decoding one needs far more than PHP's default 128M.
function prepare_image_memory(): void
{
    ini_set('memory_limit', '512M');
}

function upload_error_message(int $code): string
{
    switch ($code) {
        case UPLOAD_ERR_INI_SIZE:
        case UPLOAD_ERR_FORM_SIZE:
            return 'is too large';
        case UPLOAD_ERR_PARTIAL:
            return 'only partly uploaded, try again';
        default:
            return 'could not be uploaded';
    }
}

/**
 * Validates an uploaded photo, re-encodes it as WebP (full size + "-sm" thumbnail)
 * and returns the stored file name. Re-encoding also drops anything hidden in the file.
 */
function save_image(string $tmpPath, string $baseName): string
{
    if (!function_exists('imagecreatefromjpeg')) {
        throw new RuntimeException('could not be processed: turn on PHP’s GD extension (extension=gd in php.ini) and restart the server');
    }
    $info = @getimagesize($tmpPath);
    $types = [IMAGETYPE_JPEG => 'imagecreatefromjpeg', IMAGETYPE_PNG => 'imagecreatefrompng', IMAGETYPE_WEBP => 'imagecreatefromwebp'];
    if (!$info || !isset($types[$info[2]])) {
        throw new RuntimeException('is not a JPG, PNG or WebP photo');
    }
    $src = @$types[$info[2]]($tmpPath);
    if (!$src) {
        throw new RuntimeException('could not be read');
    }
    if ($info[2] === IMAGETYPE_JPEG) {
        $src = apply_exif_rotation($src, $tmpPath);
    }

    $name = $baseName . '-' . bin2hex(random_bytes(3)) . '.webp';
    write_webp($src, MAX_IMAGE_SIDE, UPLOADS_DIR . '/' . $name, 85);
    write_webp($src, THUMB_SIDE, UPLOADS_DIR . '/' . thumb_name($name), 80);
    return $name;
}

function thumb_name(string $name): string
{
    return preg_replace('/\.webp$/', '-sm.webp', $name);
}

function delete_image(string $name): void
{
    foreach ([$name, thumb_name($name)] as $file) {
        $path = UPLOADS_DIR . '/' . basename($file);
        if (is_file($path)) {
            unlink($path);
        }
    }
}

// Phones save portrait shots sideways with an EXIF "rotate me" flag.
function apply_exif_rotation($img, string $path)
{
    if (!function_exists('exif_read_data')) {
        return $img;
    }
    $exif = @exif_read_data($path);
    $angle = [3 => 180, 6 => -90, 8 => 90][$exif['Orientation'] ?? 1] ?? 0;
    if ($angle === 0) {
        return $img;
    }
    return imagerotate($img, $angle, 0);
}

function write_webp($src, int $maxSide, string $dest, int $quality): void
{
    $w = imagesx($src);
    $h = imagesy($src);
    $scale = min(1, $maxSide / max($w, $h));
    $nw = max(1, (int) round($w * $scale));
    $nh = max(1, (int) round($h * $scale));
    $out = imagecreatetruecolor($nw, $nh);
    imagealphablending($out, false);
    imagesavealpha($out, true);
    imagecopyresampled($out, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);
    imagewebp($out, $dest, $quality);
}
