<?php
/*
 * Settings for the api. Never commit real values.
 *
 * Where the real file goes (the first one that exists wins):
 *   1. one folder above public_html, as portfolio-config.php   (safest: outside the web root)
 *   2. public_html/api/_private/config.php                     (the deploy workflow writes this one
 *                                                                from the GitHub secrets)
 */
return [
	// long random string, e.g. `openssl rand -hex 32`. signs form tokens, spam puzzles and moderation links.
	'app_secret' => 'change-me-to-64-random-hex-characters',
	// where contact messages and guestbook notices are sent
	'owner_email' => '',
	// a mailbox on your own domain, so the mail does not end up in spam
	'from_email' => 'noreply@justinnn.dev',
	// used in the approve/delete links
	'site_url' => 'https://justinnn.dev',
	// only these sites may post to the api
	'allowed_origins' => ['https://justinnn.dev', 'https://www.justinnn.dev'],

	// optional:
	// 'weather_url' => 'https://...', // json with data.temp_c, for the temperature next to the clock on the site
	// 'ip_header' => 'HTTP_CF_CONNECTING_IP', // only when the site sits behind cloudflare's proxy
	// 'data_dir' => '/home/you/portfolio-data', // where the sqlite database lives
	// 'mail_envelope' => true, // pass "-f from_email" to sendmail, if your host needs that
	// 'pow_max' => 200000, // how hard the spam puzzle is: about this many sha-256 hashes, half on average
];
