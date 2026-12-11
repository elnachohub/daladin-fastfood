/* ORDINI DAL SITO → WhatsApp del locale. Si paga alla cassa al ritiro.

   Come funziona:
   - Legge il menu dall'HTML (righe .piatto): i prezzi stanno in UN posto
     solo. Ogni piatto con un prezzo riceve un bottone "+".
   - Le scelte si dichiarano nell'HTML, non qui:
       data-ordine-nome="French Tacos"   su .categoria: prefisso del nome;
                                         su .piatto: nome intero
       data-ordine-salsa                 su .categoria: chiede le salse di
                                         .salse-lista (fino a LOCALE.salseMax)
       data-ordine-scelta="Carne: Pollo|Manzo"     su .categoria o .piatto
       data-ordine-senza="Cipolle|Pomodori"        su .categoria: "Togli qualcosa?"
       data-ordine-bibite                su .categoria delle bibite: da lì
                                         prende la bibita del Menù e quella
                                         "in più" proposta a chi prende il piatto solo
     Se il piatto ha un prezzo "Menù", chiede anche "solo o Menù".
   - Un link con data-ordina-categoria="French Tacos" apre la scelta di
     tutta la categoria ("Quale vuoi?") e poi il pannello: è il bottone
     "Ordina il tuo" del tacos. Se nel carrello c'è già qualcosa, apre
     direttamente il pannello per inviare l'ordine.
   - L'ordine si compone in un pannello a forma di chat e parte come
     messaggio WhatsApp già scritto al numero LOCALE.whatsapp: il locale lo
     riceve sul telefono che usa già e ha il numero del cliente (niente
     ordini anonimi). Il cliente deve solo premere "Invia".
   - Fuori orario (LOCALE.preordini) si può già ordinare per la prossima
     apertura: il messaggio parte come "Preordine" e il locale lo conferma
     quando apre. Con preordini: false, fuori orario si prepara ma non si invia.

   Niente server, niente account, niente costi. Per un altro locale basta
   cambiare LOCALE in index.html e il menu in HTML. Se il browser è troppo
   vecchio non succede nulla: resta il sito normale con "Chiama". */
