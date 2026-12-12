<?php
// First visit (no store/admin.json yet): create the admin password. Afterwards: log in.
// Forgot the password? Delete store/admin.json in Hostinger's File Manager and set a new one here.
require __DIR__ . '/../api/lib.php';
require __DIR__ . '/_layout.php';

ensure_store();
start_session();
if (is_logged_in()) {
    header('Location: index.php');
    exit;
}

$setup = !admin_exists();
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $password = (string) ($_POST['password'] ?? '');
    if ($setup) {
        if (strlen($password) < 8) {
            $error = 'Use at least 8 characters.';
        } elseif ($password !== ($_POST['confirm'] ?? '')) {
            $error = 'The two passwords don’t match.';
        } else {
            write_json('admin', ['passwordHash' => password_hash($password, PASSWORD_DEFAULT)]);
        }
    } elseif (!password_verify($password, read_json('admin')['passwordHash'] ?? '')) {
        sleep(1);
        $error = 'Wrong password.';
    }
    if ($error === '') {
        session_regenerate_id(true);
        $_SESSION['admin'] = true;
        header('Location: index.php');
        exit;
    }
}

admin_page_start($setup ? 'Set up' : 'Log in');
?>
<form method="post" class="admin-card login" autocomplete="off">
  <?= csrf_field() ?>
  <p class="eyebrow"><?= $setup ? '// FIRST TIME HERE' : '// STUDIO ADMIN' ?></p>
  <h1 class="display login__title"><?= $setup ? 'Pick a password.' : 'Welcome back.' ?></h1>
  <p class="admin-muted"><?= $setup
      ? 'You’ll use it every time you add or edit products. At least 8 characters.'
      : 'Log in to add and edit products.' ?></p>
  <?php if ($error): ?><p class="admin-error"><?= h($error) ?></p><?php endif; ?>
  <label class="field">
    <span>PASSWORD</span>
    <input type="password" name="password" required autofocus autocomplete="<?= $setup ? 'new-password' : 'current-password' ?>" />
  </label>
  <?php if ($setup): ?>
    <label class="field">
      <span>TYPE IT AGAIN</span>
      <input type="password" name="confirm" required autocomplete="new-password" />
    </label>
  <?php endif; ?>
  <button type="submit" class="btn btn-dark"><?= $setup ? 'Save password →' : 'Log in →' ?></button>
</form>
<?php
admin_page_end();
