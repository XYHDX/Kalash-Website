<?php
// Kalash dashboard API. Plain PHP 8.1+, no database: everything is kept in files under
// data/, each starting with a guard line so it can never be read from a browser.
declare(strict_types=1);
ini_set('display_errors', '0');
const GUARD = "<?php http_response_code(404); exit; ?>\n";
const NAMES = ['events', 'products', 'lines', 'brands', 'projects', 'pages', 'posts', 'desks', 'faqs', 'texts', 'settings'];
/** The files that publishing may write and take away: pages and the three lists beside them, nothing else on the hosting. */
const PAGE = '~^(?:(?!api/|admin/|img/|fonts/)(?:[a-z0-9-]+/)*(?:index|404)\.html|robots\.txt|llms\.txt|sitemap\.xml)$~D';
$ROOT = dirname(__DIR__);
$DATA = getenv('KALASH_DATA_DIR') ?: __DIR__ . '/data';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function out(mixed $d, int $code = 200): never { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail(int $code, string $why): never { out(['error' => $why], $code); }
function load(string $f, mixed $or = null): mixed {
  global $DATA; $p = "$DATA/$f.php"; if (!is_file($p)) return $or;
  $raw = file_get_contents($p); return json_decode(substr($raw, strlen(GUARD)), true) ?? $or;
}
function put(string $path, string $bytes): void {
  if (!is_dir(dirname($path)) && !mkdir(dirname($path), 0755, true) && !is_dir(dirname($path))) fail(500, 'folder');
  $tmp = $path . '.' . bin2hex(random_bytes(4)) . '.tmp';
  if (file_put_contents($tmp, $bytes) !== strlen($bytes) || !rename($tmp, $path)) { @unlink($tmp); fail(500, 'write'); }
}
function save(string $f, mixed $d): void { global $DATA; put("$DATA/$f.php", GUARD . json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)); }
function body(int $max = 2_000_000): array {
  $raw = file_get_contents('php://input', false, null, 0, $max + 1); if (strlen($raw) > $max) fail(413, 'too large');
  $d = json_decode($raw, true, 64); if (!is_array($d)) fail(400, 'bad json'); return $d;
}
function base32(string $s): string { $a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $b = ''; foreach (str_split($s) as $c) $b .= str_pad(decbin(ord($c)), 8, '0', STR_PAD_LEFT); $o = ''; foreach (str_split($b, 5) as $x) $o .= $a[bindec(str_pad($x, 5, '0'))]; return $o; }
function unbase32(string $s): string { $b = ''; foreach (str_split($s) as $c) $b .= str_pad(decbin(strpos('ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', $c)), 5, '0', STR_PAD_LEFT); $o = ''; foreach (str_split($b, 8) as $x) if (strlen($x) === 8) $o .= chr(bindec($x)); return $o; }
/** Returns the time step a code belongs to, or 0. */
function totp(string $secret, string $code): int {
  if (!preg_match('/^\d{6}$/', $code)) return 0; $now = intdiv(time(), 30);
  for ($t = $now - 1; $t <= $now + 1; $t++) { $h = hash_hmac('sha1', pack('J', $t), unbase32($secret), true); $o = ord($h[19]) & 15; $n = (unpack('N', substr($h, $o, 4))[1] & 0x7fffffff) % 1000000; if (hash_equals(str_pad((string)$n, 6, '0', STR_PAD_LEFT), $code)) return $t; }
  return 0;
}
function goodPassword(mixed $p): bool { return is_string($p) && preg_match('/^.{12,}$/su', $p) === 1 && strlen($p) <= 200; }
function goodUser(mixed $u): bool { return is_string($u) && preg_match('/^[a-z0-9._-]{3,40}$/', $u) === 1; }

