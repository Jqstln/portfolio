<?php
/**
 * Shared helpers for the small api behind justinnn.dev: config, json, sqlite,
 * rate limits, form tokens, proof of work and mail. Never served directly (see .htaccess).
 *
 * Requires PHP 8.0+ with pdo_sqlite. No third-party services.
 */
declare(strict_types=1);

if (!defined('API')) {
    http_response_code(404);
    exit;
}

ini_set('display_errors', '0');
error_reporting(E_ALL);

const MAX_BODY = 16384;
const DEFAULT_ORIGINS = ['https://justinnn.dev', 'https://www.justinnn.dev'];

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('X-Frame-Options: DENY');

set_exception_handler(static function (Throwable $e): void {
    error_log('[portfolio api] ' . get_class($e) . ': ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    if (!headers_sent()) {
        send_json(500, ['error' => 'something broke on my end. try again later?']);
    }
    exit;
});

/* ---------- config ---------- */

/**
 * Looked up outside the web root first (safest), then the file the deploy workflow writes.
 * Both simply `return [...]`; see config.sample.php.
 */
function config(): array
{
    static $config = null;
    if ($config !== null) {
        return $config;
    }
    $files = [
        dirname(__DIR__, 3) . '/portfolio-config.php',
        dirname(__DIR__) . '/_private/config.php',
    ];
    foreach ($files as $file) {
        if (@is_file($file)) {
            $c = require $file;
            if (is_array($c)) {
                return $config = $c;
            }
        }
    }
    fail(503, 'this part of the site is not set up yet.');
}

function cfg(string $key, mixed $default = null): mixed
{
    return config()[$key] ?? $default;
}

function secret(): string
{
    $s = (string) cfg('app_secret', '');
    if (strlen($s) < 32) {
        fail(503, 'this part of the site is not set up yet.');
    }
    return $s;
}

/* ---------- requests and responses ---------- */

function send_json(int $status, array $data, int $cacheSeconds = 0): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header($cacheSeconds > 0 ? 'Cache-Control: public, max-age=' . $cacheSeconds : 'Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP);
    exit;
}

function fail(int $status, string $message): void
{
    send_json($status, ['error' => $message]);
}

function method(): string
{
    return strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
}

function allow(array $methods): void
{
    if (!in_array(method(), $methods, true)) {
        header('Allow: ' . implode(', ', $methods));
        fail(405, 'method not allowed.');
    }
}

/** Blocks other sites from posting here in a visitor's name (and most lazy scripts). */
function require_same_origin(): void
{
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if (!in_array($origin, (array) cfg('allowed_origins', DEFAULT_ORIGINS), true)) {
        fail(403, 'not allowed from here.');
    }
    $site = (string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '');
    if ($site !== '' && $site !== 'same-origin') {
        fail(403, 'not allowed from here.');
    }
}

/** The posted json object. Small bodies only. */
function body(): array
{
    if (stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== 0) {
        fail(415, 'that request looks broken.');
    }
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_BODY) {
        fail(413, 'that is way too much text.');
    }
    $raw = file_get_contents('php://input', false, null, 0, MAX_BODY + 1);
    if (!is_string($raw) || strlen($raw) > MAX_BODY) {
        fail(413, 'that is way too much text.');
    }
    $data = json_decode($raw, true, 4);
    if (!is_array($data)) {
        fail(400, 'that request looks broken.');
    }
    return $data;
}

function field(array $data, string $key): string
{
    $v = $data[$key] ?? '';
    return is_string($v) ? $v : '';
}

/* ---------- text from visitors ---------- */

/** Valid utf-8 only; no control characters, zero-width or bidi tricks; tidy whitespace. */
function clean_text(string $s, bool $multiline = false): string
{
    if (preg_match('//u', $s) !== 1) {
        return '';
    }
    $s = str_replace(["\r\n", "\r"], "\n", $s);
    $s = preg_replace('/[\x{0000}-\x{0009}\x{000B}-\x{001F}\x{007F}-\x{009F}\x{200B}-\x{200F}\x{202A}-\x{202E}\x{2066}-\x{2069}\x{FEFF}]+/u', ' ', $s) ?? '';
    if ($multiline) {
        $s = preg_replace('/[^\S\n]+/u', ' ', $s) ?? '';
        $s = preg_replace('/ ?\n ?/u', "\n", $s) ?? '';
        $s = preg_replace('/\n{3,}/u', "\n\n", $s) ?? '';
    } else {
        $s = preg_replace('/\s+/u', ' ', $s) ?? '';
    }
    return trim($s);
}

function text_length(string $s): int
{
    return (int) preg_match_all('/./us', $s);
}

/** Same rule as the frontend: links are what spam bots come for. */
function has_link(string $s): bool
{
    return preg_match('~(https?://|www\.|\b[a-z0-9-]+\.(com|nl|net|org|io|dev|be|de|uk|eu|xyz|ru|cn|ly|me|app|co|gg|info|biz|site|top|shop|online|link|click)\b)~i', $s) === 1;
}

/* ---------- who is asking (without storing ip addresses) ---------- */

