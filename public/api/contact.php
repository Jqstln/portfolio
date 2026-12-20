<?php
// The contact form on the site: checks everything, then mails Justin (reply-to: the visitor).
// Spam checks: honeypot, form token (3 s to 2 h old), rate limits, proof of work.
declare(strict_types=1);

const API = true;
require __DIR__ . '/_lib/bootstrap.php';

allow(['POST']);
require_same_origin();
$data = body();

// the honeypot: people never fill it in, bots do. pretend it worked.
if (field($data, 'website') !== '') {
    send_json(200, ['ok' => true]);
}

$name = clean_text(field($data, 'name'));
$email = trim(field($data, 'email'));
$message = clean_text(field($data, 'message'), true);
$nameLength = text_length($name);
$messageLength = text_length($message);

if ($nameLength < 1 || $nameLength > 80) {
    fail(422, "what's your name? (80 characters max)");
}
if (strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fail(422, "that email doesn't look right.");
}
if ($messageLength < 10 || $messageLength > 4000) {
    fail(422, 'a message between 10 and 4000 characters, please.');
}
if (has_link($name)) {
    fail(422, 'no links in your name, please.');
}
if (!form_token_ok(field($data, 'token'))) {
    fail(422, 'that was too quick (or too slow). try again?');
}
if (!under_limit('contact', 3, 600) || !under_limit('contact', 10, 86400)) {
    fail(429, 'that is a lot of messages. give it a few minutes?');
}
if (!under_limit('contact', 60, 86400, '*')) {
    fail(429, 'my inbox is overflowing today. email me directly?');
}
if (!pow_ok($data['pow'] ?? null)) {
    fail(403, 'my spam check did not work out. reload the page and try again?');
}

record_hit('contact');
record_hit('contact', '*');

$sent = send_mail('message from ' . $name, implode("\n", [
    'new message from your site:',
    '',
    'name: ' . $name,
    'email: ' . $email,
    '',
    $message,
    '',
    '--',
    'sent from the contact form on justinnn.dev. just hit reply to answer.',
]), $email);

if (!$sent) {
    fail(502, "couldn't send that right now. email me directly?");
}
send_json(200, ['ok' => true]);
