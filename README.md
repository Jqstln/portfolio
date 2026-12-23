<img src="https://ondemand.bannerbear.com/signedurl/9K5qxXae32jEAGRDkj/image.jpg?modifications=W3sibmFtZSI6InJlcG8iLCJ0ZXh0IjoianFzdGxuIC8gKnBvcnRmb2xpbyoifSx7Im5hbWUiOiJkZXNjIiwidGV4dCI6IlB1YmljIHBvcnRmb2xpbyBvZiBteSBvd24gd2Vic2l0ZS4ifSx7Im5hbWUiOiJhdmF0YXI1IiwiaGlkZSI6dHJ1ZX0seyJuYW1lIjoiYXZhdGFyNCIsImhpZGUiOnRydWV9LHsibmFtZSI6ImF2YXRhcjMiLCJoaWRlIjp0cnVlfSx7Im5hbWUiOiJhdmF0YXIyIiwiaGlkZSI6dHJ1ZX0seyJuYW1lIjoiYXZhdGFyMSIsImltYWdlX3VybCI6Imh0dHBzOi8vYXZhdGFycy5naXRodWJ1c2VyY29udGVudC5jb20vdS82MzA3MjY3Nz92PTQifSx7Im5hbWUiOiJjb250cmlidXRvcnMiLCJ0ZXh0IjoiSnFzdGxuIn0seyJuYW1lIjoic3RhcnMiLCJ0ZXh0IjoiMSJ9XQ&s=59be5502e66054223a5ae2b4ae63f6838aaeb44df8b5880aae3a9af13c1b81c8" alt="Portfolio Banner" width="500" style="display: block; margin: 0 auto;"/>

# justinnn.dev

My portfolio. When you open it you're standing in my room (pixel art version), with Lucky my cat somewhere around. Walk around, check stuff out, sit at the pc to look at my projects, or just walk out the door if you want the normal website.

> This repo is public so you can look at the code, but please don't copy it or use it in your own stuff without asking me first. hello@justinnn.dev

## What's in it

The room is a small game I wrote in plain TypeScript on a canvas, no game engine. The website behind the door is a regular Nuxt page, so it still works for search engines and for people who don't want to play.

There's also a bit of PHP for the things that need a server: the contact form, a guestbook and a counter for how many times people petted Lucky.

```
app/game/              the game: engine, room art, sprites, all the texts (content.ts)
app/components/room/   everything on top of the room (text box, pc, guestbook)
app/components/site/   the website behind the door
public/api/            the php stuff
```

## Running it

You need Node 22+ and bun (npm works too).

```bash
git clone https://github.com/Jqstln/portfolio.git
cd portfolio
bun install
bun run dev
```

Then open http://localhost:3000. The dev server doesn't run PHP, so the counter, guestbook and contact form won't really do anything locally.

`bun run build` makes the static site in `.output/public`.

## Deploying

Pushing to `main` builds the site and uploads it over FTPS (see `.github/workflows/ftp.yml`). Other branches only get built.

The PHP part needs PHP 8+ with `pdo_sqlite` and `mail()`. Its settings get written by the workflow from these GitHub secrets:

| secret | what |
| --- | --- |
| `APP_SECRET` | 64 random hex characters (`openssl rand -hex 32`) |
| `OWNER_EMAIL` | where messages and guestbook stuff goes |
| `FROM_EMAIL` | a mailbox on the site's own domain, like `noreply@justinnn.dev` |

If they're missing the site still deploys, the forms just say they're not set up yet.

No captcha and no trackers. Spam gets stopped with a small puzzle the browser solves by itself, a honeypot field, rate limits and an origin check. Guestbook messages only show up after I approve them.

## License

© 2026 Justinnn. All rights reserved.

You can look at the code and learn from it. You can't copy it, change it into your own version, or use it in other projects (personal, school or commercial) without my written permission. Ask me at hello@justinnn.dev.