$r = $_GET['r'] ?? ''; $post = $_SERVER['REQUEST_METHOD'] === 'POST';
// Writes must come from the dashboard itself: same site, and a header a foreign form cannot send.
if ($post) {
  if (($_SERVER['HTTP_X_KALASH'] ?? '') !== '1') fail(403, 'origin');
  $o = $_SERVER['HTTP_ORIGIN'] ?? ''; if ($o !== '' && parse_url($o, PHP_URL_HOST) . (parse_url($o, PHP_URL_PORT) ? ':' . parse_url($o, PHP_URL_PORT) : '') !== ($_SERVER['HTTP_HOST'] ?? '')) fail(403, 'origin');
}
if (!is_dir($DATA) && !@mkdir($DATA, 0700, true)) fail(500, 'data folder is not writable');
if (!is_file("$DATA/.htaccess")) put("$DATA/.htaccess", "Require all denied\n");

// one writer at a time
$lock = fopen("$DATA/lock.php", 'c'); if ($post) flock($lock, LOCK_EX);

if (!is_dir("$DATA/sessions")) mkdir("$DATA/sessions", 0700, true);
$https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_save_path("$DATA/sessions"); session_name('kalash');
ini_set('session.use_strict_mode', '1'); ini_set('session.gc_maxlifetime', '28800');
session_set_cookie_params(['path' => '/api/', 'httponly' => true, 'secure' => $https, 'samesite' => 'Strict']);
session_start();

$users = load('users', []);
$me = null;
if (isset($_SESSION['u'], $users[$_SESSION['u']]) && $_SESSION['v'] === $users[$_SESSION['u']]['v'] && time() - $_SESSION['t'] < 28800) { $me = $_SESSION['u']; $_SESSION['t'] = time(); }
function enter(string $u, int $v): void { session_regenerate_id(true); $_SESSION = ['u' => $u, 'v' => $v, 't' => time()]; }

if ($r === 'me') out(['user' => $me, 'role' => $me ? $users[$me]['role'] : null, 'totp' => $me ? !empty($users[$me]['totp']) : false, 'setup' => !$users]);

if ($r === 'setup' && $post) {
  // The first account needs a code that only someone with FTP access can place: api/setup-code.txt
  $f = __DIR__ . '/setup-code.txt'; $code = is_file($f) ? trim((string)file_get_contents($f)) : '';
  $d = body(); if ($users) fail(403, 'already set up');
  if (strlen($code) < 12) fail(403, 'setup code file missing or shorter than 12 characters');
  if (!is_string($d['code'] ?? null) || !hash_equals($code, $d['code'])) { sleep(1); fail(403, 'wrong setup code'); }
  if (!goodUser($d['user'] ?? null) || !goodPassword($d['password'] ?? null)) fail(400, 'account');
  $users[$d['user']] = ['hash' => password_hash($d['password'], PASSWORD_DEFAULT), 'role' => 'owner', 'v' => 1];
  save('users', $users); @unlink($f); enter($d['user'], 1); out(['ok' => true]);
}
if ($r === 'login' && $post) {
  $d = body(); $u = is_string($d['user'] ?? null) ? strtolower($d['user']) : ''; $tries = load('tries', []); $now = time();
  $tries = array_filter($tries, fn($x) => $x[1] > $now - 900);
  $keys = ['u' . hash('sha256', $u), 'i' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '')];
  if (($tries[$keys[0]][0] ?? 0) >= 6 || ($tries[$keys[1]][0] ?? 0) >= 20) fail(429, 'wait');
  $x = $users[$u] ?? null;
  $ok = password_verify(is_string($d['password'] ?? null) ? $d['password'] : '', $x['hash'] ?? '$2y$10$GNms9OHgiQ3UI40p5/u/jOKOe2UWdSWGgXp7B4sDYnGmY99idDUei') && $x;
  $step = 0; if ($ok && !empty($x['totp'])) {
    if (($d['code'] ?? '') === '') fail(401, 'code');
    $step = totp($x['totp'], (string)$d['code']); $ok = $step > ($x['step'] ?? 0);
  }
  if (!$ok) { foreach ($keys as $k) $tries[$k] = [($tries[$k][0] ?? 0) + 1, $now]; save('tries', $tries); fail(401, 'login'); }
  unset($tries[$keys[0]]); save('tries', $tries); if ($step) { $users[$u]['step'] = $step; save('users', $users); }
  enter($u, $x['v']); out(['ok' => true]);
}
if (!$me) fail(401, 'signed out');
$owner = $users[$me]['role'] === 'owner';