/** Cloudflare's own servers, from https://www.cloudflare.com/ips/. */
const CLOUDFLARE = [
    '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18',
    '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
    '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
    '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
];

/** Is this address in one of the ranges? For '104.16.0.0/13' the first 13 bits have to be the same. */
function ip_in(string $ip, array $ranges): bool
{
    $bits = static function (string $ip): string {
        $out = '';
        foreach (str_split((string) @inet_pton($ip)) as $byte) {
            $out .= sprintf('%08b', ord($byte));
        }
        return $out;
    };
    $ip = $bits($ip);
    foreach ($ranges as $range) {
        [$net, $size] = explode('/', $range);
        $net = $bits($net);
        if (strlen($ip) === strlen($net) && strncmp($ip, $net, (int) $size) === 0) {
            return true;
        }
    }
    return false;
}

/**
 * The site sits behind Cloudflare, so REMOTE_ADDR is one of their servers (a different one every time)
 * and the visitor is in CF-Connecting-IP. Anyone else can make that header up, so it only counts from Cloudflare.
 */
function client_ip(): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    $visitor = (string) ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? '');
    if (filter_var($visitor, FILTER_VALIDATE_IP) && ip_in($ip, CLOUDFLARE)) {
        $ip = $visitor;
    }
    return filter_var($ip, FILTER_VALIDATE_IP) ? $ip : '0.0.0.0';
}

/** A keyed hash of the ip (ipv6 grouped per /64), so rate limits work without keeping ips. */
function client_id(): string
{
    $ip = client_ip();
    if (str_contains($ip, ':')) {
        $bin = inet_pton($ip);
        if ($bin !== false) {
            $ip = bin2hex(substr($bin, 0, 8));
        }
    }
    return substr(hash_hmac('sha256', 'client|' . $ip, secret()), 0, 32);
}

/* ---------- storage ---------- */

function data_dir(): string
{
    $dirs = array_filter([
        (string) cfg('data_dir', ''),
        dirname(__DIR__, 3) . '/portfolio-data',
        dirname(__DIR__) . '/_private/data',
    ]);
    foreach ($dirs as $dir) {
        if (!@is_dir($dir)) {
            @mkdir($dir, 0700, true);
        }
        if (@is_dir($dir) && @is_writable($dir)) {
            return rtrim($dir, '/\\');
        }
    }
    fail(503, 'this part of the site has nowhere to keep its data.');
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) {
        fail(503, 'this part of the site is not set up yet.');
    }
    // an unguessable file name, in case the folder is ever reachable from the web
    $file = data_dir() . '/portfolio-' . substr(hash_hmac('sha256', 'database', secret()), 0, 16) . '.sqlite';
    $pdo = new PDO('sqlite:' . $file, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA busy_timeout = 4000');
    $version = (int) $pdo->query('PRAGMA user_version')->fetchColumn();
    if ($version < 1) {
        $pdo->exec('CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY, value INTEGER NOT NULL DEFAULT 0)');
        $pdo->exec("INSERT OR IGNORE INTO counters (name, value) VALUES ('pets', 0)");
        $pdo->exec('CREATE TABLE IF NOT EXISTS hits (bucket TEXT NOT NULL, client TEXT NOT NULL, at INTEGER NOT NULL)');
        $pdo->exec('CREATE INDEX IF NOT EXISTS hits_lookup ON hits (bucket, client, at)');
        $pdo->exec("CREATE TABLE IF NOT EXISTS guestbook (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at INTEGER NOT NULL)");
        $pdo->exec('CREATE INDEX IF NOT EXISTS guestbook_list ON guestbook (status, created_at)');
        $pdo->exec('PRAGMA user_version = 1');
    }
    if ($version < 2) {
        // solved proof-of-work puzzles, so each one works only once
        $pdo->exec('CREATE TABLE IF NOT EXISTS pow_used (challenge TEXT PRIMARY KEY, expires INTEGER NOT NULL)');
        $pdo->exec('PRAGMA user_version = 2');
    }
    return $pdo;
}

/* ---------- rate limits ---------- */

/** True while $client did $bucket fewer than $max times in the last $window seconds. Use '*' for everyone together. */
function under_limit(string $bucket, int $max, int $window, ?string $client = null): bool
{
    $q = db()->prepare('SELECT COUNT(*) FROM hits WHERE bucket = ? AND client = ? AND at > ?');
    $q->execute([$bucket, $client ?? client_id(), time() - $window]);
    return (int) $q->fetchColumn() < $max;
}

function record_hit(string $bucket, ?string $client = null): void
{
    db()->prepare('INSERT INTO hits (bucket, client, at) VALUES (?, ?, ?)')->execute([$bucket, $client ?? client_id(), time()]);
    if (random_int(1, 50) === 1) {
        db()->prepare('DELETE FROM hits WHERE at < ?')->execute([time() - 2 * 86400]);
    }
}

/* ---------- spam checks ---------- */

/** A signed timestamp: the form must be at least 3 seconds and at most 2 hours old when it is sent. */
function issue_form_token(): string
{
    $ts = (string) time();
    return $ts . '.' . substr(hash_hmac('sha256', 'form|' . $ts . '|' . client_id(), secret()), 0, 32);
}

