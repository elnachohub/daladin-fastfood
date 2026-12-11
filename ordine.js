/* ORDINI DAL SITO → WhatsApp del locale. Si paga alla cassa al ritiro.

   Come funziona:
   - Legge il menu dall'HTML (righe .piatto): i prezzi stanno in UN posto
     solo. Ogni piatto con un prezzo riceve un bottone "+".
   - Le scelte si dichiarano nell'HTML, non qui:
       data-ordine-nome="French Tacos"   su .categoria: prefisso del nome;
                                         su .piatto: nome intero
       data-ordine-salsa                 su .categoria: chiede una salsa di .salse-lista
       data-ordine-scelta="Carne: Pollo|Manzo"   su .categoria o .piatto
     Se il piatto ha un prezzo "Menù", chiede anche "solo o Menù".
   - L'ordine si compone in un pannello a forma di chat e parte come
     messaggio WhatsApp già scritto al numero LOCALE.whatsapp: il locale lo
     riceve sul telefono che usa già e ha il numero del cliente (niente
     ordini anonimi). Il cliente deve solo premere "Invia".
   - Fuori orario l'ordine si prepara ma non si invia.

   Niente server, niente account, niente costi. Per un altro locale basta
   cambiare LOCALE in index.html e il menu in HTML. Se il browser è troppo
   vecchio non succede nulla: resta il sito normale con "Chiama". */
