/* =====================================================================
   referto-gestione.js  -  lato ALLENATORE / SEGRETERIA di "Referto affidato a un genitore"
   Si carica da index.html (vedi le 4 modifiche). Usa le funzioni gia' presenti
   in index.html: post, $, esc, LD, err, viewSeq, fiso, iToday, canOpen.
   Parla con l'azione server  action:'referto'  (lista, prepara, crea, rigenera,
   revoca, chiudi, riapri, dati, salva, ripristina, conferma).
   ===================================================================== */
(function () {
  'use strict';

  const RF = { d: null, tab: '' };
  let RV = {};
  const BASE = () => new URL('referto_tiri.html', location.href).href;
  const qlab = q => q <= 4 ? 'Q' + q : 'OT' + (q - 4);
  const mm = s => { s = Math.max(0, Math.round(Number(s) || 0)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const fdm = ms => ms ? new Date(ms).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  const call = b => post(Object.assign({ action: 'referto' }, b)).then(r => r.data);
  const FL = { P: 'personale', T: 'tecnico', U: 'antisportivo', D: 'squalificante' };
  const ST = { Attivo: ['In corso', 'o', '#e8710a'], Scaduto: ['Scaduto', 'r', '#d93636'], Terminato: ['Da controllare', 'o', '#e8710a'], Confermato: ['Confermato', 'k', '#2f9e5b'], Revocato: ['Revocato', '', '#9aa0b8'] };
  const is3 = (x, y) => { const dx = x - 750, dy = y - 157.5; return Math.abs(dx) >= 660 || Math.hypot(dx, dy) >= 675; };
  const nid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const copia = async (t, ok) => { try { await navigator.clipboard.writeText(t); ok.textContent = 'Copiato.'; ok.style.color = '#1a7a2e'; } catch (e) { ok.textContent = 'Copia non riuscita: selezionalo e copialo a mano.'; ok.style.color = '#b00'; } };

  /* ============================ ELENCO ============================ */
  async function refPage(seq) {
    $('#msg').innerHTML = LD(); $('#out').innerHTML = '';
    try {
      const d = await call({ op: 'lista' });
      if (seq !== viewSeq) return;
      $('#msg').textContent = ''; RF.d = d;
      if (!RF.tab) RF.tab = d.daConf ? 'c' : 'a';
      refDraw();
    } catch (e) { if (seq === viewSeq) err(e); }
  }
  function refDraw() {
    const I = RF.d.inviti;
    const T = { c: x => x.stato === 'Terminato', a: x => x.stato === 'Attivo' || x.stato === 'Scaduto', f: x => x.stato === 'Confermato', t: () => true };
    const tab = (k, t) => `<button class="rst${RF.tab === k ? ' on' : ''}" data-rt="${k}">${t} (${I.filter(T[k]).length})</button>`;
    const L = I.filter(T[RF.tab] || T.t);
    $('#out').innerHTML = `<div class="tools">${tab('c', 'Da controllare')}${tab('a', 'Aperti')}${tab('f', 'Confermati')}${tab('t', 'Tutti')}<button class="rst" id="rfr">↻</button><button class="rst" id="rfn" style="margin-left:auto;background:var(--yel);font-weight:700">+ Affida referto</button></div>`
      + (L.length ? L.map(refCard).join('') : '<p style="text-align:center;color:#5b6280">Nessun referto in questo elenco.</p>');
    document.querySelectorAll('#out [data-rt]').forEach(b => b.onclick = () => { RF.tab = b.dataset.rt; refDraw(); });
    $('#rfr').onclick = () => refPage(++viewSeq);
    $('#rfn').onclick = refNuovo;
    document.querySelectorAll('#out [data-ra]').forEach(b => b.onclick = () => refAzione(b.dataset.ra, I.find(x => x.id === b.dataset.id)));
  }
  function refCard(x) {
    const s = ST[x.stato] || ['', '', '#9aa0b8'];
    const rich = canOpen();
    const b = (a, t, st) => `<button class="mini"${st ? ` style="${st}"` : ''} data-ra="${a}" data-id="${esc(x.id)}">${t}</button>`;
    let bt = '';
    if (x.stato === 'Terminato') bt = b('ctl', 'Rivedi e conferma', 'background:var(--yel);font-weight:700') + b('rap', 'Riapri al genitore');
    else if (x.stato === 'Attivo' || x.stato === 'Scaduto') bt = b('rig', 'Nuovo link') + b('rap', 'Riapri / prolunga') + b('chi', 'Chiudi ora') + b('rev', '🗑 Revoca');
    else if (x.stato === 'Confermato' && rich) bt = b('rap', 'Riapri');
    return `<div class="bc" style="border-left-color:${s[2]}"><div class="bh">${esc(x.gruppo)} vs ${esc(x.avv)} <span class="b ${s[1]}">${esc(s[0])}</span></div>
      <div class="bm">${esc(fiso(x.data))}${x.ora ? ' ore ' + esc(x.ora) : ''} · affidato a ${esc(x.genitore)} · ${x.nconv} convocati · link valido fino al ${esc(fdm(x.scad))}</div>
      ${x.sa != null ? `<div>Punteggio: <b>${x.sa} – ${x.sb}</b></div>` : ''}
      ${x.stato === 'Attivo' && !x.primo ? '<div class="hint">Il genitore non ha ancora aperto il link.</div>' : ''}
      ${x.nota ? `<div class="hint">Nota al genitore: ${esc(x.nota)}</div>` : ''}${x.confDa ? `<div class="hint">Confermato da ${esc(x.confDa)}</div>` : ''}
      ${bt ? `<div style="margin-top:8px">${bt}</div>` : ''}</div>`;
  }
  async function refAzione(a, x) {
    if (!x) return;
    const run = async (b, okMsg) => {
      $('#msg').innerHTML = LD('Operazione in corso…');
      try { await call(Object.assign({ r: x.r, id: x.id }, b)); await refPage(++viewSeq); if (okMsg) $('#msg').innerHTML = '<div class="ok">' + esc(okMsg) + '</div>'; }
      catch (e) { err(e); }
    };
    if (a === 'ctl') return refRev(x);
    if (a === 'rap') return refRiapri(x);
    if (a === 'chi') { if (confirm('Chiudere ora il referto?\nIl genitore non potrà più inviare dati e potrai rivederlo e confermarlo.')) run({ op: 'chiudi' }, '✓ Referto chiuso'); return; }
    if (a === 'rev') { if (confirm('Revocare questo link?\nIl genitore non potrà più usarlo.')) run({ op: 'revoca' }, '✓ Link revocato'); return; }
    if (a === 'rig') {
      if (!confirm('Creare un nuovo link?\nIl precedente smette subito di funzionare (serve se il genitore cambia telefono). Gli eventi già inviati restano.')) return;
      $('#msg').innerHTML = LD('Creo il nuovo link…');
      try { const r = await call({ op: 'rigenera', r: x.r, id: x.id, base: BASE() }); $('#msg').textContent = ''; refLink(r, 'Nuovo link', 'Il link precedente non funziona più.'); }
      catch (e) { err(e); }
    }
  }

  /* ============================ MESSAGGIO CON IL LINK ============================ */
  function refLink(r, titolo, nota) {
    document.querySelectorAll('#md').forEach(x => x.remove());
    const md = document.createElement('div'); md.id = 'md';
    md.innerHTML = `<div class="box w"><h2 style="margin:0">${esc(titolo)}</h2>
      ${nota ? `<p class="hint">${esc(nota)}</p>` : ''}${r.mailed ? `<div class="ok">✓ Email inviata a ${esc(r.mailed)}</div>` : ''}
      <label class="fl">Messaggio da inviare<textarea id="rlt" rows="12" class="ta">${esc(r.testo)}</textarea></label>
      <p class="hint">Il link funziona su un solo telefono: il primo che lo apre. Non va inoltrato.</p>
      <p id="rlm" style="margin:6px 0"></p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button class="rst" id="mc">Chiudi</button>
      <button class="rst" id="rlc">Copia messaggio</button><button class="rst" id="rll">Copia solo link</button>
      ${r.email && !r.mailed ? '<button class="rst" id="rle">✉ Apri email</button>' : ''}
      <button class="rst" id="rlw" style="background:var(--yel);font-weight:700">WhatsApp${r.wa ? '' : ' (scegli il contatto)'}</button></div></div>`;
    document.body.append(md);
    $('#mc').onclick = () => md.remove();
    $('#rlc').onclick = () => copia($('#rlt').value, $('#rlm'));
    $('#rll').onclick = () => copia(r.url, $('#rlm'));
    $('#rlw').onclick = () => window.open('https://wa.me/' + (r.wa || '') + '?text=' + encodeURIComponent($('#rlt').value), '_blank', 'noopener');
    if ($('#rle')) $('#rle').onclick = () => { location.href = 'mailto:' + r.email + '?subject=' + encodeURIComponent('Referto tiri') + '&body=' + encodeURIComponent($('#rlt').value); };
  }

  /* ============================ RIAPRI ============================ */
  function refRiapri(x) {
    const md = document.createElement('div'); md.id = 'md';
    md.innerHTML = `<div class="box"><h2 style="margin:0">Riapri al genitore</h2>
      <p class="hint">${esc(x.gruppo)} vs ${esc(x.avv)}. Il genitore riapre lo <b>stesso link</b> e continua dal punto in cui era.</p>
      ${x.stato === 'Confermato' ? '<div class="ko">Il referto è già confermato: le sue righe in Tiri vengono cancellate e dovrai confermarlo di nuovo.</div>' : ''}
      <label class="fl">Link valido ancora per (ore da adesso)<select id="rpo">${Array.from({ length: 12 }, (_, i) => `<option${i === 3 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label>
      <label class="fl">Messaggio per il genitore (facoltativo)<textarea id="rpn" rows="3" maxlength="400" class="ta" placeholder="es. Manca il terzo quarto: puoi controllare?"></textarea></label>
      <p id="me" style="color:#b00;margin:8px 0"></p>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms" style="background:var(--yel);font-weight:700">Riapri</button></div></div>`;
    document.body.append(md); $('#mc').onclick = () => md.remove();
    $('#ms').onclick = async () => {
      $('#ms').disabled = true; $('#me').textContent = '';
      try {
        await call({ op: 'riapri', r: x.r, id: x.id, ore: +$('#rpo').value, nota: $('#rpn').value });
        md.remove(); await refPage(++viewSeq);
        $('#msg').innerHTML = '<div class="ok">✓ Riaperto. Avvisa il genitore: può riaprire lo stesso link.</div>';
      } catch (e) { $('#me').textContent = e.message; $('#ms').disabled = false; }
    };
  }

  /* ============================ AFFIDA REFERTO ============================ */
  async function refNuovo() {
    let gr;
    try { gr = (await post({ action: 'appello', op: 'info' })).data.gruppi || []; } catch (e) { return err(e); }
    if (!gr.length) return err(new Error('Nessun gruppo disponibile.'));
    let P = null;
    const md = document.createElement('div'); md.id = 'md';
    md.innerHTML = `<div class="box w"><h2 style="margin:0">Affida referto a un genitore</h2>
      <label class="fl">Gruppo<select id="fg">${gr.map(g => `<option>${esc(g)}</option>`).join('')}</select></label>
      <div id="fb"></div><p id="me" style="color:#b00;margin:8px 0;white-space:pre-line"></p>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms" style="background:var(--yel);font-weight:700" disabled>Crea link</button></div></div>`;
    document.body.append(md); $('#mc').onclick = () => md.remove();

    const scad = () => { // anteprima della scadenza
      const d = $('#fda') && $('#fda').value, o = $('#fo') && $('#fo').value, h = +$('#fh').value;
      if (!d || !o) { $('#fsc').textContent = ''; return; }
      $('#fsc').textContent = 'Il link scade il ' + fdm(new Date(d + 'T' + o).getTime() + h * 36e5) + '.';
    };
    const conta = () => { const n = md.querySelectorAll('#fcv input:checked').length; $('#fcn').textContent = '(' + n + ' scelti, massimo 15)'; $('#fcn').style.color = n > 15 ? '#b00' : ''; };
    const mailOk = () => {
      const v = $('#fgn').value; let ok = false;
      if (v === '__altro') ok = ($('#fgc').value || '').indexOf('@') >= 0;
      else { const g = P.genitori.find(x => x.id === v); ok = !!(g && g.email); }
      $('#fml').disabled = !ok; if (!ok) $('#fml').checked = false;
    };
    const carica = async () => {
      $('#ms').disabled = true; $('#fb').innerHTML = LD('Carico i dati…'); $('#me').textContent = '';
      try { P = await call({ op: 'prepara', gruppo: $('#fg').value }); } catch (e) { $('#fb').innerHTML = ''; $('#me').textContent = e.message; return; }
      let CL = []; // convocazioni di questo gruppo, da oggi in poi
      try { CL = (await post({ action: 'convoca', op: 'lista' })).data.lista.filter(c => c.gruppo === $('#fg').value && c.data >= iToday()).sort((a, b) => a.data.localeCompare(b.data)); } catch (e) { /* si compila a mano */ }
      $('#fb').innerHTML = `
        <label class="fl">Partita da una convocazione<select id="fcz"><option value="">${CL.length ? '— scegli —' : 'Nessuna convocazione da oggi in poi'}</option>${CL.map((c, i) => `<option value="${i}">${esc(fiso(c.data) + ' ' + (c.ora || '') + ' · ' + c.titolo)}</option>`).join('')}</select></label>
        <label class="fl">Partita dal calendario<select id="fev"><option value="">— compila a mano —</option>${P.eventi.map((e, i) => `<option value="${i}">${esc(fiso(e.giorno) + ' ' + (e.inizio || '') + ' · ' + e.titolo)}</option>`).join('')}</select></label>
        <label class="fl">Avversario<input id="fav" maxlength="80"></label>
        <div style="display:flex;gap:8px"><label class="fl" style="flex:1">Data<input id="fda" type="date" value="${iToday()}"></label><label class="fl" style="flex:1">Ora della partita<input id="fo" type="time"></label></div>
        <h3 class="sub">Convocati <span id="fcn" class="hint"></span></h3>
        <p class="hint"><button class="mini" type="button" id="fall">Tutti</button><button class="mini" type="button" id="fnon">Nessuno</button></p>
        <div class="cks wd" id="fcv">${P.atleti.length ? P.atleti.map(a => `<label><input type="checkbox" data-a="${esc(a.id)}"> ${a.n ? '#' + esc(a.n) + ' ' : ''}${esc(a.nome)}</label>`).join('') : 'Nessun atleta in questo gruppo.'}</div>
        <h3 class="sub">Chi riceve il link</h3>
        <label class="fl">Genitore<select id="fgn"><option value="">— scegli —</option>${P.genitori.map(g => `<option value="${esc(g.id)}">${esc(g.nome)} (${esc(g.parentela || 'genitore')}) · per ${esc(g.per.join(', '))}${g.cell ? ' · 📱' : ''}${g.email ? ' · ✉' : ''}</option>`).join('')}<option value="__altro">Un’altra persona (nonno, amico…)</option></select></label>
        <div id="fal" hidden><label class="fl">Nome<input id="fgnm" maxlength="80"></label><label class="fl">Cellulare o email<input id="fgc" maxlength="80"></label></div>
        <label class="fl">Il link vale fino a quante ore dopo l’inizio<select id="fh">${Array.from({ length: 12 }, (_, i) => `<option${(i + 1) === (P.ore || 4) ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label>
        <p class="hint" id="fsc"></p>
        <label class="chk" style="margin-top:8px"><input type="checkbox" id="fml" disabled> Invia anche il messaggio per email</label>`;
      $('#fev').onchange = () => { const e = P.eventi[$('#fev').value]; if (!e) return; $('#fda').value = e.giorno; $('#fo').value = e.inizio || ''; $('#fav').value = e.titolo || ''; scad(); };
      $('#fcz').onchange = async () => {
        const c = CL[$('#fcz').value]; if (!c) return;
        $('#fda').value = c.data; $('#fo').value = c.ora || ''; $('#fav').value = String(c.titolo || '').replace(/^\s*(partita\s+)?(vs\.?|contro)\s+/i, ''); scad();
        $('#ms').disabled = true; $('#me').textContent = '';
        try {
          const R = (await post({ action: 'convoca', op: 'dettaglio', id: c.id, base: new URL('conferma.html', location.href).href })).data.righe;
          // spuntati chi ha detto «Ci sarà», poi chi non ha risposto, fino a 15
          const ids = R.filter(r => r.risposta === 'Sì').concat(R.filter(r => !r.risposta)).slice(0, 15).map(r => String(r.pid));
          md.querySelectorAll('#fcv input').forEach(x => x.checked = ids.includes(x.dataset.a)); conta();
        } catch (e) { $('#me').textContent = 'Convocati non caricati: ' + e.message; }
        $('#ms').disabled = false;
      };
      $('#fda').onchange = scad; $('#fo').oninput = scad; $('#fh').onchange = scad;
      $('#fall').onclick = () => { md.querySelectorAll('#fcv input').forEach((x, i) => x.checked = i < 15); conta(); };
      $('#fnon').onclick = () => { md.querySelectorAll('#fcv input').forEach(x => x.checked = false); conta(); };
      md.querySelectorAll('#fcv input').forEach(x => x.onchange = conta);
      $('#fgn').onchange = () => { $('#fal').hidden = $('#fgn').value !== '__altro'; mailOk(); };
      $('#fgc').oninput = mailOk;
      conta(); scad(); $('#ms').disabled = false;
    };
    $('#fg').onchange = carica; carica();

    $('#ms').onclick = async () => {
      $('#me').textContent = '';
      const ids = [...md.querySelectorAll('#fcv input:checked')].map(x => x.dataset.a);
      const avv = $('#fav').value.trim(), data = $('#fda').value, ora = $('#fo').value, g = $('#fgn').value;
      if (!avv) return $('#me').textContent = 'Scrivi l’avversario.';
      if (!data || !ora) return $('#me').textContent = 'Indica data e ora della partita.';
      if (!ids.length) return $('#me').textContent = 'Scegli almeno un convocato.';
      if (ids.length > 15) return $('#me').textContent = 'Massimo 15 convocati.';
      if (!g) return $('#me').textContent = 'Scegli chi riceve il link.';
      const gen = g === '__altro' ? { nome: $('#fgnm').value, contatto: $('#fgc').value } : { id: g };
      if (g === '__altro' && !gen.nome.trim()) return $('#me').textContent = 'Scrivi il nome di chi riceve il link.';
      $('#ms').disabled = true;
      try {
        const r = await call({ op: 'crea', gruppo: $('#fg').value, avv, data, ora, base: BASE(), ore: +$('#fh').value, convocati: ids, genitore: gen, mail: $('#fml').checked });
        md.remove(); refPage(++viewSeq); refLink(r, 'Link pronto');
      } catch (e) { $('#me').textContent = e.message; $('#ms').disabled = false; }
    };
  }

  /* ============================ REVISIONE ============================ */
  async function refRev(x) {
    const seq = ++viewSeq; $('#msg').innerHTML = LD(); $('#out').innerHTML = '';
    try {
      const d = await call({ op: 'dati', r: x.r, id: x.id });
      if (seq !== viewSeq) return;
      $('#msg').textContent = '';
      const rv = (d.fin && d.fin.rev) || {}, f = d.fin || {};
      RV = { x: x, inv: d.inv, conv: d.convocati, ev: d.eventi.map(e => Object.assign({}, e)), fin: f, corr: d.corretto, nOr: d.nOriginali, ctrl: d.controlli || [],
        dirty: false, sd: false, fp: '', fq: 0, sel: '', mode: '', pend: null, aq: 1, ap: d.convocati[0] ? d.convocati[0].pk : '',
        sa: rv.sa != null ? rv.sa : (f.sa != null ? f.sa : ''), sb: rv.sb != null ? rv.sb : (f.sb != null ? f.sb : ''), nt: rv.nota || '' };
      refRevDraw();
    } catch (e) { if (seq === viewSeq) err(e); }
  }
  const ourPts = ev => ev.reduce((s, e) => s + (e.k === 'shot' && e.r ? e.v : e.k === 'ft' && e.r ? 1 : 0), 0);
  function courtSvg(dots, pend) {
    const L = 'fill="none" stroke="#6f7bb0" stroke-width="7"';
    return '<svg id="rvct" viewBox="-30 -30 1560 1160" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Metà campo" style="width:100%;height:auto;display:block;touch-action:manipulation">'
      + '<rect x="0" y="0" width="1500" height="1400" ' + L + '/><rect x="505" y="0" width="490" height="580" ' + L + '/>'
      + '<path d="M570 580 A180 180 0 0 0 930 580" ' + L + '/><path d="M570 580 A180 180 0 0 1 930 580" ' + L + ' stroke-dasharray="22 18"/>'
      + '<path d="M625 120 V157.5 A125 125 0 0 0 875 157.5 V120" ' + L + '/><path d="M90 0 V299 A675 675 0 0 0 1410 299 V0" ' + L + '/>'
      + '<path d="M660 120 H840 M750 120 V135" ' + L + ' stroke-width="11"/><circle cx="750" cy="157.5" r="22.5" ' + L + ' stroke="#d9b52a"/>' + dots + (pend || '') + '</svg>';
  }
  function dotSvg(s, sel) {
    const ring = s.id === sel ? `<circle cx="${s.x}" cy="${s.y}" r="52" fill="none" stroke="#ffd93a" stroke-width="9"/>` : '';
    return ring + (s.r
      ? `<circle cx="${s.x}" cy="${s.y}" r="30" fill="#2ecc71" fill-opacity=".9" stroke="#06240f" stroke-width="5"/><text x="${s.x}" y="${s.y + 11}" fill="#06240f" font-size="32" font-weight="900" text-anchor="middle" style="pointer-events:none">${esc(s.n)}</text>`
      : `<path d="M${s.x - 24} ${s.y - 24} L${s.x + 24} ${s.y + 24} M${s.x + 24} ${s.y - 24} L${s.x - 24} ${s.y + 24}" stroke="#ff5d6c" stroke-width="14" stroke-linecap="round"/><text x="${s.x + 34}" y="${s.y - 26}" fill="#ff9aa5" font-size="30" font-weight="900" style="pointer-events:none">${esc(s.n)}</text>`);
  }
  function refRevDraw() {
    const y0 = window.scrollY, R = RV, N = {}; R.conv.forEach(p => N[p.pk] = p);
    const nm = pk => N[pk] ? '#' + (N[pk].n || '?') + ' ' + N[pk].nm : pk;
    const shots = R.ev.filter(e => e.k === 'shot' && (!R.fp || e.pk === R.fp) && (!R.fq || e.q === R.fq));
    const se = R.ev.find(e => e.id === R.sel && e.k === 'shot');
    const our = ourPts(R.ev), sort = R.conv.slice().sort((a, b) => (parseInt(a.n) || 999) - (parseInt(b.n) || 999));
    const QS = [1, 2, 3, 4, 5, 6];
    const qsel = (id, v) => `<select id="${id}">${QS.map(q => `<option value="${q}"${q === v ? ' selected' : ''}>${qlab(q)}</option>`).join('')}</select>`;
    const psel = (id, v) => `<select id="${id}">${sort.map(p => `<option value="${esc(p.pk)}"${p.pk === v ? ' selected' : ''}>${esc(nm(p.pk))}</option>`).join('')}</select>`;
    const pend = R.pend ? `<circle cx="${R.pend.x}" cy="${R.pend.y}" r="48" fill="none" stroke="#ffd93a" stroke-width="10"/><circle cx="${R.pend.x}" cy="${R.pend.y}" r="12" fill="#ffd93a"/><text x="${R.pend.x}" y="${Math.max(60, R.pend.y - 68)}" fill="#ffd93a" font-size="54" font-weight="900" text-anchor="middle" style="pointer-events:none">${is3(R.pend.x, R.pend.y) ? 3 : 2} PUNTI</text>` : '';
    /* statistiche per giocatore */
    const P = {}; R.conv.forEach(p => P[p.pk] = { p: p, pt: 0, m2: 0, a2: 0, m3: 0, a3: 0, fm: 0, fa: 0, f: 0 });
    R.ev.forEach(e => { const x = P[e.pk]; if (!x) return;
      if (e.k === 'shot') { if (e.v === 3) { x.a3++; if (e.r) { x.m3++; x.pt += 3; } } else { x.a2++; if (e.r) { x.m2++; x.pt += 2; } } }
      else if (e.k === 'ft') { x.fa++; if (e.r) { x.fm++; x.pt++; } } else if (e.k === 'foul') x.f++; });
    const sec = R.fin.sec || {};
    const evTxt = e => { const n = nm(e.pk);
      if (e.k === 'shot') return n + ' · ' + e.v + ' pt ' + (e.r ? 'segnato' : 'sbagliato');
      if (e.k === 'ft') return n + ' · tiro libero ' + (e.r ? 'segnato' : 'sbagliato');
      if (e.k === 'foul') return n + ' · fallo ' + (FL[e.fl] || '');
      if (e.k === 'to') return 'Timeout'; if (e.k === 'opp') return 'Avversari +' + e.pts;
      if (e.k === 'lineup') return 'Cambio quintetto (' + (e.on || []).length + ' in campo)';
      return 'Fine ' + qlab(e.q); };
    const log = R.ev.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0));
    const rich = canOpen();
    $('#out').innerHTML = `<button class="back bkp" id="rvb">← Referti</button>
      <h2 style="margin:0 0 4px">${esc(R.inv.gruppo)} vs ${esc(R.inv.avv)}</h2>
      <p class="hint">${esc(fiso(R.inv.data))}${R.inv.ora ? ' ore ' + esc(R.inv.ora) : ''} · affidato a ${esc(R.inv.genitore)} · ${R.nOr} eventi inviati${R.corr ? ' · <b>con le tue correzioni</b>' : ''}</p>
      ${R.ctrl.length ? `<div class="ko"><b>Controlli (${R.ctrl.length})</b><br>${R.ctrl.map(esc).join('<br>')}</div>` : '<div class="ok" style="font-size:15px;padding:8px">✓ Nessuna incoerenza trovata</div>'}
      <div class="card" style="padding:10px 14px"><b>Punteggio finale</b> <span class="hint">· punti dai tiri registrati: <b>${our}</b></span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><label class="fl" style="flex:1 1 90px;margin:0">Noi<input id="rvsa" type="number" min="0" value="${esc(R.sa)}"></label><label class="fl" style="flex:1 1 90px;margin:0">Avversari<input id="rvsb" type="number" min="0" value="${esc(R.sb)}"></label><label class="fl" style="flex:3 1 200px;margin:0">Nota tua (facoltativa)<input id="rvnt" maxlength="300" value="${esc(R.nt)}"></label></div></div>
      <h3>Mappa dei tiri</h3>
      <div class="tools"><select id="rvfp"><option value="">Tutti i giocatori</option>${sort.map(p => `<option value="${esc(p.pk)}"${R.fp === p.pk ? ' selected' : ''}>${esc(nm(p.pk))}</option>`).join('')}</select>
        <select id="rvfq"><option value="0">Tutti i quarti</option>${QS.map(q => `<option value="${q}"${R.fq === q ? ' selected' : ''}>${qlab(q)}</option>`).join('')}</select>
        <button class="rst${R.mode === 'add' ? ' on' : ''}" data-rv="addshot">＋ Aggiungi tiro</button></div>
      <p class="hint" style="margin:0 2px 6px">${R.mode === 'add' ? 'Scegli giocatore e quarto qui sotto, poi tocca il campo dove è partito il tiro.' : R.mode === 'move' ? 'Tocca il campo dove spostare il tiro selezionato.' : 'Tocca un tiro per correggerlo. ' + shots.length + ' tiri mostrati.'}</p>
      ${R.mode === 'add' ? `<div class="tools">${psel('rvap', R.ap)}${qsel('rvaq', R.aq)}${R.pend ? '<button class="rst" data-rv="padd" data-v="1" style="background:#c6e0b4">● Segnato</button><button class="rst" data-rv="padd" data-v="0" style="background:#f8cbad">✕ Sbagliato</button>' : ''}</div>` : ''}
      <div class="mappa">${courtSvg(shots.map(s => dotSvg(s, R.sel)).join(''), pend)}</div>
      ${se ? `<div class="card" style="margin-top:8px;padding:10px 14px"><b>${esc(nm(se.pk))}</b> · ${qlab(se.q)} · ${se.v} pt · ${se.r ? 'segnato' : 'sbagliato'}
        <div class="tools" style="margin:8px 0 0"><button class="rst" data-rv="flip">⇄ ${se.r ? 'Sbagliato' : 'Segnato'}</button><button class="rst${R.mode === 'move' ? ' on' : ''}" data-rv="move">✥ Sposta</button><button class="rst" data-rv="del" style="background:#f8cbad">🗑 Elimina</button><button class="rst" data-rv="done">Chiudi</button></div>
        <div class="tools" style="margin:0">${QS.map(q => `<button class="rst${se.q === q ? ' on' : ''}" data-rv="q" data-v="${q}">${qlab(q)}</button>`).join('')}</div></div>` : ''}
      <details class="grp" style="margin-top:10px"><summary>Aggiungi un libero o un fallo mancante</summary><div class="tools">${psel('rvbp', R.ap)}${qsel('rvbq', R.aq)}
        <button class="rst" data-rv="aft" data-v="1">Libero ●</button><button class="rst" data-rv="aft" data-v="0">Libero ✕</button><button class="rst" data-rv="afl">Fallo</button></div></details>
      <h3>Giocatori</h3><div class="card"><table><tr><th>Giocatore</th><th>Pt</th><th>2P</th><th>3P</th><th>TL</th><th>Falli</th><th>Min</th></tr>
        ${sort.map(p => { const x = P[p.pk]; return `<tr><td>${esc(nm(p.pk))}</td><td><b>${x.pt}</b></td><td>${x.m2}/${x.a2}</td><td>${x.m3}/${x.a3}</td><td>${x.fm}/${x.fa}</td><td>${x.f}</td><td>${sec[p.pk] != null ? mm(sec[p.pk]) : '–'}</td></tr>`; }).join('')}</table></div>
      <details class="grp"><summary>Tutti gli eventi (${log.length})</summary><div class="card"><table><tr><th>Q</th><th>Tempo</th><th>Evento</th><th></th></tr>
        ${log.map(e => `<tr><td>${qlab(e.q)}</td><td>${mm(e.c)}</td><td>${esc(evTxt(e))}</td><td style="white-space:nowrap">${e.k === 'shot' || e.k === 'ft' ? `<button class="mini" data-rv="evflip" data-v="${esc(e.id)}">⇄</button>` : ''}<button class="mini d" data-rv="evdel" data-v="${esc(e.id)}">🗑</button></td></tr>`).join('')}</table></div></details>
      <div class="pr-f"><b id="rvst">${R.dirty || R.sd ? 'Modifiche non ancora salvate' : ''}</b>
        ${R.corr ? '<button class="rst" data-rv="restore">↩ Ripristina originale</button>' : ''}<button class="rst" data-rv="reopen">Riapri al genitore</button>
        <button class="rst" data-rv="save"${R.dirty || R.sd ? '' : ' disabled'}>Salva correzioni</button><button class="rst" data-rv="conf" style="background:var(--yel);font-weight:700">✓ Conferma e scrivi in Tiri</button></div>`;
    window.scrollTo(0, y0);

    /* ---- collegamenti ---- */
    const touch = () => { R.dirty = true; };
    const rd = () => refRevDraw();
    $('#rvfp').onchange = e => { R.fp = e.target.value; R.sel = ''; rd(); };
    $('#rvfq').onchange = e => { R.fq = +e.target.value; R.sel = ''; rd(); };
    $('#rvsa').oninput = e => { R.sa = e.target.value; R.sd = true; };
    $('#rvsb').oninput = e => { R.sb = e.target.value; R.sd = true; };
    $('#rvnt').oninput = e => { R.nt = e.target.value; R.sd = true; };
    ['rvap', 'rvbp'].forEach(i => { if ($('#' + i)) $('#' + i).onchange = e => { R.ap = e.target.value; }; });
    ['rvaq', 'rvbq'].forEach(i => { if ($('#' + i)) $('#' + i).onchange = e => { R.aq = +e.target.value; }; });
    $('#rvb').onclick = () => { if ((R.dirty || R.sd) && !confirm('Hai modifiche non salvate. Uscire?')) return; refPage(++viewSeq); };
    const sv = $('#rvct');
    sv.onclick = ev => {
      const p = sv.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(sv.getScreenCTM().inverse());
      const x = Math.max(0, Math.min(1500, q.x)), y = Math.max(0, Math.min(1100, q.y));
      if (R.mode === 'add') { R.pend = { x: Math.round(x), y: Math.round(y) }; return rd(); }
      if (R.mode === 'move' && se) { se.x = Math.round(x); se.y = Math.round(y); se.v = is3(x, y) ? 3 : 2; se.u = (se.u || 0) + 1; R.mode = ''; touch(); return rd(); }
      let best = null, bd = 1e9; shots.forEach(s => { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = s; } });
      R.sel = best && bd <= 90 ? best.id : ''; R.mode = ''; rd();
    };
    const add = (k, o) => { const e = Object.assign({ id: nid('c'), k: k, q: R.aq, c: 0, ts: Date.now(), u: 1 }, o); R.ev.push(e); touch(); };
    const num = pk => (N[pk] && N[pk].n) || '';
    document.querySelectorAll('#out [data-rv]').forEach(b => b.onclick = async () => {
      const a = b.dataset.rv, v = b.dataset.v;
      if (a === 'addshot') { R.mode = R.mode === 'add' ? '' : 'add'; R.pend = null; R.sel = ''; return rd(); }
      if (a === 'padd') { if (!R.pend) return; add('shot', { pk: R.ap, n: num(R.ap), r: +v, v: is3(R.pend.x, R.pend.y) ? 3 : 2, sid: nid('a'), x: R.pend.x, y: R.pend.y }); R.pend = null; return rd(); }
      if (a === 'aft') { add('ft', { pk: R.ap, n: num(R.ap), r: +v }); return rd(); }
      if (a === 'afl') { add('foul', { pk: R.ap, n: num(R.ap), fl: 'P' }); return rd(); }
      if (a === 'flip' && se) { se.r = se.r ? 0 : 1; se.u = (se.u || 0) + 1; touch(); return rd(); }
      if (a === 'move') { R.mode = R.mode === 'move' ? '' : 'move'; return rd(); }
      if (a === 'q' && se) { se.q = +v; se.u = (se.u || 0) + 1; touch(); return rd(); }
      if (a === 'del' && se) { R.ev = R.ev.filter(e => e.id !== se.id); R.sel = ''; R.mode = ''; touch(); return rd(); }
      if (a === 'done') { R.sel = ''; R.mode = ''; return rd(); }
      if (a === 'evflip') { const e = R.ev.find(z => z.id === v); if (e) { e.r = e.r ? 0 : 1; e.u = (e.u || 0) + 1; touch(); } return rd(); }
      if (a === 'evdel') { if (!confirm('Eliminare questo evento?')) return; R.ev = R.ev.filter(e => e.id !== v); if (R.sel === v) R.sel = ''; touch(); return rd(); }
      if (a === 'save') return refSalva(true);
      if (a === 'restore') return refRestore();
      if (a === 'reopen') { if ((R.dirty || R.sd) && !confirm('Le modifiche non salvate andranno perse. Continuare?')) return; return refRiapri(R.x); }
      if (a === 'conf') return refConferma();
    });
  }
  async function refSalva(redraw) {
    const R = RV, body = { op: 'salva', r: R.x.r, id: R.x.id, eventi: R.ev };
    if (R.sd) body.fin = { sa: R.sa === '' ? 0 : R.sa, sb: R.sb === '' ? 0 : R.sb, nota: R.nt };
    document.querySelectorAll('.pr-f button').forEach(x => x.disabled = true);
    try {
      const d = await call(body);
      R.ctrl = d.controlli || []; R.dirty = false; R.sd = false; R.corr = true; R.nOr = R.nOr;
      if (redraw) refRevDraw();
      return true;
    } catch (e) { err(e); document.querySelectorAll('.pr-f button').forEach(x => x.disabled = false); return false; }
  }
  async function refRestore() {
    if (!confirm('Ripristinare gli eventi originali del genitore?\nLe tue correzioni vengono scartate.')) return;
    $('#msg').innerHTML = LD('Ripristino…');
    try { await call({ op: 'ripristina', r: RV.x.r, id: RV.x.id }); await refRev(RV.x); }
    catch (e) { err(e); }
  }
  async function refConferma() {
    const R = RV;
    if ((R.dirty || R.sd) && !(await refSalva(false))) return;
    document.querySelectorAll('.pr-f button').forEach(x => x.disabled = true);
    try {
      let d = await call({ op: 'conferma', r: R.x.r, id: R.x.id });
      if (!d.confermato) {
        R.ctrl = d.controlli || [];
        if (!confirm('Ci sono controlli da verificare:\n\n- ' + R.ctrl.join('\n- ') + '\n\nConfermare comunque?')) { refRevDraw(); return; }
        d = await call({ op: 'conferma', r: R.x.r, id: R.x.id, forza: true });
      }
      await refPage(++viewSeq);
      $('#msg').innerHTML = '<div class="ok">✓ Referto confermato: ' + d.righe + ' righe scritte in Tiri</div>';
    } catch (e) { err(e); refRevDraw(); }
  }

  window.refPage = refPage;
})();
