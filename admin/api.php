<?php
session_start();
require __DIR__ . '/config.php';
header('Content-Type: application/json; charset=utf-8');
$_SESSION['csrf'] ??= bin2hex(random_bytes(16));
$in = json_decode(file_get_contents('php://input'), true) ?: [];
$allowedActions = ['me', 'login', 'logout', 'list', 'save', 'delete', 'upload'];
$action = $_GET['a'] ?? '';
$a = is_string($action) && in_array($action, $allowedActions, true) ? $action : '';

function out($d, $c = 200) { http_response_code($c); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function load() { $d = json_decode(@file_get_contents(DATA), true); return ($d ?: []) + ['tickets' => [], 'visas' => []]; }
function store($d) { file_put_contents(DATA, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX); }
function clean($v, $n = 200) { return mb_substr(trim(strip_tags((string)$v)), 0, $n); }

const FIELDS = [
  'tickets' => ['from', 'to', 'airline', 'price', 'note'],
  'visas'   => ['flag', 'country', 'price', 'desc'],
];

if ($a === 'me') out(['auth' => !empty($_SESSION['ok']), 'csrf' => $_SESSION['csrf']]);

if ($a === 'login') {
  if (hash_equals(ADMIN_PASSWORD, (string)($in['password'] ?? ''))) {
    session_regenerate_id(true); $_SESSION['ok'] = true;
    $_SESSION['csrf'] = bin2hex(random_bytes(16));
    out(['auth' => true, 'csrf' => $_SESSION['csrf']]);
  }
  sleep(1); out(['error' => 'Mot de passe incorrect.'], 401);
}

if (empty($_SESSION['ok'])) out(['error' => 'Connexion requise.'], 401);
if ($a === 'logout') { session_destroy(); out(['ok' => true]); }
if (!hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF'] ?? '')) out(['error' => 'Session expirée, rechargez la page.'], 403);

if ($a === 'list') out(load());

$type = $in['type'] ?? $_GET['type'] ?? '';
if ($a !== 'upload' && !isset(FIELDS[$type])) out(['error' => 'Type invalide.'], 400);

if ($a === 'save') {
  $d = load(); $item = ['id' => clean($in['id'] ?? '', 40)];
  foreach (FIELDS[$type] as $f) $item[$f] = clean($in[$f] ?? '', $f === 'desc' || $f === 'note' ? 300 : 80);
  if ($type === 'visas') {
    $img = (string)($in['image'] ?? '');
    $item['image'] = preg_match('#^img/(uploads/)?[\w.-]+\.(jpe?g|png|webp)$#i', $img) ? $img : '';
    if (!$item['country']) out(['error' => 'Le pays est obligatoire.'], 422);
  } elseif (!$item['from'] || !$item['to']) out(['error' => 'Départ et destination obligatoires.'], 422);
  if ($item['id']) {
    foreach ($d[$type] as $i => $o) if ($o['id'] === $item['id']) $d[$type][$i] = $item;
  } else { $item['id'] = uniqid($type[0]); array_unshift($d[$type], $item); }
  store($d); out($d);
}

if ($a === 'delete') {
  $d = load(); $id = $in['id'] ?? '';
  foreach ($d[$type] as $o) if ($o['id'] === $id && !empty($o['image']) && str_starts_with($o['image'], 'img/uploads/')) @unlink(__DIR__ . '/../' . $o['image']);
  $d[$type] = array_values(array_filter($d[$type], fn($o) => $o['id'] !== $id));
  store($d); out($d);
}

if ($a === 'upload') {
  $f = $_FILES['f'] ?? null;
  if (!$f || $f['error'] || $f['size'] > 5 * 1024 * 1024) out(['error' => 'Fichier invalide (5 Mo max).'], 422);
  $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name'])] ?? null;
  if (!$ext) out(['error' => 'Formats acceptés : JPG, PNG, WEBP.'], 422);
  @mkdir(UPLOAD_DIR, 0755, true);
  $name = bin2hex(random_bytes(8)) . '.' . $ext;
  move_uploaded_file($f['tmp_name'], UPLOAD_DIR . $name);
  out(['path' => 'img/uploads/' . $name]);
}
out(['error' => 'Action inconnue.'], 404);
