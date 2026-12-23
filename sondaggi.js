/* =====================================================================
   DISPONIBILITÀ E SONDAGGI RAPIDI - interfaccia del gestionale
   Da caricare DOPO convocazioni.js (usa WA_ICON, waNum, CV, convForm):
   <script src="convocazioni.js"></script><script src="sondaggi.js"></script>
   ===================================================================== */
const SD = { d: null, sel: null, f: { q: '', r: '' } };
const SDB = () => new URL('sondaggio.html', location.href).href;
// da dove si è arrivati al dettaglio: 'conv' = pagina Convocazioni, 'sond' = pagina Sondaggi
const sdBack = () => SD.ctx === 'conv' ? convPage(++viewSeq) : sondPage(++viewSeq);

// pulsante «Sondaggi» visibile a chi vede «Presenze»
(function () {
  const o = navVis;
  navVis = function () { o(); const b = $('#nav [data-a=sondaggi]'); if (b) b.hidden = $('#nav [data-a=presenze]').hidden; };
})();
// la voce di menu apre la pagina senza toccare load() in index.html
(function () {
  const o = load;
  load = function (a) {
    if (a === 'sondaggi') { const seq = ++viewSeq; document.body.classList.remove('calw'); return sondPage(seq); }
    return o.apply(this, arguments);
  };
})();
// «Crea convocazione dai disponibili»: convForm accetta valori iniziali, senza modificare convocazioni.js
(function () {
  const o = convForm;
  convForm = async function (pre) {
    o();
    if (!pre) return;
    const set = (id, v) => { const e = $('#' + id); if (e && v) e.value = v; };
    set('cvt', pre.titolo); set('cvd', pre.data); set('cvo', pre.ora); set('cvl', pre.luogo);
    const wait = () => new Promise(ok => {
      const el = $('#cva'); if (!el) return ok();
      const mo = new MutationObserver(() => { if (el.querySelector('[data-a]') || !/Caricamento/.test(el.textContent)) { mo.disconnect(); ok(); } });
      mo.observe(el, { childList: true, characterData: true, subtree: true });
      setTimeout(() => { mo.disconnect(); ok(); }, 8000);
    });
    await wait();
    const g = $('#cvg');
    if (g && pre.gruppo && g.value !== pre.gruppo && [...g.options].some(x => x.value === pre.gruppo)) { g.value = pre.gruppo; g.dispatchEvent(new Event('change')); await wait(); }
    if (pre.ids) document.querySelectorAll('#md [data-a]').forEach(x => x.checked = pre.ids.indexOf(x.dataset.a) >= 0);
  };
})();

const sdCls = (s, o) => s.tipo === 'Disponibilità' ? (o === 'Disponibile' ? 'k' : o === 'Non disponibile' ? 'r' : 'o') : '';
const sdChip = (s, o, n) => `<span class="b ${sdCls(s, o)}"${sdCls(s, o) ? '' : ' style="background:#e6e8f0"'}>${esc(o)} ${n}</span>`;
const sdQuando = s => (s.data ? iFull(s.data) + (s.ora ? ' ore ' + s.ora : '') : '');

async function sondPage(seq) {
  SD.ctx = 'sond';
  $('#msg').innerHTML = LD(); $('#out').innerHTML = '';
  try {
    const r = await post({ action: 'sondaggio', op: 'lista' });
    if (seq !== viewSeq) return;
    $('#msg').textContent = ''; setU(r.user); SD.d = r.data; sondDraw();
  } catch (e) { if (seq === viewSeq) err(e); }
}

