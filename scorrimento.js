/* EFFETTI A SCORRIMENTO — solo per D'Aladin. Il format base per altri
   locali non li ha: è la parte che rende questo sito unico.

   1. IL FRENCH TACOS CHE SI PREPARA. Un disegno (SVG fatto qui sotto,
      niente immagini da scaricare) che segue lo scorrimento della pagina:
      in cima c'è solo la piadina; scendendo arrivano carne, patatine,
      insalata e pomodoro, formaggio e salsa; poi la piadina si chiude a
      pacchetto e va sulla piastra. È pronto quando hai visto tutto il menu
      (pochi arrivano in fondo alla pagina, e chi ha appena letto il menu è
      pronto a ordinare): lì diventa il bottone "Ordina il tuo".
      Segue lo scorrimento, non un timer: se torni su, si disfa.
      Su telefono è un tondino nella testata; da 1200px in su sta di fianco.
      Per farsi notare: alone dorato, fumetti a ogni passo ("Dentro le
      patatine!") e, quando è pronto, una faccina che sorride e sbatte gli occhi.
   2. LE SEZIONI COMPAIONO con una leggera salita quando entrano nello schermo.

   Chi ha chiesto al telefono meno animazioni vede gli ingredienti comparire
   senza movimenti e le sezioni già al loro posto. */
