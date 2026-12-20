<?php
// GET: what a form needs before it can be sent: a signed timestamp (sending within 3 seconds
// of getting one fails) and a proof-of-work puzzle for the browser to solve.
declare(strict_types=1);

const API = true;
require __DIR__ . '/_lib/bootstrap.php';

allow(['GET']);
send_json(200, ['token' => issue_form_token(), 'pow' => issue_pow()]);
