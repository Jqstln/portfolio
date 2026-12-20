<?php
// Lucky's global pet counter.
// GET: { total }.  POST { n: 1..10 }: the frontend batches pets, so one visitor makes few requests.
declare(strict_types=1);

const API = true;
require __DIR__ . '/_lib/bootstrap.php';

allow(['GET', 'POST']);

function pets_total(): int
{
    return (int) db()->query("SELECT value FROM counters WHERE name = 'pets'")->fetchColumn();
}

if (method() === 'GET') {
    send_json(200, ['total' => pets_total()]);
}

require_same_origin();
$data = body();
$n = $data['n'] ?? null;
if (!is_int($n) || $n < 1 || $n > 10) {
    fail(422, 'pets come in batches of 1 to 10.');
}

// past the limit lucky still purrs, the counter just stops listening for a while
if (!under_limit('pets', 30, 600) || !under_limit('pets', 300, 86400)) {
    send_json(200, ['total' => pets_total(), 'counted' => 0]);
}
record_hit('pets');
db()->prepare("UPDATE counters SET value = value + ? WHERE name = 'pets'")->execute([$n]);
send_json(200, ['total' => pets_total(), 'counted' => $n]);
