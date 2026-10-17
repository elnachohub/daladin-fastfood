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