$seed = function () { static $s; return $s ??= json_decode(substr((string)@file_get_contents(__DIR__ . '/seed.php'), strlen(GUARD)), true) ?: ['content' => [], 'site' => ['url' => '', 'index' => false]]; };
// Sections, texts and fields that a newer version of the site brought along are added to what was saved earlier; what somebody emptied stays empty. The same as fill() in src/schema.js.
$fill = function (string $n, array $data) use ($seed): array {
  $own = $seed()['content'][$n] ?? []; if ($n === 'settings') return $data + $own;
  // lines that were saved before they could be moved or hidden take the order of the newer version
  if ($n === 'lines' && !array_filter($data, fn($x) => isset($x['published']))) { $at = array_flip(array_column($own, 'id')); usort($data, fn($a, $b) => ($at[$a['id']] ?? 99) <=> ($at[$b['id']] ?? 99)); }
  $known = array_column($own, null, 'id'); foreach ($data as &$row) $row += $known[$row['id'] ?? ''] ?? []; unset($row);
  return $n === 'texts' ? [...$data, ...array_values(array_diff_key($known, array_column($data, null, 'id')))] : $data;
};
$get = function (string $n) use ($seed, $fill): array { $d = load("content/$n"); return $d ? ['data' => $fill($n, $d['data'])] + $d : ['rev' => 0, 'data' => $seed()['content'][$n] ?? null]; };

