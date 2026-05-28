<?php
/**
 * Folder-create endpoint (sibling to list.php / upload.php). Drop it at the ROOT
 * of your media folder.
 *
 * POST:
 *   path — relative parent folder under this script's directory (default root)
 *   name — new folder name (slugified to a single safe segment)
 *
 * The parent is realpath-bound-checked (so `path=..` fails); the name is
 * slugified (no slashes/dots) so it can't traverse out. Idempotent.
 *
 * Response (200): { name, path }. Errors: 4xx/5xx { error }.
 * Admin-only via require_admin() (see _supabase-auth.php).
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Supabase-Token');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require __DIR__ . '/_supabase-auth.php';
require_admin();

function fail($code, $status = 400) {
    http_response_code($status);
    echo json_encode(['error' => $code]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    fail('method_not_allowed', 405);
}

$baseDir = __DIR__;

// ---- Resolve + bound-check the parent folder (mirrors list.php) -------------
$rel = isset($_POST['path']) ? (string) $_POST['path'] : '';
$rel = str_replace('\\', '/', $rel);
$rel = trim($rel, '/');

$candidate = $baseDir . ($rel === '' ? '' : DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel));
$parent = realpath($candidate);

if ($parent === false || strpos($parent, $baseDir) !== 0 || !is_dir($parent) || !is_writable($parent)) {
    fail('bad_path', 400);
}

// ---- Sanitize the folder name to a single safe segment ----------------------
$raw = isset($_POST['name']) ? (string) $_POST['name'] : '';
$name = strtolower($raw);
$name = preg_replace('/[^a-z0-9_-]+/', '-', $name);
$name = trim($name, '-_');
if ($name === '' || $name === false) {
    fail('bad_name', 400);
}

$dest = $parent . DIRECTORY_SEPARATOR . $name;

// Idempotent: existing folder is fine; otherwise create it.
if (!is_dir($dest)) {
    if (file_exists($dest) || !@mkdir($dest, 0755)) {
        fail('create_failed', 500);
    }
}

$entryRelPath = ltrim(($rel === '' ? '' : $rel . '/') . $name, '/');

echo json_encode(['name' => $name, 'path' => $entryRelPath], JSON_UNESCAPED_SLASHES);