function form_token_ok(string $token): bool
{
    if (preg_match('/^(\d{10})\.([a-f0-9]{32})$/', $token, $m) !== 1) {
        return false;
    }
    $expected = substr(hash_hmac('sha256', 'form|' . $m[1] . '|' . client_id(), secret()), 0, 32);
    $age = time() - (int) $m[1];
    return hash_equals($expected, $m[2]) && $age >= 3 && $age <= 7200;
}

/*
 * Proof of work, instead of a captcha from someone else: the browser has to find the number n
 * for which sha256(salt . n) equals the challenge. That takes a person's browser well under a
 * second (a slow phone a few), once, and makes sending thousands of messages expensive. The puzzle is signed, so nothing is
 * stored until it is solved; then it is stored so it cannot be used twice.
 */
const POW_MAX = 200000;

function pow_max(): int
{
    return max(1000, min(5000000, (int) cfg('pow_max', POW_MAX)));
}

function pow_sig(string $salt, string $challenge): string
{
    return hash_hmac('sha256', 'pow|' . $salt . '|' . $challenge . '|' . client_id(), secret());
}

function issue_pow(): array
{
    $salt = bin2hex(random_bytes(12)) . '.' . (time() + 7200);
    $challenge = hash('sha256', $salt . random_int(0, pow_max()));
    return ['salt' => $salt, 'challenge' => $challenge, 'max' => pow_max(), 'sig' => pow_sig($salt, $challenge)];
}

/** True for a solved puzzle that we handed out (to this visitor), that has not expired or been used before. */
function pow_ok(mixed $pow): bool
{
    if (!is_array($pow)) {
        return false;
    }
    $salt = $pow['salt'] ?? null;
    $challenge = $pow['challenge'] ?? null;
    $sig = $pow['sig'] ?? null;
    $n = $pow['n'] ?? null;
    if (!is_string($salt) || !is_string($challenge) || !is_string($sig) || !is_int($n)) {
        return false;
    }
    if (preg_match('/^[a-f0-9]{24}\.(\d{10})$/', $salt, $m) !== 1
        || preg_match('/^[a-f0-9]{64}$/', $challenge) !== 1
        || preg_match('/^[a-f0-9]{64}$/', $sig) !== 1) {
        return false;
    }
    $expires = (int) $m[1];
    if ($expires < time() || $n < 0 || $n > pow_max()) {
        return false;
    }
    if (!hash_equals(pow_sig($salt, $challenge), $sig) || !hash_equals($challenge, hash('sha256', $salt . $n))) {
        return false;
    }
    try {
        db()->prepare('INSERT INTO pow_used (challenge, expires) VALUES (?, ?)')->execute([$challenge, $expires]);
    } catch (PDOException) {
        return false; // already used
    }
    if (random_int(1, 50) === 1) {
        db()->prepare('DELETE FROM pow_used WHERE expires < ?')->execute([time()]);
    }
    return true;
}

/* ---------- mail ---------- */

function header_safe(string $s): string
{
    return trim(preg_replace('/[\r\n\t]+/', ' ', $s) ?? '');
}

/** Plain text mail to Justin. Every header value is checked, so nobody can inject extra headers. */
function send_mail(string $subject, string $text, ?string $replyTo = null): bool
{
    $to = (string) cfg('owner_email', '');
    $from = (string) cfg('from_email', '');
    if (!filter_var($to, FILTER_VALIDATE_EMAIL) || !filter_var($from, FILTER_VALIDATE_EMAIL)) {
        error_log('[portfolio api] owner_email or from_email missing in the config');
        return false;
    }
    $headers = [
        'From' => '"justinnn.dev" <' . $from . '>',
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => 'quoted-printable',
    ];
    if ($replyTo !== null && filter_var($replyTo, FILTER_VALIDATE_EMAIL) && preg_match('/[\r\n]/', $replyTo) !== 1) {
        $headers['Reply-To'] = $replyTo;
    }
    $subject = header_safe($subject);
    if (text_length($subject) > 60) {
        $subject = (preg_replace('/^(.{57}).*$/us', '$1', $subject) ?? '') . '...';
    }
    $subject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    // quoted-printable keeps CRLF as real line breaks and wraps long lines (mail allows 998 chars max)
    $text = quoted_printable_encode(str_replace("\n", "\r\n", str_replace(["\r\n", "\r"], "\n", $text)));
    $params = cfg('mail_envelope', false) ? '-f' . $from : '';
    return mail($to, $subject, $text, $headers, $params);
}

/* ---------- guestbook moderation links ---------- */

function moderation_sig(int $id, string $action, int $exp): string
{
    return substr(hash_hmac('sha256', 'moderate|' . $id . '|' . $action . '|' . $exp, secret()), 0, 40);
}

function moderation_link(int $id, string $action): string
{
    $exp = time() + 30 * 86400;
    $base = rtrim((string) cfg('site_url', 'https://justinnn.dev'), '/');
    return $base . '/api/moderate.php?' . http_build_query(['id' => $id, 'a' => $action, 'exp' => $exp, 'sig' => moderation_sig($id, $action, $exp)]);
}