(function () {
  'use strict';

  var calma = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= 2. Sezioni che compaiono ================= */
  (function () {
    if (calma || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (voci) {
      var n = 0;
      voci.forEach(function (v) {
        if (!v.isIntersecting) return;
        // Quelle che entrano insieme arrivano una dopo l'altra.
        v.target.style.transitionDelay = (n++ * 80) + 'ms';
        v.target.classList.add('visto');
        io.unobserve(v.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    // Solo ciò che è ancora sotto lo schermo: quello già visibile non deve
    // sparire e ricomparire.
    document.querySelectorAll(
      '.forza li, .sezione > h2, .categoria, .galleria img, .recensioni blockquote, .riquadro, .ordina .azioni, .ordina h3'
    ).forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight) {
        el.classList.add('rivela');
        io.observe(el);
      }
    });
  })();

  /* ================= 1. Il French Tacos ================= */
  var box = document.getElementById('tacos');
  // Il tacos è pronto quando la fine del menu entra nello schermo.
  var menu = document.getElementById('menu');
  if (!box || !menu || !window.requestAnimationFrame) return;

  /* ---------- Attrezzi ---------- */
  // Numeri "a caso" ma sempre uguali: il tacos è identico a ogni visita.
  var seme = 11;
  function caso() { seme = seme * 16807 % 2147483647; return (seme - 1) / 2147483646; }
  function tra(a, b) { return a + (b - a) * caso(); }
  // Punti sparsi a girasole dentro un cerchio: riempiono senza ammucchiarsi.
  function sparsi(n, r, giro) {
    var p = [];
    for (var i = 0; i < n; i++) {
      var d = r * Math.sqrt((i + 0.6) / n), a = i * 2.39996 + giro;
      p.push([d * Math.cos(a) + tra(-2.5, 2.5), d * Math.sin(a) * 0.9 + tra(-2.5, 2.5)]);
    }
    return p;
  }
  function prog(p, a, b) { return p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a); }
  function morbido(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  // Arriva, va un filo oltre e torna: l'ingrediente "atterra".
  function atterra(t) { var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function n2(x) { return Math.round(x * 100) / 100; }

  /* ---------- Tempi: a che punto dello scorrimento (0 = in cima, 1 = fine del menu) ---------- */
  var T = {
    carne: [0.05, 0.2], patatine: [0.2, 0.34], verdure: [0.34, 0.48],
    formaggio: [0.48, 0.6], salsa: [0.6, 0.7],
    su: [0.7, 0.77], giu: [0.73, 0.8], sx: [0.8, 0.86], dx: [0.83, 0.89],
    piastra: [0.89, 1]
  };
  var PASSI = [
    [0, 'La piadina'], [T.carne[0], 'Carne alla griglia, km 0'], [T.patatine[0], 'Le patatine'],
    [T.verdure[0], 'Insalata e pomodoro'], [T.formaggio[0], 'Il formaggio'], [T.salsa[0], 'La salsa'],
    [T.su[0], 'Si chiude'], [T.piastra[0], 'Sulla piastra']
  ];

  /* ---------- Gli ingredienti (visti dall'alto, dentro il centro della piadina) ---------- */
  var pezzi = [];
  function metti(gruppo, punti, forma, kMin, kMax) {
    punti.forEach(function (pt) {
      pezzi.push({
        gruppo: gruppo, x: n2(pt[0]), y: n2(pt[1]), rot: n2(tra(0, 360)), k: tra(kMin, kMax),
        forma: typeof forma === 'function' ? forma() : forma
      });
    });
  }
  var CARNE = ['#b8692f', '#a65a26', '#c47a3a'];
  metti('carne', sparsi(9, 33, 0.4), function () {
    return '<rect x="-8" y="-5" width="16" height="10" rx="4.5" fill="' + CARNE[Math.floor(tra(0, 2.99))] + '"/>' +
      '<path d="M-4-4.5-1.5 4.5M1.5-4.5 4 4.5" stroke="#6e3412" stroke-width="1.5" stroke-linecap="round" opacity=".65"/>';
  }, 0.95, 1.15);
  metti('patatine', sparsi(11, 31, 1.3),
    '<rect x="-2" y="-12" width="4" height="24" rx="1.8" fill="#f4c752" stroke="#d6982a" stroke-width=".8"/>', 0.8, 1.05);
  metti('verdure', sparsi(6, 32, 2.1),
    '<path d="M0-8C6-8 9-3 8 2 7 7 2 9-2 8-7 7-9 2-8-2-7-6-4-8 0-8Z" fill="#7fc05c" stroke="#5a9a3c" stroke-width=".8"/>' +
    '<path d="M-5 5 4-5" stroke="#5a9a3c" stroke-width=".8" stroke-linecap="round"/>', 0.9, 1.2);
  metti('verdure', sparsi(4, 24, 0.9),
    '<circle r="6.5" fill="#df4636"/><circle r="4.7" fill="#f2765d"/>' +
    '<circle cx="-1.8" cy="-1" r=".9" fill="#ffe1b5"/><circle cx="1.6" cy="1.2" r=".9" fill="#ffe1b5"/>' +
    '<circle cx="1.4" cy="-1.9" r=".9" fill="#ffe1b5"/>', 0.95, 1.1);

  // Formaggio e salsa sono "filetti" che si disegnano mentre scorri.
  var filetti = [
    { gruppo: 'formaggio', d: 'M-34-16C-24-30-14-2-2-16S20-28 34-12', colore: '#f7da7e', largo: 6.5, luce: true },
    { gruppo: 'formaggio', d: 'M-32 12C-20-2-8 24 6 10S26 0 33 16', colore: '#f7da7e', largo: 6.5, luce: true },
    { gruppo: 'salsa', d: 'M-36-4q6-16 12 0t12 0 12 0 12 0 12 0 12 0', colore: '#d8452b', largo: 2.8 },
    { gruppo: 'salsa', d: 'M-30 22q5-14 10 0t10 0 10 0 10 0 10 0 10 0', colore: '#d8452b', largo: 2.8 }
  ];

  /* ---------- Il disegno ---------- */
  var macchie = '';
  for (var i = 0; i < 16; i++) {
    var a = tra(0, 6.28), d = Math.sqrt(tra(0.02, 1)) * 90;
    macchie += '<ellipse cx="' + n2(d * Math.cos(a)) + '" cy="' + n2(d * Math.sin(a)) + '" rx="' + n2(tra(2, 5)) +
      '" ry="' + n2(tra(1.4, 3.4)) + '" transform="rotate(' + n2(tra(0, 180)) + ' ' + n2(d * Math.cos(a)) + ' ' +
      n2(d * Math.sin(a)) + ')" fill="#c98f4c" opacity="' + n2(tra(0.25, 0.5)) + '"/>';
  }
  var ripieno = pezzi.map(function (pz) {
    return '<g class="tg-pz" opacity="0" transform="translate(' + pz.x + ' ' + pz.y + ')">' + pz.forma + '</g>';
  }).join('') + filetti.map(function (f) {
    var tratto = ' fill="none" stroke-linecap="round" stroke-linejoin="round"';
    return '<g class="tg-fl" opacity="0"><path d="' + f.d + '" stroke="' + f.colore + '" stroke-width="' + f.largo + '"' + tratto + '/>' +
      (f.luce ? '<path d="' + f.d + '" transform="translate(-.6 -1.2)" stroke="#fff3c8" stroke-width="1.8" opacity=".8"' + tratto + '/>' : '') +
      '</g>';
  }).join('');
  // Segni della piastra: diagonali, si "stampano" una dopo l'altra.
  var righe = '';
  for (var c = -84; c <= 84; c += 14) {
    righe += '<path class="tg-riga" d="M' + (c - 60) + '-60L' + (c + 60) + ' 60" stroke="#5a2e10" stroke-width="3.2" stroke-linecap="round" opacity=".5"/>';
  }
  // Sagoma della piadina dopo la prima piega (sopra e sotto già chiusi).
  var BOTTE = 'M-86.6-50H86.6A100 100 0 0 1 86.6 50H-86.6A100 100 0 0 1-86.6-50Z';
  var BUIO = 'fill="#3b200c" opacity="0" class="tg-buio"';

  box.querySelector('.tacos-disegno').innerHTML =
    '<svg viewBox="-125 -125 250 250" focusable="false">' +
      '<defs>' +
        '<radialGradient id="tg-pasta"><stop offset="0" stop-color="#f6e2b6"/><stop offset=".72" stop-color="#efd09a"/><stop offset="1" stop-color="#e2b673"/></radialGradient>' +
        '<filter id="tg-ombra" x="-30%" y="-30%" width="160%" height="160%">' +
          '<feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feOffset dy="4"/>' +
          '<feComponentTransfer><feFuncA type="linear" slope=".45"/></feComponentTransfer>' +
          '<feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>' +
        '</filter>' +
        // Le zone si sovrappongono di mezzo punto: niente righine dove si toccano.
        '<clipPath id="tg-c-banda"><rect x="-130" y="-50.5" width="260" height="101"/></clipPath>' +
        '<clipPath id="tg-c-su"><rect x="-130" y="-130" width="260" height="80.5"/></clipPath>' +
        '<clipPath id="tg-c-giu"><rect x="-130" y="49.5" width="260" height="80.5"/></clipPath>' +
        '<clipPath id="tg-c-centro"><rect x="-50.5" y="-130" width="101" height="260"/></clipPath>' +
        '<clipPath id="tg-c-sx"><rect x="-130" y="-130" width="80.5" height="260"/></clipPath>' +
        '<clipPath id="tg-c-dx"><rect x="49.5" y="-130" width="80.5" height="260"/></clipPath>' +
        '<clipPath id="tg-c-fine"><rect id="tg-fine" x="-130" y="-130" width="260" height="260"/></clipPath>' +
        '<g id="tg-piadina"><circle r="100" fill="url(#tg-pasta)" stroke="#cf9d5c" stroke-width="1.4"/>' + macchie + '</g>' +
        // Prima piega: la fascia centrale col ripieno, e i lembi sopra e sotto.
        '<g id="tg-f1">' +
          '<g clip-path="url(#tg-c-banda)"><use href="#tg-piadina"/></g>' +
          // Ripieno ingrandito: deve leggersi anche nel tondino da 56px del telefono.
          '<g transform="scale(1.25)">' + ripieno + '</g>' +
          '<g id="tg-l-su"><g clip-path="url(#tg-c-su)"><use href="#tg-piadina"/><circle r="100" ' + BUIO + '/></g></g>' +
          '<g id="tg-l-giu"><g clip-path="url(#tg-c-giu)"><use href="#tg-piadina"/><circle r="100" ' + BUIO + '/></g></g>' +
        '</g>' +
      '</defs>' +
      '<circle r="119" class="tg-piatto"/>' +
      '<g id="tg-tutto" filter="url(#tg-ombra)"><g clip-path="url(#tg-c-fine)">' +
        // Seconda piega: la colonna centrale resta, i lembi destro e sinistro si chiudono.
        '<use href="#tg-f1" clip-path="url(#tg-c-centro)"/>' +
        '<g id="tg-l-sx"><g clip-path="url(#tg-c-sx)"><use href="#tg-f1"/><path d="' + BOTTE + '" ' + BUIO + '/></g></g>' +
        '<g id="tg-l-dx"><g clip-path="url(#tg-c-dx)"><use href="#tg-f1"/><path d="' + BOTTE + '" ' + BUIO + '/></g></g>' +
        '<g id="tg-piastra" opacity="0"><rect id="tg-tostato" x="-50" y="-50" width="100" height="100" fill="#b06a2c" opacity="0"/>' + righe + '</g>' +
        // La faccina del tacos pronto: guance, occhi (sbattono, vedi CSS) e sorriso.
        '<g id="tg-faccia" opacity="0">' +
          '<ellipse cx="-25" cy="9" rx="6.5" ry="3.8" fill="#ef7a52" opacity=".6"/><ellipse cx="25" cy="9" rx="6.5" ry="3.8" fill="#ef7a52" opacity=".6"/>' +
          '<g class="tg-occhi"><ellipse cx="-13" cy="-5" rx="4.4" ry="5.6" fill="#3a1d0a"/><ellipse cx="13" cy="-5" rx="4.4" ry="5.6" fill="#3a1d0a"/>' +
            '<circle cx="-11.5" cy="-7.2" r="1.6" fill="#fff"/><circle cx="14.5" cy="-7.2" r="1.6" fill="#fff"/></g>' +
          '<path d="M-9 6Q0 15.5 9 6" fill="none" stroke="#3a1d0a" stroke-width="3.2" stroke-linecap="round"/>' +
        '</g>' +
      '</g></g>' +
      '<g class="tg-vapore"><path d="M-18-74c-6-6 6-12 0-18s6-12 0-18"/><path d="M0-78c-6-6 6-12 0-18s6-12 0-18"/><path d="M18-74c-6-6 6-12 0-18s6-12 0-18"/></g>' +
    '</svg>';

  /* ---------- Collega il disegno ai tempi ---------- */
  var svg = box.querySelector('svg');
  function quale(sel) { return svg.querySelector(sel); }
  function gruppoTempi(lista, nome) { return lista.filter(function (x) { return x.gruppo === nome; }); }

  [].forEach.call(svg.querySelectorAll('.tg-pz'), function (el, i) { pezzi[i].el = el; });
  [].forEach.call(svg.querySelectorAll('.tg-fl'), function (el, i) {
    filetti[i].el = el;
    filetti[i].tratti = [].slice.call(el.querySelectorAll('path'));
    var L = 120;
    try { L = el.querySelector('path').getTotalLength() || L; } catch (e) { /* resta la stima */ }
    filetti[i].L = L;
    filetti[i].tratti.forEach(function (t) { t.setAttribute('stroke-dasharray', L + ' ' + L); });
  });
  // Dentro ogni gruppo gli ingredienti arrivano uno dopo l'altro.
  ['carne', 'patatine', 'verdure', 'formaggio', 'salsa'].forEach(function (g) {
    var lista = gruppoTempi(pezzi, g).concat(gruppoTempi(filetti, g)), a = T[g][0], b = T[g][1];
    lista.forEach(function (x, j) {
      var passo = lista.length > 1 ? j / (lista.length - 1) : 0;
      x.da = a + (b - a) * 0.6 * passo;
      x.a = x.da + (b - a) * 0.4;
      x.t = -1;
    });
  });

  var lembi = {
    su: { el: quale('#tg-l-su'), asse: 'y', linea: -50 },
    giu: { el: quale('#tg-l-giu'), asse: 'y', linea: 50 },
    sx: { el: quale('#tg-l-sx'), asse: 'x', linea: -50 },
    dx: { el: quale('#tg-l-dx'), asse: 'x', linea: 50 }
  };
  Object.keys(lembi).forEach(function (k) { lembi[k].buio = lembi[k].el.querySelector('.tg-buio'); lembi[k].t = -1; });
  var tutto = quale('#tg-tutto'), fine = quale('#tg-fine'), piastra = quale('#tg-piastra'), tostato = quale('#tg-tostato');
  var faccia = quale('#tg-faccia');
  var segni = [].slice.call(svg.querySelectorAll('.tg-riga')).map(function (r) {
    var L = 170;
    try { L = r.getTotalLength() || L; } catch (e) { /* resta la stima */ }
    r.setAttribute('stroke-dasharray', L + ' ' + L);
    return { el: r, L: L };
  });

  var testoNum = box.querySelector('.tacos-num'), testoPasso = box.querySelector('.tacos-passo');
  var pronto = box.querySelector('.tacos-pronto');
  var grande = window.matchMedia('(min-width: 1200px)');

  /* ---------- Fumetti: il tacos racconta cosa sta succedendo ---------- */
  var BATTUTE = ['Scorri: lo preparo io!', 'Prima la carne!', 'Dentro le patatine!', 'Insalata e pomodoro!',
    'Formaggio fuso!', 'Un filo di salsa!', 'Si chiude…', 'Sulla piastra!', 'Pronto! 😋'];
  var nuvola = document.createElement('p');
  nuvola.className = 'tacos-fumetto';
  nuvola.setAttribute('aria-hidden', 'true');
  box.appendChild(nuvola);
  function fumetto(testo, durata) {
    nuvola.textContent = testo;
    nuvola.style.animationDuration = (durata || 2.2) + 's';
    nuvola.classList.remove('via');
    void nuvola.offsetWidth; // riparte anche se il fumetto di prima è ancora a metà
    nuvola.classList.add('via');
  }
  function saltello() {
    box.classList.remove('rimbalzo');
    void box.offsetWidth; // riparte l'animazione anche se era già in corso
    box.classList.add('rimbalzo');
  }

  /* ---------- Una piega: il lembo si ribalta sulla sua linea ----------
     k va da 1 (aperto) a -1 (chiuso sopra il ripieno). A metà il lembo è di
     taglio e più scuro, come girato lontano dalla luce. */
  function piega(l, t) {
    if (t === l.t) return;
    l.t = t;
    var k = Math.cos(Math.PI * morbido(t));
    if (Math.abs(k) < 0.002) k = 0.002;
    var m = l.linea;
    l.el.setAttribute('transform', l.asse === 'y'
      ? 'translate(0 ' + m + ') scale(1 ' + n2(k * 100) / 100 + ') translate(0 ' + (-m) + ')'
      : 'translate(' + m + ' 0) scale(' + n2(k * 100) / 100 + ' 1) translate(' + (-m) + ' 0)');
    l.buio.setAttribute('opacity', n2(0.38 * (1 - Math.abs(k)) + (k < 0 ? 0.07 : 0)));
  }

  /* ---------- Ridisegna per lo scorrimento attuale ---------- */
  var ultimoP = -1, ultimoPasso = -1, chiuso = null;
  // Il passo più avanti già raccontato: tornando su e giù i fumetti non si ripetono.
  var raccontato = 0;

  function aggiorna() {
    var alto = window.innerHeight;
    var massimo = document.documentElement.scrollHeight - alto;
    var arrivo = Math.min(menu.getBoundingClientRect().bottom + window.scrollY - alto * 0.9, massimo - 2);
    var p = arrivo > 0 ? Math.min(1, Math.max(0, window.scrollY / arrivo)) : 1;
    p = Math.round(p * 1000) / 1000;
    if (p === ultimoP) return;
    ultimoP = p;

    pezzi.forEach(function (pz) {
      var t = prog(p, pz.da, pz.a);
      if (t === pz.t) return;
      pz.t = t;
      var e = calma ? 1 : atterra(t);
      var scala = pz.k * (calma ? 1 : 1 + 0.9 * (1 - e));
      var giro = pz.rot + (calma ? 0 : (1 - t) * 50);
      pz.el.setAttribute('transform', 'translate(' + pz.x + ' ' + pz.y + ') rotate(' + n2(giro) + ') scale(' + n2(scala) + ')');
      pz.el.setAttribute('opacity', n2(Math.min(1, t * 1.6)));
    });
    filetti.forEach(function (f) {
      var t = prog(p, f.da, f.a);
      if (t === f.t) return;
      f.t = t;
      f.el.setAttribute('opacity', t > 0 ? 1 : 0);
      f.tratti.forEach(function (tr) { tr.setAttribute('stroke-dashoffset', n2(f.L * (1 - morbido(t)))); });
    });

    piega(lembi.su, prog(p, T.su[0], T.su[1]));
    piega(lembi.giu, prog(p, T.giu[0], T.giu[1]));
    piega(lembi.sx, prog(p, T.sx[0], T.sx[1]));
    piega(lembi.dx, prog(p, T.dx[0], T.dx[1]));

    // Chiuso del tutto: angoli arrotondati, come un vero French tacos pressato.
    var ora = p >= T.dx[1];
    if (ora !== chiuso) {
      chiuso = ora;
      var r = ora ? [-50, -50, 100, 100, 12] : [-130, -130, 260, 260, 0];
      ['x', 'y', 'width', 'height', 'rx'].forEach(function (k, i) { fine.setAttribute(k, r[i]); });
    }

    // Mentre si chiude si avvicina un po' e alla fine si gira, come servito.
    var vicino = 1 + 0.3 * morbido(prog(p, T.su[0], T.dx[1]));
    var girato = -7 * morbido(prog(p, T.dx[0], 0.95));
    tutto.setAttribute('transform', 'rotate(' + n2(girato) + ') scale(' + n2(vicino) + ')');

    var tp = prog(p, T.piastra[0], T.piastra[1]);
    piastra.setAttribute('opacity', tp > 0 ? 1 : 0);
    tostato.setAttribute('opacity', n2(0.22 * tp));
    segni.forEach(function (s, i) {
      var t = prog(tp, i * 0.04, i * 0.04 + 0.45);
      s.el.setAttribute('stroke-dashoffset', n2(s.L * (1 - t)));
    });
    faccia.setAttribute('opacity', n2(prog(p, 0.96, 1)));

    // Scritte e bottone "Ordina il tuo".
    var fatto = p >= 1, passo = 0;
    PASSI.forEach(function (ps, j) { if (p >= ps[0]) passo = j; });
    if (fatto) passo = PASSI.length;
    if (passo !== ultimoPasso) {
      ultimoPasso = passo;
      testoNum.textContent = fatto ? 'Fatto' : (passo + 1) + ' di ' + PASSI.length;
      testoPasso.textContent = fatto ? 'Pronto!' : PASSI[passo][1];
      box.classList.remove('scatto');
      void box.offsetWidth;
      box.classList.add('scatto');
      if (passo > raccontato) {
        raccontato = passo;
        // Sul telefono, a tacos pronto parla già il bottone "Pronto! Ordina il tuo".
        if (!(fatto && !grande.matches)) fumetto(BATTUTE[passo]);
        saltello();
      }
    }
    box.classList.toggle('fatto', fatto);
    pronto.hidden = !fatto;
    // Sul telefono fumetto e bottone stanno nello stesso punto: quando è pronto vince il bottone.
    if (fatto && !grande.matches) nuvola.classList.remove('via');
    box.style.setProperty('--p', p);
  }

  var inAttesa = false;
  function chiedi() {
    if (inAttesa) return;
    inAttesa = true;
    requestAnimationFrame(function () { inAttesa = false; aggiorna(); });
  }
  window.addEventListener('scroll', chiedi, { passive: true });
  window.addEventListener('resize', chiedi);
  window.addEventListener('load', chiedi);
  aggiorna();
  // Appena arrivato sul piatto si presenta (solo se sei ancora in cima).
  setTimeout(function () { if (ultimoP < 0.03) fumetto(BATTUTE[0], 4); }, 1100);

  // Quando è pronto anche il disegno apre l'ordine: sul telefono il bottone
  // "Ordina il tuo" si vede solo per qualche secondo, poi resta il tondino.
  box.querySelector('.tacos-disegno').addEventListener('click', function () {
    if (box.classList.contains('fatto')) pronto.click();
  });

  // Quando aggiungi qualcosa all'ordine, il tacos fa un saltello.
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.aggiungi')) saltello();
  });
})();