switch ($r) {
  case 'logout': if (!$post) fail(405, 'method'); $_SESSION = []; session_destroy(); out(['ok' => true]);

  case 'content':
    // waiting: something was saved that the public pages do not show yet, or they are no longer what was published: an upload puts every page back as it was built, hidden ones included
    $o = []; $p = load('published', []); $waiting = false;
    foreach (NAMES as $n) { $o[$n] = $get($n); if ((int)$o[$n]['rev'] !== (int)($p['revs'][$n] ?? 0)) $waiting = true; }
    if ($p) {
      foreach ($p['files'] as $f => $sum) if (@md5_file("$ROOT/$f") !== $sum) $waiting = true;
      foreach ($seed()['files'] ?? [] as $f) if (!isset($p['files'][$f]) && is_file("$ROOT/$f")) $waiting = true;
    }
    out(['content' => $o, 'site' => load('site') ?? $seed()['site'], 'published' => $p['at'] ?? null, 'waiting' => $waiting]);

  case 'save':
    if (!$post) fail(405, 'method'); $d = body(); $n = $d['name'] ?? '';
    if (!in_array($n, NAMES, true) || !is_array($d['data'] ?? null)) fail(400, 'collection');
    if ($n === 'settings' && !$owner) fail(403, 'owner only');
    if ($n !== 'settings') foreach ($d['data'] as $row) if (!is_array($row) || !preg_match($n === 'texts' ? '/^[a-z0-9.]+$/' : '/^[a-z0-9]+(-[a-z0-9]+)*$/', (string)($row['id'] ?? ''))) fail(400, 'id');
    $old = $get($n); if ($old['rev'] !== ($d['rev'] ?? null)) fail(409, 'changed by someone else');
    save("history/$n-" . gmdate('Ymd-His') . '-' . $old['rev'], $old + ['by' => $me]);
    $h = glob("$DATA/history/$n-*.php") ?: []; sort($h); foreach (array_slice($h, 0, -30) as $f) @unlink($f);
    save("content/$n", ['rev' => $old['rev'] + 1, 'data' => $d['data']]); out(['rev' => $old['rev'] + 1]);

  case 'media':
    if (!$post) { $l = []; foreach (glob("$ROOT/img/*/*-480.webp") ?: [] as $f) $l[] = [substr($f, strlen("$ROOT/img/"), -9), filemtime($f)]; usort($l, fn($a, $b) => $b[1] <=> $a[1]); out(array_column($l, 0)); }
    $raw = file_get_contents('php://input', false, null, 0, 12_000_001); if (strlen($raw) > 12_000_000) fail(413, 'too large');
    $i = @getimagesizefromstring($raw); if (!$i || !in_array($i[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true) || $i[0] * $i[1] > 9_000_000) fail(400, 'picture');  // the dashboard shrinks every photo to 2000 pixels first; opening a very large one would fill the memory of a small server
    if (!function_exists('imagewebp')) fail(500, 'this hosting has no WebP support in PHP');
    $im = @imagecreatefromstring($raw); if (!$im) fail(400, 'picture');
    $name = trim(substr(preg_replace('/[^a-z0-9]+/', '-', strtolower((string)($_GET['name'] ?? ''))), 0, 40), '-') ?: 'photo'; $name = 'uploads/' . $name . '-' . bin2hex(random_bytes(4));
    // Photos lie on white; a logo keeps its transparent ground. AVIF is half as heavy, but not every hosting can write it: a name ending in -av has AVIF files (src/render.js).
    $logo = ($_GET['logo'] ?? '') === '1'; $pack = function (callable $write, GdImage $c, int $q, int $speed = -1): string { ob_start(); $ok = @$write($c, null, $q, ...($speed < 0 ? [] : [$speed])); $b = (string)ob_get_clean(); return $ok ? $b : ''; };
    if (function_exists('imageavif') && strlen($pack('imageavif', imagecreatetruecolor(16, 16), 50, 9)) > 100) $name .= '-av'; $av = str_ends_with($name, '-av');
    foreach ([240, 480, 1000, 2000] as $w) { if ($w === 240 && !$av) continue;
      $k = min(1, $w / $i[0], $w * 1.5 / $i[1]); $W = max(1, (int)round($i[0] * $k)); $H = max(1, (int)round($i[1] * $k));
      $c = imagecreatetruecolor($W, $H); if ($logo) { imagealphablending($c, false); imagesavealpha($c, true); }
      imagefill($c, 0, 0, $logo ? imagecolorallocatealpha($c, 255, 255, 255, 127) : imagecolorallocate($c, 255, 255, 255)); imagecopyresampled($c, $im, 0, 0, 0, 0, $W, $H, $i[0], $i[1]);
      if ($w > 240) put("$ROOT/img/$name-$w.webp", $pack('imagewebp', $c, $logo ? 90 : 78)); if ($av) put("$ROOT/img/$name-$w.avif", $pack('imageavif', $c, $logo ? 62 : ($w > 1000 ? 45 : 50), 7));
    }
    out(['name' => $name]);

  case 'publish':
    if (!$post) fail(405, 'method'); $d = body(30_000_000); $files = $d['files'] ?? null; $site = $d['site'] ?? [];
    if (!is_array($files) || !isset($files['index.html'], $files['en/index.html'])) fail(400, 'files');
    $url = (string)($site['url'] ?? ''); if ($url !== '' && !preg_match('~^https?://[a-z0-9.:-]+$~i', $url)) fail(400, 'address');
    foreach ($files as $p => $x) if (!is_string($x) || !preg_match(PAGE, (string)$p)) fail(400, 'path ' . $p);
    // The pages are drawn in the dashboard. A tab that stood open since before an upload draws them with the old program, and one that does not know what was saved or published since would undo it. Both are told to look again.
    $own = $seed(); if (($d['build'] ?? null) !== ($own['build'] ?? null)) fail(409, 'new version');
    $old = load('published', []); $revs = []; foreach (NAMES as $n) $revs[$n] = $get($n)['rev'];
    if (($d['at'] ?? null) !== ($old['at'] ?? null)) fail(409, 'changed by someone else');
    foreach ($revs as $n => $rev) if (($d['revs'][$n] ?? null) !== $rev) fail(409, 'changed by someone else');
    foreach ($files as $p => $x) if (@file_get_contents("$ROOT/$p") !== $x) put("$ROOT/$p", $x);  // a page that has not changed keeps its date, so nobody has to fetch it again
    // What is hidden, deleted or renamed goes away: from among the pages of the last publishing, and from those that came with the upload, which all lie open until somebody publishes. Then the folders that are left empty.
    $was = $old['files'] ?? []; $was = array_merge(array_is_list($was) ? $was : array_keys($was), $own['files'] ?? []);
    $gone = array_filter(array_unique($was), fn($p) => is_string($p) && preg_match(PAGE, $p) === 1 && !isset($files[$p]));
    foreach ($gone as $p) if (is_file("$ROOT/$p") && !@unlink("$ROOT/$p")) fail(500, 'write');
    foreach ($gone as $p) for ($f = dirname($p); $f !== '.' && @rmdir("$ROOT/$f"); $f = dirname($f));
    save('site', ['url' => $url, 'index' => ($site['index'] ?? false) === true]);
    $at = (new DateTime('now', new DateTimeZone('UTC')))->format('Y-m-d\TH:i:s.v\Z'); save('published', ['at' => $at, 'by' => $me, 'files' => array_map('md5', $files), 'revs' => $revs]); out(['ok' => true, 'at' => $at]);

  case 'password':
    if (!$post) fail(405, 'method'); $d = body();
    if (!password_verify((string)($d['old'] ?? ''), $users[$me]['hash'])) { sleep(1); fail(403, 'password'); }
    if (!goodPassword($d['password'] ?? null)) fail(400, 'account');
    $users[$me]['hash'] = password_hash($d['password'], PASSWORD_DEFAULT); $users[$me]['v']++; save('users', $users); enter($me, $users[$me]['v']); out(['ok' => true]);

  case 'totp':
    if (!$post) fail(405, 'method'); $d = body();
    if (!password_verify((string)($d['old'] ?? ''), $users[$me]['hash'])) { sleep(1); fail(403, 'password'); }
    if (!empty($d['off'])) { unset($users[$me]['totp'], $users[$me]['step']); save('users', $users); out(['ok' => true]); }
    if (empty($d['code'])) { $_SESSION['totp'] = base32(random_bytes(20)); out(['secret' => $_SESSION['totp']]); }
    $step = isset($_SESSION['totp']) ? totp($_SESSION['totp'], (string)$d['code']) : 0; if (!$step) fail(400, 'code');
    $users[$me]['totp'] = $_SESSION['totp']; $users[$me]['step'] = $step; unset($_SESSION['totp']); save('users', $users); out(['ok' => true]);

  case 'users':
    if (!$owner) fail(403, 'owner only');
    if ($post) {
      $d = body(); $u = $d['user'] ?? null; if (!goodUser($u)) fail(400, 'account');
      if (!empty($d['remove'])) { if ($u === $me) fail(400, 'account'); unset($users[$u]); }
      else { if (!goodPassword($d['password'] ?? null) || isset($users[$u])) fail(400, 'account'); $users[$u] = ['hash' => password_hash($d['password'], PASSWORD_DEFAULT), 'role' => ($d['role'] ?? '') === 'owner' ? 'owner' : 'editor', 'v' => random_int(1, PHP_INT_MAX >> 1)]; }
      save('users', $users);
    }
    out(array_map(fn($k) => ['user' => $k, 'role' => $users[$k]['role'], 'totp' => !empty($users[$k]['totp'])], array_keys($users)));
}
fail(404, 'unknown');