function sondDraw() {
  const L = SD.d.lista.filter(x => x.tipo !== 'Disponibilità'); // le disponibilità stanno nella pagina Convocazioni
  $('#out').innerHTML = `<div class="tools"><button class="rst" id="sdn2" style="background:var(--yel);font-weight:700">+ Sondaggio rapido</button><button class="rst" id="sdr">↻ Aggiorna</button></div>`
    + (L.length ? L.map(x => `<div class="bc${x.chiuso ? ' old' : ''}" data-sd="${esc(x.id)}" style="cursor:pointer">
        <div class="bh">${esc(x.titolo)} <span class="b" style="background:#dbeafe">${esc(x.tipo)}</span>${x.chiuso ? '<span class="b" style="background:#e6e8f0">Chiuso</span>' : ''}</div>
        <div class="bm">${x.gruppo === 'Tutti' ? 'Tutta la società' : esc(x.gruppo)}${sdQuando(x) ? ' · ' + esc(sdQuando(x)) : ''}${x.luogo ? ' · ' + esc(x.luogo) : ''} · hanno risposto ${x.ris}/${x.tot}</div>
        ${x.opzioni.map(o => sdChip(x, o, x.conta[o] || 0)).join(' ')}</div>`).join('')
      : '<p style="text-align:center;color:#5b6280">Nessun sondaggio. Creane uno con il pulsante qui sopra.</p>');
  $('#sdn2').onclick = () => sondForm('Sondaggio');
  $('#sdr').onclick = () => sondPage(++viewSeq);
  document.querySelectorAll('[data-sd]').forEach(b => b.onclick = () => sondDet(b.dataset.sd));
}

async function sondDet(id) {
  const seq = ++viewSeq; $('#msg').innerHTML = LD(); $('#out').innerHTML = '';
  try {
    const r = await post({ action: 'sondaggio', op: 'dettaglio', id, base: SDB() });
    if (seq !== viewSeq) return;
    $('#msg').textContent = ''; setU(r.user);
    if (!SD.sel || SD.sel.sond.id !== id) SD.f = { q: '', r: '' };
    SD.sel = r.data; sondDetDraw();
  } catch (e) { if (seq === viewSeq) err(e); }
}

const sdPos = (s, v) => (s.pos || []).indexOf(v) >= 0;

