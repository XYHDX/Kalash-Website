<?php // Local use only: php -S 127.0.0.1:8080 -t dist dist/api/dev-router.php
if (PHP_SAPI !== 'cli-server') { http_response_code(404); exit; }
$p = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH)); $r = $_SERVER['DOCUMENT_ROOT'];
header("Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'");
if (str_contains($p, '..') || str_contains($p, '/.') || str_starts_with($p, '/api/data')) { http_response_code(404); exit; }
if ($p === '/api/' || $p === '/api/index.php') { require __DIR__ . '/index.php'; exit; }
if (is_dir($r . $p) && !str_ends_with($p, '/')) { header("Location: $p/", true, 301); exit; }
if (str_ends_with($p, '/')) $p .= 'index.html';
if (is_file($r . $p) && !str_ends_with($p, '.php')) { $t = ['html' => 'text/html; charset=utf-8', 'js' => 'text/javascript', 'css' => 'text/css', 'webp' => 'image/webp', 'avif' => 'image/avif', 'png' => 'image/png', 'woff2' => 'font/woff2', 'xml' => 'application/xml', 'txt' => 'text/plain; charset=utf-8'][pathinfo($p, PATHINFO_EXTENSION)] ?? 'application/octet-stream'; header("Content-Type: $t"); readfile($r . $p); exit; }
http_response_code(404); header('Content-Type: text/html; charset=utf-8'); readfile($r . (str_starts_with($p, '/en/') ? '/en/404.html' : '/404.html'));
