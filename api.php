<?php
// Glam By Shirley: small file-based backend. No database needed.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
session_set_cookie_params(['httponly'=>true,'samesite'=>'Strict','secure'=>!empty($_SERVER['HTTPS'])]);
session_start();
const DATA = __DIR__.'/data';
const GUARD = "<?php exit; ?>\n";

function out($a, $code = 200) { http_response_code($code); echo json_encode($a); exit; }
function fail($m, $code = 400) { out(['ok'=>false,'error'=>$m], $code); }
function body() { $j = json_decode(file_get_contents('php://input'), true); return is_array($j) ? $j : []; }
function read_store($name) {
  $f = DATA."/$name.php";
  if (!is_file($f)) return [];
  return json_decode(substr(file_get_contents($f), strlen(GUARD)), true) ?: [];
}
function with_lock($fn) { $h = fopen(DATA.'/.lock', 'c'); if (!$h) fail('The data folder is not writable.', 500); flock($h, LOCK_EX); $r = $fn(); flock($h, LOCK_UN); fclose($h); return $r; }
function put($file, $text) { $t = $file.'.tmp'; if (file_put_contents($t, $text) === false || !rename($t, $file)) fail('Could not save. Check folder permissions.', 500); }
function write_store($name, $v) { put(DATA."/$name.php", GUARD.json_encode($v)); }
function config() { return require DATA.'/config.php'; }
function admin_only() {
  if (empty($_SESSION['admin'])) fail('Please log in again.', 401);
  if (($_SERVER['HTTP_X_ADMIN'] ?? '') !== '1') fail('Bad request.', 403);
}
function clean($v, $max) { $v = trim(is_scalar($v) ? (string)$v : ''); return function_exists('mb_substr') ? mb_substr($v, 0, $max) : substr($v, 0, $max); }

$action = $_GET['action'] ?? '';
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($action === 'ping') out(['ok'=>true,'php'=>true,'admin'=>!empty($_SESSION['admin'])]);

if ($action === 'taken') {
  $d = $_GET['date'] ?? ''; $t = [];
  foreach (read_store('bookings') as $b) if ($b['date'] === $d && $b['status'] === 'confirmed') $t[] = $b['time'];
  out(['ok'=>true,'taken'=>$t]);
}
if (!$post && $action !== 'bookings') fail('Unknown request.', 404);

if ($action === 'book') {
  $in = body();
  if (!empty($in['website'])) out(['ok'=>true]);
  $b = [];
  foreach (['name'=>80,'phone'=>30,'email'=>100,'service'=>100,'date'=>10,'time'=>10,'location'=>60,'people'=>3,'addons'=>300,'notes'=>600] as $k=>$n) $b[$k] = clean($in[$k] ?? '', $n);
  foreach (['name','phone','service','date','time'] as $k) if ($b[$k] === '') fail('Please fill in all required fields.');
  $tz = new DateTimeZone('Africa/Nairobi');
  $day = DateTime::createFromFormat('!Y-m-d', $b['date'], $tz);
  if (!$day || $day->format('Y-m-d') !== $b['date'] || $day < new DateTime('today', $tz)) fail('Please choose a valid future date.');
  with_lock(function () use ($b) {
    $all = read_store('bookings');
    $ip = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
    $recent = 0;
    foreach ($all as $x) {
      if (($x['ip'] ?? '') === $ip && strtotime($x['created']) > time() - 3600) $recent++;
      if ($x['status'] === 'confirmed' && $x['date'] === $b['date'] && $x['time'] === $b['time']) fail('That time is already booked. Please pick another.');
    }
    if ($recent >= 5) fail('Too many requests. Please contact us directly.', 429);
    array_unshift($all, ['id'=>bin2hex(random_bytes(6)),'created'=>date('c'),'status'=>'new','ip'=>$ip] + $b);
    write_store('bookings', $all);
  });
  $to = config()['notify_email'] ?? '';
  if ($to) @mail($to, 'New booking request', "{$b['name']} ({$b['phone']})\n{$b['service']} on {$b['date']} at {$b['time']}\n{$b['notes']}");
  out(['ok'=>true]);
}

if ($action === 'login') {
  $ip = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
  $ok = with_lock(function () use ($ip) {
    $tries = read_store('tries');
    $tries[$ip] = array_values(array_filter($tries[$ip] ?? [], fn($t) => $t > time() - 900));
    if (count($tries[$ip]) >= 8) fail('Too many attempts. Wait 15 minutes.', 429);
    $ok = password_verify((string)(body()['password'] ?? ''), config()['password']);
    if (!$ok) $tries[$ip][] = time(); else unset($tries[$ip]);
    write_store('tries', $tries);
    return $ok;
  });
  if (!$ok) fail('Wrong password.', 401);
  session_regenerate_id(true); $_SESSION['admin'] = true;
  out(['ok'=>true]);
}

admin_only();
if ($action === 'logout') { $_SESSION = []; session_destroy(); out(['ok'=>true]); }
if ($action === 'bookings') out(['ok'=>true,'bookings'=>array_map(function ($b) { unset($b['ip']); return $b; }, read_store('bookings'))]);
if ($action === 'booking_update') {
  $in = body(); $id = $in['id'] ?? ''; $status = $in['status'] ?? '';
  if (!in_array($status, ['new','confirmed','done','cancelled','delete'], true)) fail('Bad status.');
  with_lock(function () use ($id, $status) {
    $all = read_store('bookings');
    foreach ($all as $i=>$b) if ($b['id'] === $id) { if ($status === 'delete') unset($all[$i]); else $all[$i]['status'] = $status; }
    write_store('bookings', array_values($all));
  });
  out(['ok'=>true]);
}
if ($action === 'save') {
  $c = body()['content'] ?? null;
  if (!is_array($c) || !isset($c['brand'], $c['services'], $c['slides'])) fail('Content looks incomplete, not saved.');
  with_lock(function () use ($c) {
    $f = DATA.'/content.json';
    if (is_file($f)) @copy($f, DATA.'/content.backup.json');
    $json = json_encode($c, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    put($f, $json);
    put(DATA.'/content.js', 'window.GBS_CONTENT='.$json.";\n");
  });
  out(['ok'=>true]);
}
if ($action === 'upload') {
  $raw = base64_decode((string)(body()['data'] ?? ''), true);
  if (!$raw || strlen($raw) > 6*1024*1024) fail('Image too large or unreadable.');
  $info = @getimagesizefromstring($raw);
  $ext = ['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][$info['mime'] ?? ''] ?? null;
  if (!$ext) fail('Only JPG, PNG or WEBP images.');
  $name = 'img-'.date('Ymd-His').'-'.bin2hex(random_bytes(3)).'.'.$ext;
  if (file_put_contents(__DIR__.'/uploads/'.$name, $raw) === false) fail('The uploads folder is not writable.', 500);
  out(['ok'=>true,'path'=>'uploads/'.$name]);
}
if ($action === 'password') {
  $in = body(); $c = config();
  if (!password_verify((string)($in['current'] ?? ''), $c['password'])) fail('Current password is wrong.');
  if (strlen((string)($in['next'] ?? '')) < 8) fail('Use at least 8 characters.');
  $c['password'] = password_hash($in['next'], PASSWORD_BCRYPT);
  put(DATA.'/config.php', "<?php return ".var_export($c, true).";\n");
  if (function_exists('opcache_invalidate')) opcache_invalidate(DATA.'/config.php', true);
  out(['ok'=>true]);
}
fail('Unknown request.', 404);