function sondDetDraw(msg) {
  const d = SD.sel, s = d.sond, R = d.righe, disp = s.tipo === 'Disponibilità', F = SD.f;
  const somma = L => L.reduce((t, r) => t + (r.risposta && sdPos(s, r.risposta) ? (Number(r.numero) || 0) : 0), 0);
  const ad = R.filter(r => r.risposta && sdPos(s, r.risposta)), pers = somma(R);
  const nr = R.filter(r => !r.risposta).length, nuovi = R.filter(r => !r.risposta && !r.invio).length, soll = nr - nuovi;
  const okc = R.filter(r => r.risposta === 'Disponibile' || r.risposta === 'Forse').length;
  const tile = o => {
    const x = R.filter(r => r.risposta === o), p = s.numero && sdPos(s, o) ? somma(x) : null;
    return `<div class="t"><small>${esc(o)}</small><b>${x.length}</b>${p !== null ? `<small>${p} persone</small>` : ''}</div>`;
  };
  $('#out').innerHTML = `<button class="back bkp" id="sdb">← ${SD.ctx === 'conv' ? 'Convocazioni' : 'Sondaggi'}</button>
    <h2 style="margin:0 0 4px">${esc(s.titolo)}</h2>
    <p class="hint" style="font-size:14px;margin:0 0 4px">${esc(s.tipo)} · ${s.gruppo === 'Tutti' ? 'tutta la società' : esc(s.gruppo)}${sdQuando(s) ? ' · ' + esc(sdQuando(s)) : ''}${s.luogo ? ' · ' + esc(s.luogo) : ''}${s.chiuso ? ' · <b>chiuso</b>' : ''}</p>
    ${disp ? '' : `<p style="margin:0 0 8px"><b>${esc(s.domanda)}</b></p>`}
    <div class="dk">${s.opzioni.map(tile).join('')}<div class="t"><small>In attesa</small><b>${nr}</b></div>${s.numero
      ? `<div class="t nv"><small>Persone che aderiscono</small><b>${pers}</b><small>da ${ad.length} risposte positive</small></div>`
      : disp ? '' : `<div class="t nv"><small>Aderenti</small><b>${ad.length}</b></div>`}</div>
    <div class="tools"><button class="rst" id="sdm" style="background:var(--yel);font-weight:700"${nuovi && !s.chiuso ? '' : ' disabled'}>✉ Email a chi non l’ha ancora ricevuta (${nuovi})</button>
      <button class="rst" id="sds"${soll && !s.chiuso ? '' : ' disabled'}>↻ Sollecita chi non ha risposto (${soll})</button>
      ${disp && s.gruppo !== 'Tutti' ? `<button class="rst" id="sdc"${okc ? '' : ' disabled'}>🏀 Crea convocazione dai disponibili (${okc})</button>` : ''}
      <button class="rst" id="sdp">🖨 Stampa / PDF</button><button class="rst" id="sdu">↻ Aggiorna</button><button class="rst" id="sdx" style="background:#f8cbad;margin-left:auto">🗑 Elimina</button></div>
    <div class="tools"><input id="sdq" type="search" placeholder="🔍 Cerca atleta…" value="${esc(F.q)}" autocomplete="off">
      <select id="sdf"><option value="">Tutte le risposte</option><option value="__ad"${F.r === '__ad' ? ' selected' : ''}>Solo chi aderisce</option>${s.opzioni.map(o => `<option value="${esc(o)}"${F.r === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}<option value="__nr"${F.r === '__nr' ? ' selected' : ''}>In attesa</option></select></div>
    <div id="sdst">${msg || ''}</div><div id="sdcnt" class="hint" style="margin:0 2px 6px"></div><div id="sdtab"></div>
    <p class="hint">Il menu «Imposta…» serve per inserire a mano una risposta ricevuta per telefono o messaggio. «Stampa / PDF» usa il filtro scelto.</p>`;

  const note = (t, ok) => { $('#sdst').innerHTML = `<div class="${ok ? 'ok' : 'ko'}" style="${ok ? 'font-size:15px;padding:10px' : ''}">${t}</div>`; };
  const invia = async (ids, sollecito, btn) => {
    if (btn) btn.disabled = true;
    try {
      const x = (await post({ action: 'sondaggio', op: 'invia', id: s.id, ids, sollecito: !!sollecito, base: SDB() })).data;
      await sondDet(s.id);
      sondDetDraw('<div class="ok" style="font-size:15px;padding:10px">✓ Email inviate: ' + x.sent + (x.skip.length ? '</div><div class="ko">Senza email in anagrafica (usa WhatsApp): ' + esc(x.skip.join(', ')) : '') + '</div>');
    } catch (e) { note(esc(e.message), false); if (btn) btn.disabled = false; }
  };

  let cur = [];
  const tab = () => {
    const q = norm(F.q).split(/\s+/).filter(Boolean);
    cur = R.map((r, i) => ({ r, i })).filter(({ r }) =>
      (!F.r || (F.r === '__ad' ? r.risposta && sdPos(s, r.risposta) : F.r === '__nr' ? !r.risposta : r.risposta === F.r)) && q.every(w => norm(r.nome).includes(w)));
    $('#sdcnt').textContent = cur.length + (cur.length === 1 ? ' atleta' : ' atleti') + (cur.length !== R.length ? ' su ' + R.length : '')
      + (s.numero ? ' · ' + somma(cur.map(x => x.r)) + ' persone che aderiscono in questo elenco' : '');
    $('#sdtab').innerHTML = cur.length ? `<div class="card"><table class="rt"><tr class="hd"><th>Atleta</th><th>Risposta</th>${s.numero ? '<th>Persone</th>' : ''}<th>Nota</th><th>Chi ha risposto</th><th>Quando</th><th></th></tr>`
      + cur.map(({ r, i }) => `<tr><td data-l="Atleta"><b>${esc(r.nome)}</b>${r.invio ? '<br><small style="color:#5b6280">email inviata il ' + esc(r.invio) + '</small>' : ''}</td>
        <td data-l="Risposta">${r.risposta ? sdChip(s, r.risposta, '').replace(/ <\/span>$/, '</span>') : '<span class="b o">In attesa</span>'}</td>
        ${s.numero ? `<td data-l="Persone">${r.risposta && sdPos(s, r.risposta) && r.numero !== '' ? esc(r.numero) : ''}</td>` : ''}
        <td data-l="Nota">${esc(r.nota)}</td><td data-l="Chi ha risposto">${r.risposta && r.da ? esc(r.da) : ''}</td><td data-l="Quando">${esc(r.quando)}</td>
        <td class="ac" style="white-space:nowrap"><button class="mini wa" data-w="${i}" title="Apri WhatsApp con il messaggio pronto" aria-label="Invia su WhatsApp">${WA_ICON}</button><button class="mini" data-m="${i}" title="Invia email"${r.dest.some(z => z.email) && !s.chiuso ? '' : ' disabled'}>✉</button><button class="mini" data-k="${i}" title="Copia link">🔗</button>
        <select data-s="${i}" title="Inserisci la risposta a mano" style="font-size:14px;max-width:130px;margin-left:6px"><option value="">Imposta…</option>${s.opzioni.map(o => `<option>${esc(o)}</option>`).join('')}<option value="__">↺ Azzera</option></select></td></tr>`).join('')
      + '</table></div>' : '<p style="text-align:center;color:#5b6280">Nessun risultato con questo filtro.</p>';
    document.querySelectorAll('#sdtab [data-m]').forEach(b => b.onclick = () => invia([R[b.dataset.m].pid], false, b));
    document.querySelectorAll('#sdtab [data-w]').forEach(b => b.onclick = () => {
      const r = R[b.dataset.w];
      const t = disp
        ? 'Buongiorno, chiediamo la disponibilità di ' + r.nome + ' per: ' + s.titolo + ' (' + s.gruppo + ')' + (s.data ? ' ' + iFull(s.data) : '') + (s.ora ? ' ore ' + s.ora : '') + (s.luogo ? ' - ' + s.luogo : '') + '. Rispondi qui: ' + r.link
        : 'Buongiorno, ' + s.titolo + ': ' + s.domanda + ' (per ' + r.nome + '). Rispondi qui: ' + r.link;
      const n = waNum((r.dest.find(z => waNum(z.cell)) || {}).cell);
      window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
    });
    document.querySelectorAll('#sdtab [data-k]').forEach(b => b.onclick = async () => {
      try { await navigator.clipboard.writeText(R[b.dataset.k].link); note('Link copiato.', true); } catch (e) { note('Copia non riuscita: ' + esc(R[b.dataset.k].link), false); }
    });
    document.querySelectorAll('#sdtab [data-s]').forEach(sel => sel.onchange = async () => {
      const r = R[sel.dataset.s]; let v = sel.value, n = '';
      if (!v) return;
      if (v === '__') v = '';
      else if (s.numero && sdPos(s, v)) { n = prompt('Quante persone?', '1'); if (n === null) { sel.value = ''; return; } }
      try { await post({ action: 'sondaggio', op: 'imposta', id: s.id, pid: r.pid, risposta: v, numero: n }); sondDet(s.id); }
      catch (e) { note(esc(e.message), false); sel.value = ''; }
    });
  };

  const stampa = () => {
    const opt = $('#sdf').selectedOptions[0].text, L = cur.map(x => x.r), p = s.numero;
    const cap = (F.r || F.q) ? 'Elenco: ' + esc(opt) + (F.q ? ' · «' + esc(F.q) + '»' : '') : 'Elenco completo';
    const rig = L.map(r => `<tr><td>${esc(r.nome)}</td><td>${esc(r.risposta || 'In attesa')}</td>${p ? `<td class="c">${r.risposta && sdPos(s, r.risposta) && r.numero !== '' ? esc(r.numero) : ''}</td>` : ''}<td>${esc(r.nota)}</td></tr>`).join('');
    const rie = s.opzioni.map(o => { const x = R.filter(r => r.risposta === o); return `<tr><td>${esc(o)}</td><td class="c">${x.length}</td>${p ? `<td class="c">${sdPos(s, o) ? somma(x) : ''}</td>` : ''}</tr>`; }).join('')
      + `<tr><td>In attesa</td><td class="c">${nr}</td>${p ? '<td></td>' : ''}</tr>`
      + (p ? `<tr class="t"><td>Totale persone che aderiscono</td><td></td><td class="c">${pers}</td></tr>` : '');
    const logo = new URL('logo.png', location.href).href;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(s.titolo)}</title><style>
      body{font-family:Arial,sans-serif;font-size:13px;color:#111;margin:24px}h3{margin:18px 0 4px;color:#222d57}
      table.g{width:100%;border-collapse:collapse}table.g th,table.g td{border-bottom:1px solid #ccc;padding:5px 6px;text-align:left}table.g th{background:#eee}
      .c{text-align:center}tr.t td{font-weight:bold;border-top:2px solid #111}.s{color:#555;font-size:11px;margin-top:18px}</style></head><body>
      <table style="width:100%"><tr><td style="width:90px;vertical-align:top"><img src="${logo}" style="height:70px"></td><td style="vertical-align:top">
      <div style="font-size:19px;font-weight:bold">${esc(s.titolo)}</div>
      <div>${esc(s.tipo)} · ${s.gruppo === 'Tutti' ? 'tutta la società' : esc(s.gruppo)}${sdQuando(s) ? ' · ' + esc(sdQuando(s)) : ''}${s.luogo ? ' · ' + esc(s.luogo) : ''}</div>
      ${disp ? '' : `<div style="color:#444;margin-top:4px">${esc(s.domanda)}</div>`}</td></tr></table>
      <h3>Riepilogo</h3><table class="g"><tr><th>Risposta</th><th class="c">Risposte</th>${p ? '<th class="c">Persone</th>' : ''}</tr>${rie}</table>
      <h3>${cap} (${L.length})</h3><table class="g"><tr><th>Atleta</th><th>Risposta</th>${p ? '<th class="c">Persone</th>' : ''}<th>Nota</th></tr>${rig}
      ${p ? `<tr class="t"><td>Totale persone che aderiscono in questo elenco</td><td></td><td class="c">${somma(L)}</td><td></td></tr>` : ''}</table>
      <p class="s">Stampato il ${new Date().toLocaleDateString('it-IT')} dal gestionale</p></body></html>`;
    const m = document.createElement('div'); m.id = 'md';
    m.innerHTML = `<div class="box w"><h2 style="margin:0">Anteprima di stampa</h2>
      <iframe id="sdfr" style="width:100%;height:60vh;border:1px solid #d5d8e6;border-radius:10px;margin-top:8px;background:#fff"></iframe>
      <p class="hint">Per ottenere il PDF scegli «Salva come PDF» come stampante.</p>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Chiudi</button><button class="rst" id="sdpr" style="background:var(--yel);font-weight:700">🖨 Stampa / Salva PDF</button></div></div>`;
    document.body.append(m); $('#sdfr').srcdoc = html; $('#mc').onclick = () => m.remove();
    $('#sdpr').onclick = () => { const w = $('#sdfr').contentWindow; w.focus(); w.print(); };
  };

  $('#sdb').onclick = sdBack;
  $('#sdu').onclick = () => sondDet(s.id);
  $('#sdx').onclick = async () => {
    if (!confirm('Eliminare «' + s.titolo + '» con tutte le risposte?\nI link già inviati smettono di funzionare.')) return;
    try { await post({ action: 'sondaggio', op: 'elimina', id: s.id }); sdBack(); } catch (e) { note(esc(e.message), false); }
  };
  $('#sdm').onclick = e => { if (confirm('Inviare l’email a ' + nuovi + ' famiglie?')) invia(null, false, e.target); };
  $('#sds').onclick = e => { if (confirm('Inviare un sollecito a ' + soll + ' famiglie che hanno già ricevuto l’email ma non hanno risposto?')) invia(null, true, e.target); };
  if ($('#sdc')) $('#sdc').onclick = () => sondConvoca();
  $('#sdp').onclick = stampa;
  $('#sdq').oninput = e => { F.q = e.target.value; tab(); };
  $('#sdf').onchange = e => { F.r = e.target.value; tab(); };
  tab();
}