(function () {
  'use strict';

  var L = window.LOCALE;
  if (!L || typeof HTMLDialogElement !== 'function') return;

  var GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  var CHIAVE = 'ordine-' + L.whatsapp;
  var SALSE_MAX = L.salseMax > 0 ? L.salseMax : 1;

  /* ---------- Piccoli attrezzi ---------- */
  function centesimi(t) {
    var m = /(\d+),(\d{2})/.exec(t || '');
    return m ? Number(m[1]) * 100 + Number(m[2]) : null;
  }
  function euro(c) { return '€ ' + (c / 100).toFixed(2).replace('.', ','); }
  function hhmm(min) {
    return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
  }
  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function maiuscola(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  // Testo di un elemento senza l'asterisco "surgelato" e il bollino "vegetariano".
  function testo(el) {
    if (!el) return '';
    var c = el.cloneNode(true);
    c.querySelectorAll('.surg, .veg').forEach(function (x) { x.remove(); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function lista(v) {
    return (v || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean);
  }
  // "Carne: Pollo|Manzo" → { etichetta: "Carne", valori: ["Pollo", "Manzo"] }
  function leggiScelta(v) {
    var i = v ? v.indexOf(':') : -1;
    if (i < 0) return null;
    return { etichetta: v.slice(0, i).trim(), valori: lista(v.slice(i + 1)) };
  }
  function crea(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  /* ---------- Il menu, letto dalla pagina ---------- */
  var salse = [].map.call(document.querySelectorAll('.salse-lista li'), function (li) {
    return li.textContent.trim();
  });
  var piatti = [];
  // Bibite da proporre: una voce per gusto ("Fanta") o per piatto ("Acqua").
  var bibite = [];

  document.querySelectorAll('.categoria').forEach(function (cat) {
    var categoria = testo(cat.querySelector('h3'));
    // Una categoria "da pasto" (ha almeno un Menù): lì si propone anche da bere.
    var pasto = !!cat.querySelector('.prezzo-menu');
    var sonoBibite = cat.hasAttribute('data-ordine-bibite');
    cat.querySelectorAll('.piatto').forEach(function (li) {
      var prezzo = centesimi(testo(li.querySelector('.prezzo')));
      if (prezzo === null) return;
      var p = {
        nome: li.dataset.ordineNome ||
          [cat.dataset.ordineNome, testo(li.querySelector('.nome'))].filter(Boolean).join(' '),
        categoria: categoria,
        corto: testo(li.querySelector('.nome')),
        prezzo: prezzo,
        prezzoMenu: centesimi(testo(li.querySelector('.prezzo-menu'))),
        salsa: cat.hasAttribute('data-ordine-salsa') && salse.length > 0,
        scelta: leggiScelta(li.dataset.ordineScelta || cat.dataset.ordineScelta),
        senza: lista(li.dataset.ordineSenza || cat.dataset.ordineSenza),
        pasto: pasto
      };
      piatti.push(p);
      if (sonoBibite) {
        if (p.scelta) {
          p.scelta.valori.forEach(function (v) {
            bibite.push({ nome: v, piatto: p, dettagli: [p.scelta.etichetta.toLowerCase() + ' ' + v] });
          });
        } else {
          bibite.push({ nome: p.nome, piatto: p, dettagli: [] });
        }
      }
      var b = crea('<button class="aggiungi" type="button">+</button>');
      b.setAttribute('aria-label', 'Aggiungi ' + p.nome + ' all\'ordine');
      b.addEventListener('click', function () { apriScelta([p], p.nome, false); });
      li.appendChild(b);
    });
  });
  if (!piatti.length) return;
  document.documentElement.classList.add('ordini-attivi');

  function trova(nome) { return piatti.filter(function (p) { return p.nome === nome; })[0]; }
  function diCategoria(c) { return piatti.filter(function (p) { return p.categoria === c; }); }
  // Il bottone "Ordina il tuo" del tacos (se c'è): la sua categoria torna utile anche nel pannello.
  var firma = document.querySelector('[data-ordina-categoria]');
  firma = firma && diCategoria(firma.dataset.ordinaCategoria).length ? firma.dataset.ordinaCategoria : '';

  /* ---------- Il carrello (resta salvato nel telefono) ---------- */
  function chiaveRiga(nome, menu, det) { return [nome, menu ? 1 : 0, det.join('|')].join('#'); }

  var ordine = (function () {
    var dati;
    try { dati = JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch (e) { dati = {}; }
    // Riallinea ai prezzi di oggi: un piatto tolto dal menu sparisce anche dal carrello.
    var righe = (Array.isArray(dati.righe) ? dati.righe : []).filter(function (r) {
      var p = r && trova(r.nome);
      if (!p || (r.menu && !p.prezzoMenu) || !(r.qta > 0)) return false;
      r.prezzo = r.menu ? p.prezzoMenu : p.prezzo;
      r.dettagli = Array.isArray(r.dettagli) ? r.dettagli : [];
      return true;
    });
    return { righe: righe, nome: typeof dati.nome === 'string' ? dati.nome : '' };
  })();
  // Link WhatsApp dell'ultimo invio: resta finché il carrello non cambia.
  var inviato = null;

  function salva() {
    try { localStorage.setItem(CHIAVE, JSON.stringify(ordine)); } catch (e) { /* navigazione privata: pazienza */ }
  }
  function pezzi() { return ordine.righe.reduce(function (n, r) { return n + r.qta; }, 0); }
  function totale() { return ordine.righe.reduce(function (n, r) { return n + r.qta * r.prezzo; }, 0); }
  function dettagli(r) { return (r.menu ? ['Menù'] : []).concat(r.dettagli); }
  function cambiato() { inviato = null; salva(); disegna(); }

  function aggiungi(p, menu, det, qta) {
    var k = chiaveRiga(p.nome, menu, det);
    var r = ordine.righe.filter(function (x) { return chiaveRiga(x.nome, x.menu, x.dettagli) === k; })[0];
    if (r) r.qta += qta;
    else ordine.righe.push({ nome: p.nome, menu: menu, dettagli: det, prezzo: menu ? p.prezzoMenu : p.prezzo, qta: qta });
  }

  /* ---------- Il locale accetta ordini adesso? ----------
     Stesse fasce di "Aperto ora", ma gli ordini chiudono LOCALE.stopOrdini
     minuti prima: nessuno vuole un ordine a cucina già pulita. */
  function stato() {
    var o = L.ora(), oggi = L.fasce[o.giorno] || [];
    for (var i = 0; i < oggi.length; i++) {
      var ultimo = oggi[i][1] - L.stopOrdini;
      if (o.minuti >= oggi[i][0] && o.minuti < ultimo) return { aperto: true, minuti: o.minuti, ultimo: ultimo };
    }
    for (var d = 0; d < 8; d++) {
      var g = (o.giorno + d) % 7, fasce = L.fasce[g] || [];
      for (var j = 0; j < fasce.length; j++) {
        if (d > 0 || fasce[j][0] > o.minuti) {
          var quando = d === 0 ? 'oggi' : d === 1 ? 'domani' : GIORNI[g];
          return { aperto: false, riapre: quando + ' alle ' + hhmm(fasce[j][0]), quando: quando, fascia: fasce[j] };
        }
      }
    }
    return { aperto: false, riapre: '' };
  }
  function preordine(s) { return !s.aperto && L.preordini && !!s.fascia; }
  // Orari di ritiro ogni 15 minuti, dal primo possibile all'ultimo utile.
  // Valore = come lo legge il locale nel messaggio ("alle 19:30", "domani alle 12:00").
  function orariRitiro(s) {
    var opz = [], da, a, prefisso;
    if (s.aperto) { da = s.minuti + L.anticipo; a = s.ultimo; prefisso = ''; }
    else if (preordine(s)) { da = s.fascia[0] + L.anticipo; a = s.fascia[1] - L.stopOrdini; prefisso = s.quando + ' '; }
    else return opz;
    for (var m = Math.ceil(da / 15) * 15; m <= a; m += 15) {
      var v = prefisso + 'alle ' + hhmm(m);
      opz.push({ valore: v, testo: maiuscola(v) });
    }
    return opz;
  }

  /* ---------- Pezzi della pagina ---------- */
  var sigla = esc(L.sigla || L.nome.slice(0, 2));

  var chat = crea(
    '<dialog class="foglio chat" aria-labelledby="chat-nome">' +
      '<form class="foglio-dentro">' +
        '<header class="foglio-testa">' +
          '<span class="chat-avatar" aria-hidden="true">' + sigla + '</span>' +
          '<div><p class="chat-nome" id="chat-nome">' + esc(L.nome) + '</p><p class="chat-stato"></p></div>' +
          '<button class="chiudi" type="button" aria-label="Chiudi">×</button>' +
        '</header>' +
        '<div class="foglio-corpo chat-corpo">' +
          '<p class="bolla">Ciao! Scegli dal menu con il <b>+</b>. L\'ordine ci arriva su WhatsApp, ' +
            'lo prepariamo e lo paghi alla cassa quando passi a ritirarlo.</p>' +
          '<div class="bolla mia carrello"></div>' +
          '<div class="campi">' +
            '<label><span>Il tuo nome</span><input name="nome" autocomplete="given-name" maxlength="40" required></label>' +
            '<label><span>Ritiro</span><select name="ritiro"></select></label>' +
            '<label><span>Note <small>(se servono)</small></span><textarea name="note" rows="2" maxlength="300" ' +
              'placeholder="Es. salsa a parte, patatine ben cotte…"></textarea></label>' +
          '</div>' +
          '<div class="inviato" hidden>' +
            '<p class="bolla">Perfetto! Ora premi <b>Invia</b> su WhatsApp. L\'ordine è confermato ' +
              'quando ti rispondiamo. Paghi alla cassa.</p>' +
            '<p class="inviato-azioni"><a class="bottone" target="_blank" rel="noopener">Non si è aperto? Apri WhatsApp</a>' +
            '<button class="bottone nuovo" type="button">Nuovo ordine</button></p>' +
          '</div>' +
        '</div>' +
        '<footer class="foglio-piede">' +
          '<p class="chat-avviso"></p>' +
          '<button class="bottone primario invia" type="submit"></button>' +
        '</footer>' +
      '</form>' +
    '</dialog>'
  );
  var modulo = chat.querySelector('form');
  var carrello = chat.querySelector('.carrello');
  modulo.elements.nome.value = ordine.nome;

  var scelta = crea(
    '<dialog class="foglio scelta" aria-labelledby="scelta-titolo">' +
      '<form method="dialog" class="foglio-dentro">' +
        '<header class="foglio-testa"><h3 id="scelta-titolo"></h3>' +
          '<button class="chiudi" value="annulla" formnovalidate aria-label="Chiudi">×</button></header>' +
        '<div class="foglio-corpo scelta-corpo"></div>' +
        '<footer class="foglio-piede scelta-piede">' +
          '<div class="qta scelta-qta" role="group" aria-label="Quantità">' +
            '<button type="button" data-passo="-1" aria-label="Uno in meno">−</button>' +
            '<output aria-live="polite">1</output>' +
            '<button type="button" data-passo="1" aria-label="Uno in più">+</button>' +
          '</div>' +
          '<button class="bottone primario metti" value="ok"></button>' +
        '</footer>' +
      '</form>' +
    '</dialog>'
  );
  var sceltaModulo = scelta.querySelector('form');
  var sceltaCorpo = scelta.querySelector('.scelta-corpo');

  // Bottone fisso "Ordina e ritira" (da tablet in su; su telefono c'è la barra in basso).
  var lancia = crea(
    '<button class="chat-lancia" type="button">' +
      '<span class="chat-avatar" aria-hidden="true">' + sigla + '</span>' +
      '<span class="lancia-testo"><b>Ordina e ritira</b><small class="lancia-stato"></small></span>' +
      '<span class="conta" hidden></span>' +
    '</button>'
  );

  var avviso = crea('<div class="avviso-ordine" role="status"></div>');
  var timerAvviso;

  document.body.append(chat, scelta, lancia, avviso);

  /* ---------- Disegno del pannello ---------- */
  function disegna() {
    var s = stato(), n = pezzi(), pre = preordine(s);
    var testoStato = s.aperto ? 'Online · ordini aperti'
      : 'Offline · ' + (!s.riapre ? 'ordini chiusi' : (pre ? 'apriamo ' : 'ordini da ') + s.riapre);
    chat.querySelector('.chat-stato').textContent = testoStato;
    lancia.querySelector('.lancia-stato').textContent = testoStato;
    chat.classList.toggle('aperto', s.aperto);
    chat.classList.toggle('preordine', pre);
    lancia.classList.toggle('aperto', s.aperto);
    document.querySelectorAll('.conta').forEach(function (c) { c.textContent = n; c.hidden = n === 0; });

    // Il carrello, come un messaggio "mio" nella chat. Il focus resta sul
    // bottone +/− appena premuto anche se il contenuto viene ridisegnato.
    var f = document.activeElement, rifocus = null;
    if (f && carrello.contains(f) && f.dataset.azione) rifocus = '[data-azione="' + f.dataset.azione + '"][data-riga="' + f.dataset.riga + '"]';
    var altro = '<p class="carrello-altro">' +
      (firma ? '<button type="button" class="bottone" data-firma>+ ' + esc(firma) + '</button>' : '') +
      '<a class="bottone" href="#menu">' + (n ? '+ Altro dal menu' : 'Scegli dal menu') + '</a></p>';
    carrello.innerHTML = n === 0
      ? '<p class="vuoto">Il tuo ordine è ancora vuoto.</p>' + altro
      : '<p class="carrello-titolo">Il mio ordine</p><ul>' + ordine.righe.map(function (r, i) {
          var d = dettagli(r);
          return '<li class="riga"><div><span class="riga-nome">' + esc(r.nome) + '</span>' +
            (d.length ? '<span class="riga-det">' + esc(d.join(' · ')) + '</span>' : '') + '</div>' +
            '<span class="riga-prezzo">' + euro(r.qta * r.prezzo) + '</span>' +
            '<div class="qta">' +
              '<button type="button" data-azione="meno" data-riga="' + i + '" aria-label="Togli un ' + esc(r.nome) + '">−</button>' +
              '<span>' + r.qta + '</span>' +
              '<button type="button" data-azione="piu" data-riga="' + i + '" aria-label="Aggiungi un ' + esc(r.nome) + '">+</button>' +
            '</div></li>';
        }).join('') + '</ul><p class="carrello-totale"><span>Totale</span><b>' + euro(totale()) + '</b></p>' + altro;
    if (rifocus) {
      var b = carrello.querySelector(rifocus) || carrello.querySelector('[data-azione]');
      if (b) b.focus();
    }

    // Orari di ritiro: tiene la scelta fatta, se è ancora valida.
    var sel = modulo.elements.ritiro, prima = sel.value, opz = orariRitiro(s);
    sel.innerHTML = (s.aperto ? '<option value="">Prima possibile</option>' : '') + opz.map(function (o) {
      return '<option value="' + esc(o.valore) + '">' + esc(o.testo) + '</option>';
    }).join('');
    if (opz.some(function (o) { return o.valore === prima; })) sel.value = prima;
    sel.disabled = !s.aperto && !pre;

    var invia = chat.querySelector('.invia');
    invia.disabled = (!s.aperto && !pre) || n === 0;
    invia.textContent = (pre ? 'Preordina' : 'Invia') + ' su WhatsApp · ' + euro(totale());
    chat.querySelector('.chat-avviso').textContent = pre
      ? 'Siamo chiusi: è un preordine per ' + s.quando + '. Ti confermiamo su WhatsApp appena apriamo.'
      : !s.aperto
        ? 'Siamo chiusi: prepara pure l\'ordine, lo potrai inviare ' + (s.riapre ? 'da ' + s.riapre : 'quando riapriamo') + '.'
        : n === 0 ? 'Aggiungi almeno un piatto dal menu.' : 'Paghi alla cassa quando ritiri.';

    var box = chat.querySelector('.inviato');
    box.hidden = !inviato;
    if (inviato) box.querySelector('a').href = inviato;
  }

  function avvisa(t) {
    avviso.innerHTML = '<span>' + esc(t) + '</span><button type="button">Vedi ordine</button>';
    avviso.classList.add('visibile');
    clearTimeout(timerAvviso);
    timerAvviso = setTimeout(function () { avviso.classList.remove('visibile'); }, 3500);
  }

  function apriChat() {
    avviso.classList.remove('visibile');
    disegna();
    if (!chat.open) chat.showModal();
  }

  /* ---------- Scelte del piatto ----------
     Un solo foglio per tutto: "Quale vuoi?" (solo da "Ordina il tuo"),
     solo/Menù, bibita del Menù, carne o gusto, salse (anche più di una),
     "Togli qualcosa?", da bere in più, quantità. Si ridisegna quando
     cambiano piatto o formato, perché cambiano le domande. */
  var sc = null; // la scelta in corso

  function chip(tipo, nome, valore, etichetta, attivo, extra) {
    return '<label class="chip' + (extra && extra.classe ? ' ' + extra.classe : '') + '">' +
      '<input type="' + tipo + '" name="' + nome + '" value="' + esc(valore) + '"' +
      (tipo === 'radio' && !(extra && extra.facoltativo) ? ' required' : '') + (attivo ? ' checked' : '') + '>' +
      esc(etichetta) + '</label>';
  }
  function gruppo(legenda, nota, contenuto, classe) {
    return '<fieldset class="scelte' + (classe ? ' ' + classe : '') + '"><legend>' + esc(legenda) + '</legend>' +
      (nota ? '<p class="scelta-nota">' + esc(nota) + '</p>' : '') + contenuto + '</fieldset>';
  }
  function prezziUguali(v) { return v.every(function (x) { return x === v[0]; }); }

  function corpoScelta() {
    var p = sc.piatto || sc.alternative[0], html = '';
    var menu = sc.formato === 'menu' && p.prezzoMenu;
    var bibitaMenu = menu && L.menuBibita && bibite.length > 0;
    var bibitaExtra = !menu && p.pasto && bibite.length > 0;

    if (sc.alternative.length > 1) {
      var uguali = prezziUguali(sc.alternative.map(function (a) { return a.prezzo; }));
      html += gruppo('Quale vuoi?', '', sc.alternative.map(function (a, i) {
        return chip('radio', 'quale', i, a.corto + (uguali ? '' : ' · ' + euro(a.prezzo)), sc.piatto === a);
      }).join(''));
    }
    if (p.prezzoMenu) {
      html += gruppo('Come lo vuoi?', L.menuInclude ? 'Il Menù comprende ' + L.menuInclude + '.' : '',
        chip('radio', 'formato', 'solo', 'Solo · ' + euro(p.prezzo), sc.formato !== 'menu') +
        chip('radio', 'formato', 'menu', 'Menù · ' + euro(p.prezzoMenu), sc.formato === 'menu'));
    }
    if (bibitaMenu) {
      html += gruppo('Bibita del Menù', '', bibite.map(function (b, i) {
        return chip('radio', 'bibita', i, b.nome, sc.bibita === i);
      }).join(''));
    }
    if (p.scelta) {
      html += gruppo(p.scelta.etichetta, '', p.scelta.valori.map(function (v) {
        return chip('radio', 'scelta', v, v, sc.scelta === v);
      }).join(''));
    }
    if (p.salsa) {
      html += gruppo(SALSE_MAX > 1 ? 'Salse' : 'Salsa',
        (SALSE_MAX > 1 ? 'Puoi sceglierne fino a ' + SALSE_MAX + '.' : 'Una a scelta.') + ' Nessuna = senza salsa.',
        salse.map(function (x) { return chip('checkbox', 'salse', x, x, sc.salse.indexOf(x) >= 0); }).join(''));
    }
    if (p.senza.length) {
      html += gruppo('Togli qualcosa?', 'Tocca quello che non vuoi.', p.senza.map(function (x) {
        return chip('checkbox', 'senza', x, x, sc.senza.indexOf(x) >= 0, { classe: 'togli' });
      }).join(''));
    }
    if (bibitaExtra) {
      var prezzi = bibite.map(function (b) { return b.piatto.prezzo; }), stesso = prezziUguali(prezzi);
      html += gruppo('Ci aggiungi da bere?', stesso ? '+ ' + euro(prezzi[0]) : '',
        chip('radio', 'extra', '', 'No, grazie', sc.extra === null, { facoltativo: true }) +
        bibite.map(function (b, i) {
          return chip('radio', 'extra', i, b.nome + (stesso ? '' : ' · ' + euro(b.piatto.prezzo)), sc.extra === i, { facoltativo: true });
        }).join(''), 'da-bere');
    }
    return html;
  }

  // Cosa finisce davvero nel carrello con le scelte di adesso.
  function calcolaScelta() {
    var p = sc.piatto || sc.alternative[0];
    var menu = sc.formato === 'menu' && !!p.prezzoMenu;
    var det = [];
    if (menu && L.menuBibita && sc.bibita !== null && bibite[sc.bibita]) det.push('bibita ' + bibite[sc.bibita].nome);
    if (p.scelta && sc.scelta) det.push(p.scelta.etichetta.toLowerCase() + ' ' + sc.scelta);
    if (p.salsa) {
      var ss = salse.filter(function (x) { return sc.salse.indexOf(x) >= 0; });
      det.push(!ss.length ? 'senza salsa' : (ss.length > 1 ? 'salse ' : 'salsa ') + ss.join(' + '));
    }
    var tolti = p.senza.filter(function (x) { return sc.senza.indexOf(x) >= 0; });
    if (tolti.length) det.push('senza ' + tolti.map(function (x) { return x.toLowerCase(); }).join(', '));
    var extra = !menu && p.pasto && sc.extra !== null ? bibite[sc.extra] : null;
    var unita = (menu ? p.prezzoMenu : p.prezzo) + (extra ? extra.piatto.prezzo : 0);
    return { piatto: p, menu: menu, det: det, extra: extra, unita: unita };
  }

  function aggiornaScelta() {
    var c = calcolaScelta();
    scelta.querySelector('.scelta-qta output').textContent = sc.qta;
    scelta.querySelector('[data-passo="-1"]').disabled = sc.qta <= 1;
    // Prezzo vero solo quando il piatto è scelto (o se costano tutti uguale).
    var certo = sc.piatto || prezziUguali(sc.alternative.map(function (a) { return a.prezzo; }));
    scelta.querySelector('.metti').textContent = 'Aggiungi' + (sc.qta > 1 ? ' ' + sc.qta : '') +
      (certo ? ' · ' + euro(c.unita * sc.qta) : '');
    // Salse: arrivato al massimo, le altre si spengono finché non ne togli una.
    var pieno = sc.salse.length >= SALSE_MAX;
    sceltaCorpo.querySelectorAll('input[name="salse"]').forEach(function (i) { i.disabled = pieno && !i.checked; });
  }

  function disegnaScelta() {
    var f = document.activeElement, fuoco = null;
    if (f && sceltaCorpo.contains(f) && f.name) fuoco = 'input[name="' + f.name + '"][value="' + f.value + '"]';
    sceltaCorpo.innerHTML = corpoScelta();
    aggiornaScelta();
    var i = fuoco && sceltaCorpo.querySelector(fuoco);
    if (i) i.focus();
  }

  // alternative: i piatti tra cui scegliere (uno solo per il "+", tutta la
  // categoria per "Ordina il tuo"). poiChat: dopo l'aggiunta apre il pannello.
  function apriScelta(alternative, titolo, poiChat) {
    var p = alternative[0];
    var semplice = alternative.length === 1 && !p.prezzoMenu && !p.salsa && !p.scelta && !p.senza.length && !p.pasto;
    sc = {
      alternative: alternative, piatto: alternative.length === 1 ? p : null,
      formato: 'solo', bibita: null, scelta: '', salse: [], senza: [], extra: null, qta: 1, poiChat: poiChat
    };
    if (semplice) { metti(); return; }
    scelta.querySelector('h3').textContent = titolo;
    disegnaScelta();
    sceltaCorpo.scrollTop = 0;
    scelta.returnValue = '';
    scelta.showModal();
  }

  function metti() {
    var c = calcolaScelta();
    aggiungi(c.piatto, c.menu, c.det, sc.qta);
    if (c.extra) aggiungi(c.extra.piatto, false, c.extra.dettagli, sc.qta);
    cambiato();
    if (sc.poiChat) { apriChat(); return; }
    avvisa('Aggiunto: ' + (sc.qta > 1 ? sc.qta + '× ' : '') + c.piatto.nome + (c.menu ? ' (Menù)' : '') +
      (c.extra ? ' + ' + c.extra.nome : ''));
  }

  sceltaModulo.addEventListener('change', function (e) {
    var i = e.target, n = i.name;
    if (n === 'quale') sc.piatto = sc.alternative[Number(i.value)];
    else if (n === 'formato') { sc.formato = i.value; if (i.value !== 'menu') sc.bibita = null; else sc.extra = null; }
    else if (n === 'bibita') sc.bibita = Number(i.value);
    else if (n === 'extra') sc.extra = i.value === '' ? null : Number(i.value);
    else if (n === 'scelta') sc.scelta = i.value;
    else if (n === 'salse' || n === 'senza') {
      sc[n] = [].filter.call(sceltaCorpo.querySelectorAll('input[name="' + n + '"]:checked'), Boolean)
        .map(function (x) { return x.value; });
    }
    // Cambiano le domande (un altro piatto, Solo ↔ Menù): si ridisegna.
    if (n === 'quale' || n === 'formato') disegnaScelta();
    else aggiornaScelta();
  });
  scelta.querySelector('.scelta-qta').addEventListener('click', function (e) {
    var b = e.target.closest('[data-passo]');
    if (!b) return;
    sc.qta = Math.min(20, Math.max(1, sc.qta + Number(b.dataset.passo)));
    aggiornaScelta();
  });
  scelta.addEventListener('close', function () {
    if (scelta.returnValue === 'ok' && sc) metti();
  });

  /* ---------- Invio su WhatsApp ---------- */
  modulo.addEventListener('submit', function (e) {
    e.preventDefault();
    var s = stato(), pre = preordine(s), f = modulo.elements;
    if ((!s.aperto && !pre) || !ordine.righe.length) { disegna(); return; }
    var nome = f.nome.value.trim(), note = f.note.value.trim();
    if (!nome) { f.nome.value = ''; f.nome.reportValidity(); return; }
    ordine.nome = nome;
    salva();

    var msg = [pre ? '*Preordine dal sito*' : '*Nuovo ordine dal sito*', '']
      .concat(ordine.righe.map(function (r) {
        var d = dettagli(r);
        return r.qta + '× ' + r.nome + (d.length ? ' (' + d.join(', ') + ')' : '') + ' — ' + euro(r.qta * r.prezzo);
      }))
      .concat([
        '',
        '*Totale: ' + euro(totale()) + '*',
        'Ritiro: ' + (f.ritiro.value || 'prima possibile'),
        'Nome: ' + nome
      ])
      .concat(note ? ['Note: ' + note] : [])
      .concat(['', 'Pago alla cassa al ritiro.'])
      .join('\n');

    inviato = 'https://wa.me/' + L.whatsapp + '?text=' + encodeURIComponent(msg);
    window.open(inviato, '_blank', 'noopener');
    disegna();
    chat.querySelector('.inviato').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });

  /* ---------- Clic ---------- */
  function ordinaCategoria(c, poiChat) {
    var alt = diCategoria(c);
    if (alt.length) apriScelta(alt, 'Il tuo ' + c, poiChat);
  }
  carrello.addEventListener('click', function (e) {
    if (e.target.closest('[data-firma]')) { ordinaCategoria(firma, true); return; }
    var b = e.target.closest('[data-azione]');
    if (!b) return;
    var r = ordine.righe[Number(b.dataset.riga)];
    if (!r) return;
    r.qta += b.dataset.azione === 'piu' ? 1 : -1;
    if (r.qta <= 0) ordine.righe.splice(ordine.righe.indexOf(r), 1);
    cambiato();
  });
  chat.querySelector('.nuovo').addEventListener('click', function () {
    ordine.righe = [];
    modulo.elements.note.value = '';
    cambiato();
    chat.querySelector('.foglio-corpo').scrollTop = 0;
  });
  chat.querySelector('.chiudi').addEventListener('click', function () { chat.close(); });
  chat.addEventListener('click', function (e) {
    // "Scegli dal menu" porta alla sezione: prima si chiude il pannello.
    if (e.target.closest('a[href^="#"]')) chat.close();
  });
  // Tocco fuori dal pannello = chiudi (il pannello riempie tutto il <dialog>).
  [chat, scelta].forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  });
  avviso.addEventListener('click', function (e) { if (e.target.closest('button')) apriChat(); });
  lancia.addEventListener('click', apriChat);

  // Tutto ciò che ha data-apri-ordine apre il pannello (senza JavaScript resta un link normale).
  document.querySelectorAll('[data-apri-ordine]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); apriChat(); });
  });
  // "Ordina il tuo": con il carrello vuoto si sceglie il piatto, altrimenti si va a inviare.
  document.querySelectorAll('[data-ordina-categoria]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (pezzi() > 0) apriChat();
      else ordinaCategoria(a.dataset.ordinaCategoria, true);
    });
  });
  document.querySelectorAll('[data-conta]').forEach(function (a) {
    a.appendChild(crea('<span class="conta" hidden></span>'));
  });

  disegna();
  // Ogni minuto ricontrolla l'orario: alle 14:15 gli ordini si chiudono da soli.
  setInterval(disegna, 60000);
})();
