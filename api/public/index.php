<?php
declare(strict_types=1);

/*
 * Front controller for the Hostel Management REST API.
 *   php -S localhost:8000 -t api/public      (all requests are routed here)
 */
require __DIR__ . '/../src/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];
$path = '/' . trim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/', '/');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');

// Serve the built React app (client/dist copied to api/public/app) for non-API paths
if (!str_starts_with($path, '/api')) {
    $appDir = __DIR__ . '/app';
    $file = realpath($appDir . $path);
    if ($file && str_starts_with($file, realpath($appDir) ?: '#') && is_file($file)) {
        $types = ['js' => 'text/javascript', 'css' => 'text/css', 'svg' => 'image/svg+xml', 'png' => 'image/png',
                  'ico' => 'image/x-icon', 'html' => 'text/html', 'json' => 'application/json', 'woff2' => 'font/woff2',
                  'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'gif' => 'image/gif', 'woff' => 'font/woff',
                  'ttf' => 'font/ttf', 'otf' => 'font/otf', 'eot' => 'application/vnd.ms-fontobject'];
        header('Content-Type: ' . ($types[pathinfo($file, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
        // Vite puts a content hash in its own file names, so only those can be cached for good.
        header('Cache-Control: ' . (preg_match('#^/assets/[^/]+-[\w-]{8}\.\w+$#', $path) ? 'public, max-age=31536000, immutable' : 'no-cache'));
        readfile($file);
        exit;
    }
    if (is_file("$appDir/index.html")) { header('Content-Type: text/html'); readfile("$appDir/index.html"); exit; }
    json_out(['name' => 'Hostel Management API', 'docs' => '/api/health']);
}

try {
    // Basic CSRF defence for cookie auth: state-changing requests must be same-origin XHR with JSON
    if ($method !== 'GET' && ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') {
        throw new HttpError(403, 'Missing X-Requested-With header');
    }
    start_session();

    $router = new Router();
    require __DIR__ . '/../src/routes_auth.php';
    require __DIR__ . '/../src/routes_student.php';
    require __DIR__ . '/../src/routes_admin.php';

    $router->dispatch($method, $path);
} catch (HttpError $e) {
    json_out(['error' => $e->getMessage(), 'fields' => (object)$e->fields], $e->status);
} catch (PDOException $e) {
    error_log((string)$e);
    if ($e->getCode() === '23000') json_out(['error' => 'That record already exists or is still in use.'], 409);
    json_out(['error' => 'Database error. Check the API logs.'], 500);
} catch (Throwable $e) {
    error_log((string)$e);
    json_out(['error' => 'Server error'], 500);
}