async function sondConvoca() {
  const s = SD.sel.sond, ids = SD.sel.righe.filter(r => r.risposta === 'Disponibile' || r.risposta === 'Forse').map(r => r.pid);
  if (!ids.length) return;
  try { if (!CV.d) CV.d = (await post({ action: 'convoca', op: 'lista' })).data; } catch (e) { return err(e); }
  convForm({ gruppo: s.gruppo, titolo: s.titolo, data: s.data, ora: s.ora, luogo: s.luogo, ids: ids });
}

async function sondForm(tipo) {
  const disp = tipo === 'Disponibilità', G = SD.d.gruppi.concat(SD.d.tutti ? ['Tutti'] : []);
  if (!G.length) return err(new Error('Nessun gruppo disponibile.'));
  const md = document.createElement('div'); md.id = 'md';
  md.innerHTML = `<div class="box"><h2 style="margin:0">${disp ? 'Disponibilità partita/torneo' : 'Sondaggio rapido'}</h2>
    <label>Destinatari<select id="sdg">${G.map(g => `<option value="${esc(g)}">${g === 'Tutti' ? 'Tutta la società' : esc(g)}</option>`).join('')}</select></label>
    ${disp ? '<label>Dal calendario (partite e tornei)<select id="sde"><option value="">— compila a mano —</option></select></label>' : ''}
    <label>Titolo<input id="sdt" maxlength="120" placeholder="${disp ? 'es. Partita vs Varese' : 'es. Cena sociale'}"></label>
    ${disp ? '' : `<label>Domanda<textarea id="sdq" rows="2" maxlength="300" class="ta" placeholder="es. Vieni alla cena sociale del 20 giugno?"></textarea></label>
    <label>Opzioni di risposta (una per riga, da 2 a 6)<textarea id="sdo" rows="3" class="ta">Sì\nNo</textarea></label>
    <p class="hint" style="margin-top:8px">Quali risposte contano come adesione?</p><div class="wd" id="sdad"></div>
    <label class="chk" style="margin-top:8px"><input type="checkbox" id="sdn"> Chiedi anche quante persone vengono</label>
    <p class="hint" id="sdh" hidden>Con più figli nella stessa famiglia arrivano più link: per il numero di persone conta solo una risposta per famiglia.</p>`}
    <label>Data${disp ? '' : ' dell’evento (facoltativa)'}<input id="sdd" type="date" value="${disp ? iToday() : ''}"></label>
    <div style="display:flex;gap:8px"><label style="flex:1">Ora<input id="sdh2" type="time"></label><label style="flex:2">Luogo<input id="sdl" maxlength="150"></label></div>
    ${disp ? '' : '<label>Si chiude il (facoltativa)<input id="sds" type="date"></label>'}
    <p class="hint">${disp ? 'La disponibilità si chiude da sola il giorno dopo la data indicata.' : 'Senza data di chiusura il sondaggio resta aperto finché non lo elimini.'}</p>
    <p id="me" style="color:#b00;margin:8px 0"></p>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms" style="background:var(--yel);font-weight:700">Crea e prepara i link</button></div></div>`;
  document.body.append(md); $('#mc').onclick = () => md.remove();
  if (!disp) $('#sdn').onchange = () => { $('#sdh').hidden = !($('#sdn').checked && $('#sdg').value === 'Tutti'); };
  if (!disp) $('#sdg').addEventListener('change', () => $('#sdn').onchange());
  if (!disp) { // elenco delle risposte che contano come adesione, aggiornato mentre scrivi le opzioni
    const rebuild = () => {
      const on = new Set([...md.querySelectorAll('#sdad input:checked')].map(x => x.value)), had = new Set([...md.querySelectorAll('#sdad input')].map(x => x.value));
      const L = [...new Set($('#sdo').value.split('\n').map(x => x.trim()).filter(Boolean))].slice(0, 6);
      $('#sdad').innerHTML = L.map(o => `<label class="chk"><input type="checkbox" value="${esc(o)}"${(had.has(o) ? on.has(o) : !/^(no|non|nessuno|nessuna|assente|rifiuto)\b/i.test(o)) ? ' checked' : ''}> ${esc(o)}</label>`).join('');
    };
    $('#sdo').addEventListener('input', rebuild); rebuild();
  }
  if (disp) {
    let R = null;
    const carica = async () => {
      const g = $('#sdg').value; $('#sde').innerHTML = '<option value="">— compila a mano —</option>';
      if (g === 'Tutti') return;
      try { R = (await post({ action: 'documenti', op: 'rosa', gruppo: g })).data; $('#sde').innerHTML += R.eventi.map((e, i) => `<option value="${i}">${esc(fiso(e.giorno) + ' ' + (e.inizio || '') + ' · ' + e.titolo)}</option>`).join(''); } catch (e) { }
    };
    $('#sdg').addEventListener('change', carica); carica();
    $('#sde').onchange = () => { const e = R && R.eventi[$('#sde').value]; if (!e) return; $('#sdd').value = e.giorno; $('#sdh2').value = e.inizio || ''; $('#sdl').value = e.luogo || ''; $('#sdt').value = e.titolo || ''; };
  }
  $('#ms').onclick = async () => {
    $('#me').textContent = ''; $('#ms').disabled = true;
    try {
      const p = { tipo, gruppo: $('#sdg').value, titolo: $('#sdt').value, data: $('#sdd').value, ora: $('#sdh2').value, luogo: $('#sdl').value };
      if (!disp) { p.domanda = $('#sdq').value; p.opzioni = $('#sdo').value.split('\n'); p.numero = $('#sdn').checked; p.scade = $('#sds').value; p.adesioni = [...md.querySelectorAll('#sdad input:checked')].map(x => x.value); }
      const r = (await post({ action: 'sondaggio', op: 'crea', p })).data;
      md.remove(); sondDet(r.id);
    } catch (e) { $('#me').textContent = e.message; $('#ms').disabled = false; }
  };
}

