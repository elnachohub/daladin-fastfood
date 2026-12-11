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
  + in fondo il blocco `LOCALE` (orari, numero WhatsApp)
- `stile.css` — stile unico, colori presi dalle foto dei piatti
- `ordine.js` + `ordine.css` — ordini dal sito via WhatsApp (vedi sotto)
- `scorrimento.js` + `scorrimento.css` — il French Tacos che si prepara scorrendo + sezioni
  che compaiono (solo D'Aladin, vedi sotto)
- `img/provvisorie/` — foto dei piatti dal listino Deliveroo (vedi sotto)

## Fonti dei dati
- Scheda Google Maps (17/10/2026): indirizzo, telefono 0464 665020, orari, voto 5,0 (37), 3 recensioni.
  Link: https://www.google.com/maps?cid=6748671557707366770
- Menu e prezzi: i 4 cartelloni del banco nella scheda Google, categoria "Menu" (17/10/2026).
  Sono i prezzi veri: quelli di Deliveroo sono più alti di circa 2 € a piatto, non usarli.

## Prima di pubblicare (cercare "DA COMPLETARE" nel codice)
0. **WhatsApp per gli ordini**: attivare WhatsApp Business sul numero in `LOCALE.whatsapp`
   (ora il fisso 0464 665020: si può, si verifica con una chiamata) o mettere il cellulare del locale.
1. **Cosa include il "Menù"**: il cartellone non lo dice (dalle immagini: patatine + bibita?).
   Quando si sa, scriverlo anche in `LOCALE.menuInclude`: compare nella scelta solo/Menù.
2. **P. IVA** nel piede (obbligatoria per un'attività in Italia) e Instagram se c'è.
3. **Link Glovo** diretto alla pagina del locale.
4. **Foto**: quelle in `img/provvisorie/` vengono da Deliveroo. Servono gli originali e il permesso
   di usarle fuori da Deliveroo; si sostituiscono tenendo lo stesso nome. Le mancanti (locale,
   bancone, insegna) si aggiungono dopo l'approvazione.
5. Far confermare la frase "carne preparata da loro" (viene dalle recensioni).

## Se cambiano gli orari
Vanno aggiornati in **tre** punti di `index.html`: la tabella, `LOCALE.fasce` nello script in fondo
(lo usano sia "Aperto ora" sia gli ordini) e i dati per Google (`openingHoursSpecification`) in alto.

## Ordini dal sito (ritiro, si paga alla cassa)
- Accanto a ogni piatto c'è un **+**. Se serve chiede: solo o Menù, **bibita del Menù**, carne o
  gusto, **salse (fino a tre insieme**, `salseMax`), **"Togli qualcosa?"** (senza cipolle, senza
  pomodoro…) e la **quantità**. A chi prende un piatto "solo" propone **"Ci aggiungi da bere?"**
  (+ € 2,00, di base "No, grazie"). Patatine, acqua e simili si aggiungono con un tocco, senza domande.
- Le domande si scrivono nell'HTML del menu: `data-ordine-senza` (ingredienti da togliere),
  `data-ordine-bibite` (la categoria da cui scegliere le bibite), oltre a salsa, scelta e nome.
- Il carrello sta in un pannello a forma di chat ("D'Aladin · Online"). Il cliente mette nome,
  orario di ritiro e note, poi preme **Invia su WhatsApp**: si apre WhatsApp con l'ordine già scritto
  e lui deve solo premere invia.
- Il locale riceve l'ordine sul telefono e **risponde per confermarlo** (così ha anche il numero
  del cliente: niente ordini scherzo). Si paga alla cassa al ritiro.
- "Online" = dentro l'orario. Gli ordini chiudono 15 minuti prima della chiusura (`stopOrdini`),
  orari di ritiro ogni 15 minuti con almeno 15 di anticipo (`anticipo`).
- **Preordini** (`preordini: true`): a locale chiuso si ordina già per la prossima apertura
  ("Domani alle 12:00"). Il messaggio arriva come *Preordine dal sito* e il locale lo conferma
  quando apre. Con `preordini: false` fuori orario l'ordine si prepara ma non si invia.
- DA CONFERMARE col proprietario: il Menù comprende una bibita (`menuBibita`)? Cosa c'è
  dentro i panini (oggi: insalata, pomodori, cipolle)?
- I prezzi li legge dal menu in HTML: un prezzo cambiato lì vale anche per gli ordini. Un piatto
  nuovo (copiando una riga `<li class="piatto">`) riceve il + da solo.
- Il carrello resta salvato nel telefono del cliente anche se chiude la pagina.
- Niente server né costi: funziona anche sull'anteprima GitHub Pages.

## Il French Tacos che si prepara (la firma di D'Aladin)
Scorrendo la pagina, un French Tacos disegnato si prepara da solo: piadina → carne alla griglia →
patatine → insalata e pomodoro → formaggio → salsa → si chiude a pacchetto → sulla piastra.
È pronto quando finisci di guardare il menu (pochi arrivano in fondo alla pagina): lì fa la
faccina e il bottone **Ordina il tuo** pulsa.
- **Ordina il tuo** c'è sempre (sul telefono è nella testata, accanto al tondino) e si può toccare
  in qualsiasi momento, come il disegno stesso. Con il carrello vuoto apre "Il tuo French Tacos"
  (quale, solo o Menù, bibita, salse, cosa togliere, quantità) e poi il pannello per inviarlo su
  WhatsApp; se nel carrello c'è già qualcosa, apre direttamente il pannello d'invio.
- Telefono e tablet: tondino nella testata, in alto a destra. Da 1200px: grande, di fianco al
  contenuto, con il nome del passo e una barra di avanzamento.
- Segue lo scorrimento, non un timer: se torni su, si disfa.
- È tutto disegnato in `scorrimento.js` (SVG): niente immagini né librerie, pesa pochissimo.
  Colori e forme degli ingredienti sono in cima al file; i tempi delle fasi sono nell'oggetto `T`.
- Per farsi notare: alone dorato che pulsa, fumetti a ogni passo ("Dentro le patatine!",
  "Formaggio fuso!"; i testi sono in `BATTUTE` in `scorrimento.js`) e, quando è pronto, una
  faccina che sorride e sbatte gli occhi. All'apertura dice "Scorri: lo preparo io!".
- I fumetti non si ripetono se torni su e giù. Quando aggiungi un piatto all'ordine fa un
  saltello; quando è pronto fuma.
- Chi ha chiesto al telefono meno animazioni vede gli ingredienti comparire senza movimenti.
- **Non va nel format base** per gli altri locali: è quello che rende unico questo sito.

## Riusarlo per un altro locale
`ordine.js` e `ordine.css` non sanno niente di D'Aladin. Per un altro fast food:
1. menu in HTML con la stessa struttura (`.categoria` > `.piatto` > `.nome` / `.prezzo` / `.prezzo-menu`);
2. attributi `data-ordine-*` sulle categorie dove servono scelte (vedi il commento sopra il menu);
3. blocco `LOCALE` in fondo a `index.html`: nome, sigla, numero WhatsApp, orari.
4. senza `scorrimento.js`/`.css` e senza il blocco `<div class="tacos">`: quelli sono di D'Aladin.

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
