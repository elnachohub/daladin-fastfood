# D'Aladin Fast Food — sito

Sito one-page per **D'Aladin Fast Food**, Via Santa Maria 36, 38068 Rovereto (TN).
Progetto per un amico: un piccolo fast food, quindi tono diretto e sito leggero.
HTML + CSS puri, nessuna dipendenza. Tutto locale finché il proprietario non approva.

## Avviare
```bash
./avvia.sh
```
poi apri http://localhost:8040

## File
- `index.html` — tutta la pagina (apertura, menu, foto, recensioni, orari, dove, ordina)
- `stile.css` — stile unico, colori presi dalle foto dei piatti
- `img/provvisorie/` — foto dei piatti dal listino Deliveroo (vedi sotto)

## Fonti dei dati
- Scheda Google Maps (17/10/2026): indirizzo, telefono 0464 665020, orari, voto 5,0 (37), 3 recensioni.
  Link: https://www.google.com/maps?cid=6748671557707366770
- Menu e prezzi: i 4 cartelloni del banco nella scheda Google, categoria "Menu" (17/10/2026).
  Sono i prezzi veri: quelli di Deliveroo sono più alti di circa 2 € a piatto, non usarli.

## Prima di pubblicare (cercare "DA COMPLETARE" nel codice)
1. **Cosa include il "Menù"**: il cartellone non lo dice (dalle immagini: patatine + bibita?).
2. **P. IVA** nel piede (obbligatoria per un'attività in Italia) e Instagram se c'è.
3. **Link Glovo** diretto alla pagina del locale.
4. **Foto**: quelle in `img/provvisorie/` vengono da Deliveroo. Servono gli originali e il permesso
   di usarle fuori da Deliveroo; si sostituiscono tenendo lo stesso nome. Le mancanti (locale,
   bancone, insegna) si aggiungono dopo l'approvazione.
5. Far confermare la frase "carne preparata da loro" (viene dalle recensioni).

## Se cambiano gli orari
Vanno aggiornati in **tre** punti di `index.html`: la tabella, lo script "Aperto ora" in fondo e i
dati per Google (`openingHoursSpecification`) in alto.

## Farsi trovare su Google (dopo la pubblicazione)
Il sito da solo non basta: per "fast food rovereto" Google mostra prima la **mappa con 3 locali**,
e lì conta la **scheda Google Business**. In ordine di impatto:
1. **Categoria principale della scheda**: ora è "Gastronomia" → cambiarla in **"Fast food"**
   (aggiungere "Ristorante di French tacos"/"Paninoteca" come secondarie). È la leva più forte.
2. **Collegare il sito alla scheda** ("Aggiungi sito web" oggi è vuoto).
3. **Recensioni**: continuare a chiederle (QR al banco). Il 5,0 con 37 è già ottimo.
4. **Foto e post** sulla scheda ogni tanto (piatti, novità).
5. **Stessi dati ovunque**: nome, indirizzo, telefono identici su Google, Deliveroo, Glovo, TripAdvisor.
6. **Dominio** (es. daladin-rovereto.it) + **Google Search Console** + sitemap.
   Quando c'è il dominio: aggiungere `"url"` nei dati strutturati e `<link rel="canonical">`.
7. **TripAdvisor**: creare/rivendicare la scheda, spesso è tra i primi risultati.

## Carne e surgelati
Pollo e manzo: macellaio a km 0 (confermato dall'utente). Surgelati segnati con `*` nel menu:
patatine e kofte. **Da confermare** se anche nuggets, onion rings, mozzarella sticks lo sono.

## Anteprima online (bozza)
GitHub Pages, solo per mostrarlo al proprietario. È in **noindex** (`<meta name="robots">` in
`index.html` + `robots.txt`): quando si pubblica davvero, togliere entrambi.
