<?php
// The temperature around rotterdam for the hello line on the site, and whether it rains (for the window in the room).
// Fetched here on the server and kept for 10 minutes, so visitors' browsers never talk to the weather source.
// Where it comes from is set in the config ('weather_url'), not here. Without it the site just shows no temperature.
declare(strict_types=1);

const API = true;
require __DIR__ . '/_lib/bootstrap.php';

allow(['GET']);

const WEATHER_TTL = 600;        // ask again after 10 minutes
const WEATHER_RETRY = 120;      // after a failed try, wait 2 minutes
const WEATHER_MAX_AGE = 10800;  // older than 3 hours: don't show it at all

/** @return array{temp: float, rain: bool}|null */
function weather_fetch(string $url): ?array
{
    $raw = null;
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 3,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_HTTPHEADER => ['Accept: application/json'],
            CURLOPT_USERAGENT => 'justinnn.dev',
        ]);
        $r = curl_exec($ch);
        $raw = is_string($r) ? $r : null;
        curl_close($ch);
    } elseif (filter_var(ini_get('allow_url_fopen'), FILTER_VALIDATE_BOOLEAN)) {
        $ctx = stream_context_create(['http' => ['timeout' => 3, 'header' => "Accept: application/json\r\nUser-Agent: justinnn.dev\r\n"]]);
        $r = @file_get_contents($url, false, $ctx);
        $raw = is_string($r) ? $r : null;
    }
    $j = $raw ? json_decode($raw, true) : null;
    $t = is_array($j) ? ($j['data']['temp_c'] ?? null) : null;
    if (!is_int($t) && !is_float($t)) return null;
    $mm = $j['data']['rain']['mm_h'] ?? 0;
    return ['temp' => (float) $t, 'rain' => (is_int($mm) || is_float($mm)) && $mm > 0];
}

$url = (string) cfg('weather_url', '');
if (!preg_match('~^https://~', $url)) {
    send_json(200, ['temp' => null, 'rain' => false], 300);
}

$file = data_dir() . '/weather.json';
$c = is_file($file) ? json_decode((string) @file_get_contents($file), true) : null;
$c = is_array($c) ? $c : ['temp' => null, 'rain' => false, 'at' => 0, 'tried' => 0];

if (time() - (int) $c['at'] >= WEATHER_TTL && time() - (int) ($c['tried'] ?? 0) >= WEATHER_RETRY) {
    $c['tried'] = time();
    $w = weather_fetch($url);
    if ($w !== null) {
        $c['temp'] = (int) round($w['temp']);
        $c['rain'] = $w['rain'];
        $c['at'] = time();
    }
    @file_put_contents($file, json_encode($c), LOCK_EX);
}

$ok = $c['temp'] !== null && time() - (int) $c['at'] < WEATHER_MAX_AGE;
send_json(200, ['temp' => $ok ? $c['temp'] : null, 'rain' => $ok && !empty($c['rain'])], 300);