(function () {
  'use strict';

  var L = window.LOCALE;
  if (!L || typeof HTMLDialogElement !== 'function') return;

  var GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  var CHIAVE = 'ordine-' + L.whatsapp;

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
  // Testo di un elemento senza l'asterisco "surgelato" e il bollino "vegetariano".
  function testo(el) {
    if (!el) return '';
    var c = el.cloneNode(true);
    c.querySelectorAll('.surg, .veg').forEach(function (x) { x.remove(); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  // "Carne: Pollo|Manzo" → { etichetta: "Carne", valori: ["Pollo", "Manzo"] }
  function leggiScelta(v) {
    var i = v ? v.indexOf(':') : -1;
    if (i < 0) return null;
    return {
      etichetta: v.slice(0, i).trim(),
      valori: v.slice(i + 1).split('|').map(function (x) { return x.trim(); }).filter(Boolean)
    };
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

  document.querySelectorAll('.categoria').forEach(function (cat) {
    cat.querySelectorAll('.piatto').forEach(function (li) {
      var prezzo = centesimi(testo(li.querySelector('.prezzo')));
      if (prezzo === null) return;
      var p = {
        nome: li.dataset.ordineNome ||
          [cat.dataset.ordineNome, testo(li.querySelector('.nome'))].filter(Boolean).join(' '),
        prezzo: prezzo,
        prezzoMenu: centesimi(testo(li.querySelector('.prezzo-menu'))),
        salsa: cat.hasAttribute('data-ordine-salsa') && salse.length > 0,
        scelta: leggiScelta(li.dataset.ordineScelta || cat.dataset.ordineScelta)
      };
      piatti.push(p);
      var b = crea('<button class="aggiungi" type="button">+</button>');
      b.setAttribute('aria-label', 'Aggiungi ' + p.nome + ' all\'ordine');
      b.addEventListener('click', function () { apriScelta(p); });
      li.appendChild(b);
    });
  });
  if (!piatti.length) return;
  document.documentElement.classList.add('ordini-attivi');

  /* ---------- Il carrello (resta salvato nel telefono) ---------- */
  function trova(nome) { return piatti.filter(function (p) { return p.nome === nome; })[0]; }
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

  function aggiungi(p, menu, det) {
    var k = chiaveRiga(p.nome, menu, det);
    var r = ordine.righe.filter(function (x) { return chiaveRiga(x.nome, x.menu, x.dettagli) === k; })[0];
    if (r) r.qta++;
    else ordine.righe.push({ nome: p.nome, menu: menu, dettagli: det, prezzo: menu ? p.prezzoMenu : p.prezzo, qta: 1 });
    cambiato();
    avvisa('Aggiunto: ' + p.nome + (menu ? ' (Menù)' : ''));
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
          return { aperto: false, riapre: quando + ' alle ' + hhmm(fasce[j][0]) };
        }
      }
    }
    return { aperto: false, riapre: '' };
  }
  // Orari di ritiro ogni 15 minuti, dal primo possibile all'ultimo utile.
  function orariRitiro(s) {
    var lista = [];
    for (var m = Math.ceil((s.minuti + L.anticipo) / 15) * 15; m <= s.ultimo; m += 15) lista.push(hhmm(m));
    return lista;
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
              'placeholder="Es. senza cipolla, salsa a parte…"></textarea></label>' +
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
        '<footer class="foglio-piede"><button class="bottone primario" value="ok"></button></footer>' +
      '</form>' +
    '</dialog>'
  );
  var sceltaModulo = scelta.querySelector('form');
  var sceltaPiatto = null;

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

  /* ---------- Disegno ---------- */
  function disegna() {
    var s = stato(), n = pezzi();
    var testoStato = s.aperto ? 'Online · ordini aperti'
      : 'Offline · ' + (s.riapre ? 'ordini da ' + s.riapre : 'ordini chiusi');
    chat.querySelector('.chat-stato').textContent = testoStato;
    lancia.querySelector('.lancia-stato').textContent = testoStato;
    chat.classList.toggle('aperto', s.aperto);
    lancia.classList.toggle('aperto', s.aperto);
    document.querySelectorAll('.conta').forEach(function (c) { c.textContent = n; c.hidden = n === 0; });

    // Il carrello, come un messaggio "mio" nella chat. Il focus resta sul
    // bottone +/− appena premuto anche se il contenuto viene ridisegnato.
    var f = document.activeElement, rifocus = null;
    if (f && carrello.contains(f) && f.dataset.azione) rifocus = '[data-azione="' + f.dataset.azione + '"][data-riga="' + f.dataset.riga + '"]';
    carrello.innerHTML = n === 0
      ? '<p class="vuoto">Il tuo ordine è ancora vuoto.</p><a class="bottone" href="#menu">Scegli dal menu</a>'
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
        }).join('') + '</ul><p class="carrello-totale"><span>Totale</span><b>' + euro(totale()) + '</b></p>';
    if (rifocus) {
      var b = carrello.querySelector(rifocus) || carrello.querySelector('[data-azione]');
      if (b) b.focus();
    }

    // Orari di ritiro: tiene la scelta fatta, se è ancora valida.
    var sel = modulo.elements.ritiro, prima = sel.value, opz = s.aperto ? orariRitiro(s) : [];
    sel.innerHTML = '<option value="">Prima possibile</option>' + opz.map(function (o) {
      return '<option value="' + o + '">Alle ' + o + '</option>';
    }).join('');
    sel.value = opz.indexOf(prima) >= 0 ? prima : '';

    var invia = chat.querySelector('.invia');
    invia.disabled = !s.aperto || n === 0;
    invia.textContent = 'Invia su WhatsApp · ' + euro(totale());
    chat.querySelector('.chat-avviso').textContent = !s.aperto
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

  /* ---------- Scelte del piatto (solo/Menù, salsa, carne…) ---------- */
  function gruppo(nome, legenda, opzioni, nota) {
    return '<fieldset class="scelte"><legend>' + esc(legenda) + '</legend>' +
      (nota ? '<p class="scelta-nota">' + esc(nota) + '</p>' : '') +
      opzioni.map(function (o) {
        return '<label class="chip"><input type="radio" name="' + nome + '" value="' + esc(o[0]) + '" required' +
          (o[2] ? ' checked' : '') + '>' + esc(o[1]) + '</label>';
      }).join('') + '</fieldset>';
  }

  function apriScelta(p) {
    if (!p.prezzoMenu && !p.salsa && !p.scelta) { aggiungi(p, false, []); return; }
    sceltaPiatto = p;
    var html = '';
    if (p.prezzoMenu) {
      html += gruppo('formato', 'Come lo vuoi?', [
        ['solo', 'Solo · ' + euro(p.prezzo), true],
        ['menu', 'Menù · ' + euro(p.prezzoMenu)]
      ], L.menuInclude ? 'Il Menù comprende ' + L.menuInclude + '.' : '');
    }
    if (p.salsa) html += gruppo('salsa', 'Salsa', salse.map(function (x) { return [x, x]; }));
    if (p.scelta) html += gruppo('scelta', p.scelta.etichetta, p.scelta.valori.map(function (x) { return [x, x]; }));
    scelta.querySelector('h3').textContent = p.nome;
    scelta.querySelector('.scelta-corpo').innerHTML = html;
    prezzoScelta();
    scelta.returnValue = '';
    scelta.showModal();
  }

  function valore(nome) {
    var i = sceltaModulo.querySelector('input[name="' + nome + '"]:checked');
    return i ? i.value : '';
  }
  function prezzoScelta() {
    var p = sceltaPiatto, menu = valore('formato') === 'menu';
    scelta.querySelector('.foglio-piede .bottone').textContent =
      'Aggiungi · ' + euro(menu ? p.prezzoMenu : p.prezzo);
  }

  sceltaModulo.addEventListener('change', prezzoScelta);
  scelta.addEventListener('close', function () {
    if (scelta.returnValue !== 'ok' || !sceltaPiatto) return;
    var p = sceltaPiatto, det = [];
    if (p.salsa) det.push('salsa ' + valore('salsa'));
    if (p.scelta) det.push(p.scelta.etichetta.toLowerCase() + ' ' + valore('scelta'));
    aggiungi(p, valore('formato') === 'menu', det);
  });

  /* ---------- Invio su WhatsApp ---------- */
  modulo.addEventListener('submit', function (e) {
    e.preventDefault();
    var s = stato(), f = modulo.elements;
    if (!s.aperto || !ordine.righe.length) { disegna(); return; }
    var nome = f.nome.value.trim(), note = f.note.value.trim();
    if (!nome) { f.nome.value = ''; f.nome.reportValidity(); return; }
    ordine.nome = nome;
    salva();

    var msg = ['*Nuovo ordine dal sito*', '']
      .concat(ordine.righe.map(function (r) {
        var d = dettagli(r);
        return r.qta + '× ' + r.nome + (d.length ? ' (' + d.join(', ') + ')' : '') + ' — ' + euro(r.qta * r.prezzo);
      }))
      .concat([
        '',
        '*Totale: ' + euro(totale()) + '*',
        'Ritiro: ' + (f.ritiro.value ? 'alle ' + f.ritiro.value : 'prima possibile'),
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
  carrello.addEventListener('click', function (e) {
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
    if (a.hasAttribute('data-conta')) a.appendChild(crea('<span class="conta" hidden></span>'));
  });

  disegna();
  // Ogni minuto ricontrolla l'orario: alle 14:15 gli ordini si chiudono da soli.
  setInterval(disegna, 60000);
})();
