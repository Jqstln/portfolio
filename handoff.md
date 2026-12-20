# handoff

Waar ik gebleven ben, zodat ik op een ander apparaat verder kan.

## Stand van zaken

- Alles staat op de branch `rewrite`. Niks is nog live: alleen `main` deployt.
- De kamer (game) en de donkere site achter de deur zijn klaar en getest op mobiel (360 t/m 430 breed, liggend en tablet).
- Contactformulier, gastenboek en de Lucky-teller draaien op de PHP in `public/api/`. Turnstile is eruit, er zit nu een eigen spamcheck in (`app/composables/useSpamCheck.ts`).
- Ferry tracker en Weer staan bij de projecten, maar zonder link en zonder screenshots. Zo blijft het.

## Opstarten op een ander apparaat

```bash
git clone https://github.com/Jqstln/portfolio.git
cd portfolio
git checkout rewrite
bun install
bun run dev
```

Lokaal werkt de PHP niet, dus formulier en gastenboek doen daar niks. Dat is normaal.

## Nog te doen

- [ ] Teksten in `app/game/content.ts` en `app/components/site/SiteMain.vue` in mijn eigen woorden herschrijven
- [ ] Dode links: arc8.fun en spectrumspark.org werken niet, oasemc.nl stuurt door naar Discord. Weghalen of fixen
- [ ] Even op mijn eigen telefoon checken (alleen in Chrome-emulatie getest)
- [ ] In GitHub de `TURNSTILE_*` secrets weghalen, die zijn niet meer nodig. `APP_SECRET`, `OWNER_EMAIL` en `FROM_EMAIL` wel laten staan
- [ ] Als alles goed is: `rewrite` mergen naar `main` (dan gaat hij live)

## API

Losse API, staat niet in deze repo en komt ook niet in git.

- Het concept (de docs-pagina): https://claude.ai/artifact/DLcdX87qWNMxWairwCq2kp
- De map staat lokaal op mijn pc thuis (`H:\projecten\api`) en heeft nu alleen een README. Die is dus niet op dit apparaat.
- Volgende stap: eerst de weer- en boten-endpoints bouwen.
- Nog beslissen: Lucky, gastenboek en contact ook naar de API, of op justinnn.dev laten (advies: voorlopig laten staan).
- Niet linken vanaf het portfolio.
