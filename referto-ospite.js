/* =====================================================================
   referto-ospite.js  -  modalita' GENITORE di referto_tiri.html
   Si carica SOLO quando il link contiene ?inv=TOKEN (vedi la riga da
   sostituire in fondo a referto_tiri.html). La pagina resta quella dei tiri:
   qui si cambiano solo i dati (partita e convocati da `apri`), il
   salvataggio (chiavi separate) e l'invio al server con coda offline.
   ===================================================================== */
(function () {
  'use strict';

  /* >>> DA COMPILARE: indirizzo della Web App di Apps Script (quello che finisce con /exec) <<< */
  var API_URL = 'https://script.google.com/macros/s/AKfycbxeBJxge4Mve0OxTFoXUKxnv3EM2JsCTaMMaZKTXA5eOSV2761Ts1Nv9N75qFpKgsbY0A/exec';

  var TOK = (new URLSearchParams(location.search).get('inv') || '').toLowerCase();
  var GID = 'ospite';
  var nativeConfirm = window.confirm.bind(window);
  var S = {}, DEV = '', STARTED = 0, busy = 0, fails = 0, nextTry = 0, PEND = 0, swState = 0, warn = '';

  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lset(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function rnd(n) {
    var a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', o = '', b = new Uint8Array(n);
    (window.crypto || window.msCrypto).getRandomValues(b);
    for (var i = 0; i < n; i++) o += a[b[i] % a.length];
    return o;
  }
  function saveS() { lset(KS, JSON.stringify(S)); }
  var KS = 'rb_osp_s_' + TOK.slice(0, 16);

  /* ---------- stile ---------- */
  var st = document.createElement('style');
  st.textContent =
    '[data-a="newg"],[data-a="stat"],[data-a="extra"],.mi[onclick]{display:none!important}' +
    '#ospbar{position:fixed;top:0;left:64px;z-index:25;font:800 9px Montserrat,system-ui,sans-serif;color:#8d96c8;background:#000a;padding:1px 8px 2px;border-radius:0 0 8px 8px;pointer-events:none;max-width:60vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#ospbar.ok{color:#2fd16a}#ospbar.off{color:#ffb347}#ospbar.bad{color:#ff6b78}' +
    '#ospov{position:fixed;inset:0;z-index:100;background:#060b20f2;display:none;align-items:center;justify-content:center;padding:18px}' +
    '#ospov.on{display:flex}' +
    '#ospov .ob{background:#141b3d;border:1px solid #2a3570;border-radius:14px;padding:22px;width:min(460px,100%);text-align:center}' +
    '#ospov h2{font-size:20px;margin-bottom:10px}#ospov p{color:#c6cdf0;font-size:14px;line-height:1.5;margin-bottom:6px;white-space:pre-wrap}' +
    '#ospov .bt{display:block;width:100%;min-height:52px;margin-top:12px;font-size:15px;background:#ffd93a;color:#111}' +
    '#ospov .sp{width:34px;height:34px;border:4px solid #2a3570;border-top-color:#ffd93a;border-radius:50%;margin:0 auto 14px;animation:osp 1s linear infinite}' +
    '@keyframes osp{to{transform:rotate(360deg)}}' +
    /* telefono in verticale: una colonna in sequenza, il log sta in fondo e non copre i pulsanti */
    '@media (orientation:portrait){' +
    '.main{display:flex!important;flex-direction:column;gap:6px;overflow-y:auto!important;overflow-x:hidden;padding-bottom:calc(14px + env(safe-area-inset-bottom,0px))!important}' +
    '.main>.fl{order:1;flex:none}' +
    '.main>.court{order:2;flex:none;height:clamp(200px,36dvh,440px);min-height:0}' +
    '.main>.pl{order:3;flex:none;height:92px}' +
    '.main>.ac{order:4;flex:none}' +
    '.main>.log{order:5;flex:none;max-height:none!important;overflow:visible}' +
    '}';
  document.head.appendChild(st);
  var ov = document.createElement('div'); ov.id = 'ospov'; document.body.appendChild(ov);
  var pill = document.createElement('div'); pill.id = 'ospbar'; document.body.appendChild(pill);

  function showOv(h, msg, btns, spin) {
    ov.innerHTML = (spin ? '<div class="ob"><div class="sp"></div>' : '<div class="ob">') + '<h2>' + esc(h) + '</h2>' + (msg ? '<p>' + esc(msg) + '</p>' : '') + '</div>';
    var box = ov.firstChild;
    (btns || []).forEach(function (b) {
      var x = document.createElement('button'); x.className = 'bt'; x.textContent = b.t; x.onclick = b.f; box.appendChild(x);
    });
    ov.className = 'on';
  }
  function hideOv() { ov.className = ''; }

  /* ---------- comunicazione col server ---------- */
  var FATALI = {
    INVITO_NON_VALIDO: ['Link non valido', 'Il link non è corretto. Chiedi all\u2019allenatore di inviartelo di nuovo.'],
    LINK_REVOCATO: ['Link annullato', 'La società ha annullato questo link. Contatta l\u2019allenatore.'],
    LINK_SCADUTO: ['Link scaduto', 'Il tempo per compilare il referto è finito. Avvisa l\u2019allenatore: può riaprirlo.'],
    LINK_ALTRO_DISPOSITIVO: ['Link già usato su un altro telefono', 'Questo link è legato al primo telefono che lo ha aperto. Chiedi all\u2019allenatore di generarne uno nuovo.']
  };
  function fatalCode(m) { m = String(m || ''); for (var k in FATALI) if (m.indexOf(k) >= 0) return FATALI[k]; return null; }
  function netErr() { var e = new Error('RETE'); e.net = 1; return e; }
  function norm(r) {
    if (!r || typeof r !== 'object') throw netErr();
    if (r.ok === false || r.error || r.err) throw new Error(String(r.error || r.err || r.msg || r.message || 'ERRORE'));
    return (r.data && typeof r.data === 'object' && r.stato === undefined && r.eventi === undefined && r.n === undefined) ? r.data : r;
  }
  function api(op, extra) {
    var body = { action: 'refertoOspite', op: op, inv: TOK, dev: DEV };
    for (var k in (extra || {})) body[k] = extra[k];
    return fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .catch(function () { throw netErr(); })
      .then(norm);
  }

  /* ---------- eventi: forma da inviare ---------- */
  function pick(e) {
    var o = { id: String(e.id), k: e.k, q: +e.q || 1, c: Math.round(+e.c) || 0, ts: Math.round(+e.ts) || 0 };
    if (e.pk != null && e.pk !== '') o.pk = String(e.pk);
    if (e.n != null) o.n = String(e.n);
    if (e.k === 'shot') { o.r = e.r ? 1 : 0; o.v = +e.v === 3 ? 3 : 2; o.sid = String(e.sid || ''); o.x = Math.round(+e.x) || 0; o.y = Math.round(+e.y) || 0; }
    if (e.k === 'ft') o.r = e.r ? 1 : 0;
    if (e.k === 'foul') o.fl = e.fl || 'P';
    if (e.k === 'opp') o.pts = +e.pts || 1;
    if (e.k === 'lineup') { o.on = (e.on || []).slice(); o.on0 = (e.on0 || []).slice(); }
    return o;
  }
  function H(o) { return JSON.stringify(o); }
  /* eventi attuali del telefono (log + coordinate dei tiri) */
  function cur() {
    var sm = {}, out = {};
    D.shots.forEach(function (s) { if (s.g === GID) sm[s.id] = s; });
    R.log.forEach(function (e) {
      if (!e.ts) e.ts = Date.now();
      if (e.k === 'shot') { var s = sm[e.sid]; if (!s) return; out[e.id] = pick(Object.assign({}, e, { x: s.x, y: s.y })); }
      else out[e.id] = pick(e);
    });
    return out;
  }
  /* confronto con cio' che il server ha gia': nuovi, modificati (u+1) e cancellati */
  function diff() {
    var c = cur(), k = S.known || (S.known = {}), pend = [], del = [], id;
    for (id in c) {
      var h = H(c[id]);
      if (!k[id]) pend.push({ o: c[id], h: h, u: 1 });
      else if (k[id].h !== h) pend.push({ o: c[id], h: h, u: (k[id].u || 0) + 1 });
    }
    for (id in k) if (!c[id]) del.push(id);
    return { c: c, pend: pend, del: del };
  }

  /* ---------- partita e convocati (da `apri`) ---------- */
  function setGame(m) {
    mutD(function () {
      var g = D.games.filter(function (z) { return z.id === GID; })[0];
      if (!g) { g = { id: GID, extra: [] }; D.games.push(g); }
      g.sq = m.partita.gruppo; g.av = m.partita.avv; g.d = m.partita.data; g.extra = [];
      g.roster = m.convocati.map(function (p) { return { pk: p.pk, n: String(p.n || ''), nm: p.nm || '', t: 0 }; }).sort(byNum);
      D.cur = GID;
    });
    if (R.g !== GID) { R = defR(); R.g = GID; }
    saveR();
  }
  /* telefono nuovo o dati persi: ricostruisce il referto dagli eventi del server */
  function hydrate(ev, fin, conv) {
    var ro = {}; conv.forEach(function (p) { ro[p.pk] = p; });
    ev = ev.slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    R = defR(); R.g = GID;
    R.log = ev.map(function (e) { var x = Object.assign({}, e); delete x.u; return x; });
    var shots = [], mq = 1, lu = null;
    ev.forEach(function (e) {
      if (e.q > mq) mq = e.q;
      if (e.k === 'lineup') lu = e;
      if (e.k === 'shot') { var p = ro[e.pk] || {}; shots.push({ id: e.sid || ('s' + e.id), g: GID, pk: e.pk, n: e.n || p.n || '', nm: p.nm || '', x: e.x, y: e.y, r: e.r, v: e.v, q: Math.min(e.q, 5) }); }
    });
    mutD(function () { D.shots = D.shots.filter(function (s) { return s.g !== GID; }).concat(shots); });
    var last = ev[ev.length - 1];
    if (last && last.k === 'qend') { R.q = Math.min(9, last.q + 1); R.clock = qlen(R.q); }
    else { R.q = mq; R.clock = last ? Math.max(0, last.c) : 600; }
    R.on = lu ? lu.on.slice() : [];
    R.sec = (fin && fin.sec) || {};
    saveR();
  }

  function onApri(d) {
    if (d.stato === 'Terminato' || d.stato === 'Confermato') { S.ended = 1; S.stato = d.stato; S.nota = d.nota || ''; saveS(); return showEnd(); }
    var m = { partita: d.partita, convocati: d.convocati, scad: d.scadenza, nota: d.nota || '' };
    S.meta = m;
    var reopened = !!S.ended; if (S.ended) { S.ended = 0; S.fin = 0; }
    startUp(m, d, reopened);
  }
  function startUp(m, d, reopened) {
    setGame(m);
    var ev = d && d.eventi;
    if (ev) {
      if (!R.log.length && ev.length) hydrate(ev, d.fin || {}, m.convocati);
      var k = {}; ev.forEach(function (e) { k[e.id] = { h: H(pick(e)), u: +e.u || 0 }; }); S.known = k;
    }
    if (R.over) { R.over = 0; var l = R.log[R.log.length - 1]; if (l && l.k === 'qend') R.log.pop(); }
    saveS(); saveR();
    STARTED = 1; hideOv(); render();
    if (m.nota && S.notaSeen !== m.nota) { S.notaSeen = m.nota; saveS(); showOv('Messaggio dell\u2019allenatore', m.nota, [{ t: 'OK, ho capito', f: hideOv }]); }
    else if (S.fin) finish();
  }

  /* ---------- invio ---------- */
  function sendChunk(d) {
    var ch = d.pend.slice(0, 300), dl = d.del.slice(0, 300);
    return api('sync', { ev: ch.map(function (x) { var o = Object.assign({}, x.o); o.u = x.u; return o; }), del: dl }).then(function (r) {
      ch.forEach(function (x) { S.known[x.o.id] = { h: x.h, u: x.u }; });
      dl.forEach(function (id) { delete S.known[id]; });
      if (r.scartati > 0) warn = 'Attenzione: ' + r.scartati + ' eventi rifiutati (controlla data e ora del telefono)';
      if (r.stato && r.stato !== 'Attivo') { S.ended = 1; S.stato = r.stato; }
      saveS(); fails = 0;
      return r;
    });
  }
  function flush() {
    if (busy || S.ended || S.fin || !STARTED) return;
    var d = diff(); PEND = d.pend.length + d.del.length;
    if (!PEND || navigator.onLine === false || Date.now() < nextTry) return;
    busy = 1;
    sendChunk(d).then(function () { busy = 0; if (S.ended) showEnd(); }, function (e) {
      busy = 0;
      var f = !e.net && fatalCode(e.message);
      if (f) { nextTry = Date.now() + 36e5; showOv(f[0], f[1] + '\nI dati restano su questo telefono.', [{ t: 'Riprova', f: function () { location.reload(); } }]); return; }
      fails++; nextTry = Date.now() + Math.min(60000, 2000 * Math.pow(2, fails));
    });
  }
  function flushAll() {
    return new Promise(function (res, rej) {
      (function loop() {
        if (S.ended) return res();
        var d = diff(); if (!d.pend.length && !d.del.length) return res();
        sendChunk(d).then(loop, rej);
      })();
    });
  }
  function termina(retry) {
    var d = diff(), tot = Object.keys(d.c).length, x = derive();
    return api('termina', { ev: [], del: [], tot: tot, fin: { q: R.q, sa: x.our, sb: x.opp, sec: R.sec || {} } }).then(function () {
      busy = 0; S.ended = 1; S.stato = 'Terminato'; S.fin = 0; saveS(); showEnd();
    }, function (e) {
      if (String(e.message).indexOf('EVENTI_MANCANTI') >= 0) {
        if (retry) throw new Error('Il server riceve un numero diverso di eventi (' + e.message + '). Avvisa l\u2019allenatore.');
        Object.keys(S.known).forEach(function (id) { S.known[id].h = ''; }); saveS();   // rimanda tutto
        return flushAll().then(function () { return termina(1); });
      }
      throw e;
    });
  }
  function finish() {
    S.fin = 1; saveS(); busy = 1;
    showOv('Invio del referto…', 'Non chiudere questa pagina.', [], 1);
    flushAll().then(function () { return termina(0); }).catch(function (e) {
      busy = 0; var f = !e.net && fatalCode(e.message);
      var again = [{ t: 'Riprova', f: finish }];
      if (f) showOv(f[0], f[1] + '\nI dati restano su questo telefono.', again);
      else showOv('Invio non riuscito', (e.net ? 'Controlla la connessione e riprova.' : String(e.message)) + '\nI dati sono al sicuro su questo telefono.', again);
    });
  }
  function showEnd() {
    var conf = S.stato === 'Confermato';
    showOv('Referto inviato ✓', (conf ? 'La società lo ha già confermato.' : 'Grazie! La società controllerà i dati.') + '\nPuoi chiudere questa pagina.' + (S.nota ? '\n\nNota dell\u2019allenatore: ' + S.nota : ''));
  }

  /* ---------- barra di stato ---------- */
  function paint() {
    var t, c = '';
    if (warn) { t = warn; c = 'bad'; }
    else if (navigator.onLine === false) { t = 'Offline · ' + PEND + ' da inviare'; c = 'off'; }
    else if (PEND) { t = PEND + (PEND === 1 ? ' evento da inviare' : ' eventi da inviare'); c = 'off'; }
    else if (!R.log.length) { t = swState === 1 ? 'Pronto per l\u2019uso offline ✓' : swState === 2 ? 'Offline: non chiudere la pagina' : 'Preparazione offline…'; c = swState === 1 ? 'ok' : ''; }
    else { t = 'Tutto inviato ✓'; c = 'ok'; }
    pill.textContent = t; pill.className = c;
  }
  function loop() {
    if (!STARTED) return;
    try { flush(); var d = diff(); PEND = d.pend.length + d.del.length; paint(); } catch (e) { }
  }

  /* ---------- sostituzioni di funzioni della pagina ---------- */
  window.L = function (k, o) { var e = Object.assign({ id: uid('e'), k: k, q: R.q, c: R.clock, ts: Date.now() }, o || {}); R.log.push(e); return e; };
  window.sendTiri = function () { return Promise.resolve(0); };
  window.closeGame = function () { stop(); R.over = 1; U.pend = null; U.modal = null; saveR(); render(); finish(); };
  window.confirm = function (m) {
    if (/Terminare la partita/.test(String(m))) m = 'Terminare la partita? Il referto verrà inviato alla società.';
    return nativeConfirm(m);
  };

  /* ---------- avvio ---------- */
  function boot() {
    if (!/^[0-9a-f]{64}$/.test(TOK)) return showOv('Link non valido', 'Il link non è corretto. Chiedi all\u2019allenatore di inviartelo di nuovo.');
    if (/INCOLLA_QUI/.test(API_URL)) return showOv('Pagina non configurata', 'Manca l\u2019indirizzo del server in referto-ospite.js.');
    DEV = ls('rb_osp_dev'); if (!/^[\w-]{16,64}$/.test(DEV || '')) { DEV = rnd(24); lset('rb_osp_dev', DEV); }
    var tag = TOK.slice(0, 16);
    window.KT = 'rb_osp_t_' + tag; window.KR = 'rb_osp_r_' + tag;     // dati separati da quelli del tablet
    D = loadT(); R = loadR();
    try { S = JSON.parse(ls(KS) || '{}') || {}; } catch (e) { S = {}; }
    S.known = S.known || {};
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('referto-sw.js', { scope: './referto_tiri.html' }).then(function () { return navigator.serviceWorker.ready; }).then(function () { swState = 1; paint(); }, function () { swState = 2; paint(); });
    } else swState = 2;
    setInterval(loop, 2500);
    addEventListener('online', function () { nextTry = 0; loop(); });
    addEventListener('offline', paint);
    showOv('Apertura del referto…', '', [], 1);
    api('apri').then(onApri, function (e) {
      var f = !e.net && fatalCode(e.message);
      if (f) return showOv(f[0], f[1]);
      if (S.ended) return showEnd();
      if (S.meta) return startUp(S.meta, null, false);          // senza rete: si riparte dai dati salvati
      showOv('Nessuna connessione', 'Apri questo link una volta con il segnale (da casa o nel parcheggio): poi funziona anche senza rete.', [{ t: 'Riprova', f: function () { location.reload(); } }]);
    });
  }
  boot();
})();
