# Århus Jeopardy

Festquiz til tablet med buzzere på mobilerne. Hver spiller er sit eget hold, og et lykkehjul giver ham et holdnavn med sin egen knaplyd. Værtsskærmen er forsiden, og mobilerne går på `/buzz/` via QR-koden.

- Vælger man "Vært" på mobilen, bliver den fjernbetjening med spørgsmål og svar, og tabletten viser kun det visuelle.
- Alt indhold (navne, spørgsmål, battles, sange) ligger i `js/data.js`.
- Stemme, musik og lydeffekter ligger i `audio/` og er lavet i ElevenLabs. Lydfilen til et spørgsmål hedder det samme som spørgsmålets `id`.
- Sangene i spillet er officielle 30-sekunders previews, som hentes fra iTunes eller Deezer, når spillet åbner. De ligger ikke i repoet.
- Buzzerne taler med værtsskærmen gennem to åbne MQTT-servere (EMQX og HiveMQ).

Ingen build. Kør lokalt med `python3 -m http.server` og åbn `http://localhost:8000`.