// ---------- Pagina Convocazioni: passo 1 «Disponibilità», passo 2 «Convocazioni» ----------
(function () {
  const o = convDraw;
  convDraw = function () {
    o();
    const t = document.querySelector('#out .tools'); if (!t) return;
    const b = document.createElement('button');
    b.className = 'rst'; b.id = 'cvdisp'; b.style.cssText = 'background:var(--yel);font-weight:700'; b.textContent = '+ Chiedi disponibilità';
    b.onclick = async () => {
      SD.ctx = 'conv';
      try { if (!SD.d) SD.d = (await post({ action: 'sondaggio', op: 'lista' })).data; } catch (e) { return err(e); }
      sondForm('Disponibilità');
    };
    t.prepend(b);
    t.insertAdjacentHTML('afterend', '<h3 style="margin:12px 0 6px">1 · Disponibilità <small class="hint">chiedi chi può esserci</small></h3><div id="cvdl"><p class="hint">Carico…</p></div>'
      + '<h3 style="margin:16px 0 6px">2 · Convocazioni <small class="hint">conferma dei convocati</small></h3>');
    post({ action: 'sondaggio', op: 'lista' }).then(r => {
      const box = $('#cvdl'); if (!box) return;
      SD.d = r.data;
      const L = r.data.lista.filter(x => x.tipo === 'Disponibilità' && !x.chiuso);
      box.innerHTML = L.length ? L.map(x => `<div class="bc" data-sdc="${esc(x.id)}" style="cursor:pointer">
          <div class="bh">${esc(x.titolo)} <span class="b" style="background:#dbeafe">Disponibilità</span></div>
          <div class="bm">${esc(x.gruppo)}${sdQuando(x) ? ' · ' + esc(sdQuando(x)) : ''}${x.luogo ? ' · ' + esc(x.luogo) : ''} · hanno risposto ${x.ris}/${x.tot}</div>
          ${x.opzioni.map(op => sdChip(x, op, x.conta[op] || 0)).join(' ')}</div>`).join('')
        : '<p class="hint" style="margin:0 0 6px">Nessuna disponibilità aperta. Usa «+ Chiedi disponibilità» prima di convocare.</p>';
      box.querySelectorAll('[data-sdc]').forEach(c => c.onclick = () => { SD.ctx = 'conv'; sondDet(c.dataset.sdc); });
    }).catch(() => { const box = $('#cvdl'); if (box) box.innerHTML = '<p class="hint">Disponibilità non disponibili: controlla di aver aggiornato Code.gs.</p>'; });
  };
})();
