<?php
// The guestbook on the letterboard.
// GET: approved entries.  POST: a new entry, which waits for approval (an email goes out with approve/delete links).
declare(strict_types=1);

const API = true;
require __DIR__ . '/_lib/bootstrap.php';

allow(['GET', 'POST']);

if (method() === 'GET') {
    $rows = db()->query("SELECT name, message, created_at FROM guestbook WHERE status = 'approved' ORDER BY created_at DESC, id DESC LIMIT 50")->fetchAll();
    $entries = array_map(static fn (array $r) => [
        'name' => $r['name'],
        'message' => $r['message'],
        'created_at' => gmdate('c', (int) $r['created_at']),
    ], $rows);
    send_json(200, ['entries' => $entries], 30);
}

require_same_origin();
$data = body();

// the honeypot: people never fill it in, bots do. pretend it worked.
if (field($data, 'website') !== '') {
    send_json(200, ['ok' => true]);
}

$name = clean_text(field($data, 'name'));
$message = clean_text(field($data, 'message'));
$nameLength = text_length($name);
$messageLength = text_length($message);

if ($nameLength < 1 || $nameLength > 24) {
    fail(422, 'a name please, 24 characters max.');
}
if ($messageLength < 3 || $messageLength > 140) {
    fail(422, 'a message please, 3 to 140 characters.');
}
if (has_link($name . ' ' . $message)) {
    fail(422, 'no links please. spam bots love those.');
}
if (!form_token_ok(field($data, 'token'))) {
    fail(422, 'that was too quick (or too slow). try again?');
}
if (!under_limit('guestbook', 1, 3600) || !under_limit('guestbook', 3, 86400)) {
    fail(429, 'you already signed it. one message per hour, so spam bots get bored.');
}
if (!under_limit('guestbook', 40, 86400, '*')) {
    fail(429, 'the guestbook is full for today. come back tomorrow?');
}
if (!pow_ok($data['pow'] ?? null)) {
    fail(403, 'my spam check did not work out. reload the page and try again?');
}

record_hit('guestbook');
record_hit('guestbook', '*');
$db = db();
$db->prepare("INSERT INTO guestbook (name, message, status, created_at) VALUES (?, ?, 'pending', ?)")->execute([$name, $message, time()]);
$id = (int) $db->lastInsertId();

send_mail('guestbook: ' . $name . ' signed it', implode("\n", [
    'someone signed your guestbook:',
    '',
    'name: ' . $name,
    'message: ' . $message,
    '',
    'approve (it shows up on the letterboard):',
    moderation_link($id, 'approve'),
    '',
    'delete:',
    moderation_link($id, 'delete'),
    '',
    'both links open a page with a confirm button and stop working after 30 days.',
]));

send_json(200, ['ok' => true]);
