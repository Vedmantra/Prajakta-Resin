<?php
// Page shell for the admin pages. Uses the site's own stylesheet so the admin looks like the shop.

function admin_page_start(string $title): void
{
    $flash = flash();
    ?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <meta name="theme-color" content="#FFE3F1" />
    <link rel="icon" type="image/svg+xml" href="../favicon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&family=DM+Sans:wght@400;500;600;700;800;900&family=IBM+Plex+Mono:wght@500;700&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="../css/global.css?v=20261027b" />
    <link rel="stylesheet" href="admin.css?v=20261027c" />
    <title><?= h($title) ?> · Admin · Prajkta Resin World</title>
  </head>
  <body>
    <header class="admin-top">
      <div class="admin-top__bar">
        <a href="index.php" class="logo">
          <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M20 3 C27 13 33 19 33 26 A13 13 0 0 1 7 26 C7 19 13 13 20 3 Z" fill="#FF6FB5" />
            <circle cx="15.5" cy="24" r="3.4" fill="#FFFFFF" opacity="0.7" />
          </svg>
          <span>Prajkta Resin World</span>
          <span class="admin-badge mono">ADMIN</span>
        </a>
        <?php if (is_logged_in()): ?>
          <nav class="admin-top__nav">
            <a href="../products.html" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View site ↗</a>
            <a href="logout.php" class="btn btn-dark btn-sm">Log out</a>
          </nav>
        <?php endif; ?>
      </div>
      <svg class="admin-top__drip" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0 H1440 V10 C1300 12 1290 14 1290 22 A10 10 0 0 1 1270 22 C1270 14 1200 12 1000 14 C840 16 830 18 830 30 A12 12 0 0 1 806 30 C806 18 760 14 560 12 C420 11 410 14 410 20 A8 8 0 0 1 394 20 C394 14 300 11 160 12 C80 13 70 16 70 26 A11 11 0 0 1 48 26 C48 16 30 12 0 12 Z" fill="#FFE3F1" />
      </svg>
    </header>
    <main class="wrap admin-main">
      <?php if ($flash): ?><p class="admin-flash"><?= h($flash) ?></p><?php endif; ?>
<?php
}

function admin_page_end(): void
{
    ?>
    </main>
    <script src="admin.js?v=20261027c"></script>
  </body>
</html>
<?php
}
