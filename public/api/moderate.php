<?php
// Approve or delete a guestbook entry from the signed link in the notification email.
// GET only shows a confirm page; the change happens on POST, so link scanners in mail apps can't trigger it.
declare(strict_types=1);

const API = true;
require __DIR__ . '/_lib/bootstrap.php';

allow(['GET', 'POST']);

function page(int $status, string $title, string $text = '', ?array $form = null): void
{
    $e = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    http_response_code($status);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex, nofollow');
    // no "Referrer-Policy: no-referrer" here: browsers then post the button with "Origin: null", which
    // require_same_origin() refuses. bootstrap.php sends same-origin, so the link doesn't leak to other sites either.
    header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
    $hidden = '';
    $button = '';
    if ($form !== null) {
        foreach ($form['fields'] as $k => $v) {
            $hidden .= '<input type="hidden" name="' . $e((string) $k) . '" value="' . $e((string) $v) . '">';
        }
        $button = '<form method="post" action="moderate.php">' . $hidden . '<button type="submit">' . $e($form['label']) . '</button></form>';
    }
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $e($title) . '</title>'
        . '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#15130f;color:#ede8df;font:16px/1.6 system-ui,sans-serif}'
        . 'main{max-width:520px;padding:32px 24px}h1{margin:0 0 12px;font-size:28px;line-height:1.15}p{margin:0 0 12px;color:#a39d92;white-space:pre-line}'
        . 'blockquote{margin:16px 0;padding:14px 16px;border:1px solid #2c2924;border-radius:14px;color:#ede8df;white-space:pre-line}'
        . 'button{min-height:48px;padding:0 22px;border:0;border-radius:14px;background:#f0b46a;color:#15130f;font:600 15px system-ui,sans-serif;cursor:pointer}</style></head>'
        . '<body><main><h1>' . $e($title) . '</h1>' . ($text !== '' ? '<p>' . $e($text) . '</p>' : '') . ($form['quote'] ?? '') . $button . '</main></body></html>';
    exit;
}

$src = method() === 'POST' ? $_POST : $_GET;
$id = filter_var($src['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
$action = is_string($src['a'] ?? null) ? $src['a'] : '';
$exp = filter_var($src['exp'] ?? null, FILTER_VALIDATE_INT);
$sig = is_string($src['sig'] ?? null) ? $src['sig'] : '';

if ($id === false || $exp === false || !in_array($action, ['approve', 'delete'], true) || !hash_equals(moderation_sig($id, $action, $exp), $sig)) {
    page(403, 'this link does not work.', 'it is incomplete or was changed.');
}
if ($exp < time()) {
    page(410, 'this link has expired.', 'moderation links work for 30 days.');
}

$q = db()->prepare('SELECT id, name, message, status FROM guestbook WHERE id = ?');
$q->execute([$id]);
$entry = $q->fetch();
if (!$entry) {
    page(404, 'that message is already gone.');
}

if (method() === 'POST') {
    require_same_origin();
    if ($action === 'approve') {
        db()->prepare("UPDATE guestbook SET status = 'approved' WHERE id = ?")->execute([$id]);
        page(200, 'approved.', 'it is on the letterboard now.');
    }
    db()->prepare('DELETE FROM guestbook WHERE id = ?')->execute([$id]);
    page(200, 'deleted.', 'gone for good.');
}

$quote = '<blockquote>' . htmlspecialchars('"' . $entry['message'] . '"' . "\n— " . $entry['name'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</blockquote>';
$state = $entry['status'] === 'approved' ? 'this one is already on the letterboard.' : 'this one is waiting for approval.';
page(200, $action === 'approve' ? 'approve this message?' : 'delete this message?', $state, [
    'quote' => $quote,
    'label' => $action === 'approve' ? 'yes, approve it' : 'yes, delete it',
    'fields' => ['id' => $id, 'a' => $action, 'exp' => $exp, 'sig' => $sig],
]);
