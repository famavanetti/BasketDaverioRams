/* =====================================================================
   DISPONIBILITÀ E SONDAGGI RAPIDI - interfaccia del gestionale
   Da caricare DOPO convocazioni.js (usa WA_ICON, waNum, CV, convForm):
   <script src="convocazioni.js"></script><script src="sondaggi.js"></script>
   ===================================================================== */
const SD = { d: null, sel: null };
const SDB = () => new URL('sondaggio.html', location.href).href;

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
  $('#msg').innerHTML = LD(); $('#out').innerHTML = '';
  try {
    const r = await post({ action: 'sondaggio', op: 'lista' });
    if (seq !== viewSeq) return;
    $('#msg').textContent = ''; setU(r.user); SD.d = r.data; sondDraw();
  } catch (e) { if (seq === viewSeq) err(e); }
}

function sondDraw() {
  const L = SD.d.lista;
  $('#out').innerHTML = `<div class="tools"><button class="rst" id="sdn1" style="background:var(--yel);font-weight:700">+ Disponibilità partita/torneo</button><button class="rst" id="sdn2" style="background:var(--yel);font-weight:700">+ Sondaggio rapido</button><button class="rst" id="sdr">↻ Aggiorna</button></div>`
    + (L.length ? L.map(x => `<div class="bc${x.chiuso ? ' old' : ''}" data-sd="${esc(x.id)}" style="cursor:pointer">
        <div class="bh">${esc(x.titolo)} <span class="b" style="background:#dbeafe">${esc(x.tipo)}</span>${x.chiuso ? '<span class="b" style="background:#e6e8f0">Chiuso</span>' : ''}</div>
        <div class="bm">${x.gruppo === 'Tutti' ? 'Tutta la società' : esc(x.gruppo)}${sdQuando(x) ? ' · ' + esc(sdQuando(x)) : ''}${x.luogo ? ' · ' + esc(x.luogo) : ''} · hanno risposto ${x.ris}/${x.tot}</div>
        ${x.opzioni.map(o => sdChip(x, o, x.conta[o] || 0)).join(' ')}</div>`).join('')
      : '<p style="text-align:center;color:#5b6280">Nessuna disponibilità o sondaggio. Creane uno con i pulsanti qui sopra.</p>');
  $('#sdn1').onclick = () => sondForm('Disponibilità');
  $('#sdn2').onclick = () => sondForm('Sondaggio');
  $('#sdr').onclick = () => sondPage(++viewSeq);
  document.querySelectorAll('[data-sd]').forEach(b => b.onclick = () => sondDet(b.dataset.sd));
}

async function sondDet(id) {
  const seq = ++viewSeq; $('#msg').innerHTML = LD(); $('#out').innerHTML = '';
  try {
    const r = await post({ action: 'sondaggio', op: 'dettaglio', id, base: SDB() });
    if (seq !== viewSeq) return;
    $('#msg').textContent = ''; setU(r.user); SD.sel = r.data; sondDetDraw();
  } catch (e) { if (seq === viewSeq) err(e); }
}

function sondDetDraw(msg) {
  const d = SD.sel, s = d.sond, R = d.righe, disp = s.tipo === 'Disponibilità';
  const nr = R.filter(r => !r.risposta).length, nuovi = R.filter(r => !r.risposta && !r.invio).length, soll = nr - nuovi;
  const okc = R.filter(r => r.risposta === 'Disponibile' || r.risposta === 'Forse').length;
  $('#out').innerHTML = `<button class="back bkp" id="sdb">← Sondaggi</button>
    <h2 style="margin:0 0 4px">${esc(s.titolo)}</h2>
    <p class="hint" style="font-size:14px;margin:0 0 4px">${esc(s.tipo)} · ${s.gruppo === 'Tutti' ? 'tutta la società' : esc(s.gruppo)}${sdQuando(s) ? ' · ' + esc(sdQuando(s)) : ''}${s.luogo ? ' · ' + esc(s.luogo) : ''}${s.chiuso ? ' · <b>chiuso</b>' : ''}</p>
    ${disp ? '' : `<p style="margin:0 0 8px"><b>${esc(s.domanda)}</b></p>`}
    <div class="dk">${s.opzioni.map(o => `<div class="t"><small>${esc(o)}</small><b>${d.conta[o] || 0}</b></div>`).join('')}<div class="t"><small>In attesa</small><b>${nr}</b></div>${s.numero ? `<div class="t"><small>Persone totali</small><b>${d.totNumero}</b></div>` : ''}</div>
    <div class="tools"><button class="rst" id="sdm" style="background:var(--yel);font-weight:700"${nuovi && !s.chiuso ? '' : ' disabled'}>✉ Email a chi non l’ha ancora ricevuta (${nuovi})</button>
      <button class="rst" id="sds"${soll && !s.chiuso ? '' : ' disabled'}>↻ Sollecita chi non ha risposto (${soll})</button>
      ${disp && s.gruppo !== 'Tutti' ? `<button class="rst" id="sdc"${okc ? '' : ' disabled'}>🏀 Crea convocazione dai disponibili (${okc})</button>` : ''}
      <button class="rst" id="sdu">↻ Aggiorna</button><button class="rst" id="sdx" style="background:#f8cbad;margin-left:auto">🗑 Elimina</button></div>
    <div id="sdst">${msg || ''}</div>
    <div class="card"><table class="rt"><tr class="hd"><th>Atleta</th><th>Risposta</th>${s.numero ? '<th>Persone</th>' : ''}<th>Nota</th><th>Chi ha risposto</th><th>Quando</th><th></th></tr>`
    + R.map((r, i) => `<tr><td data-l="Atleta"><b>${esc(r.nome)}</b>${r.invio ? '<br><small style="color:#5b6280">email inviata il ' + esc(r.invio) + '</small>' : ''}</td>
        <td data-l="Risposta">${r.risposta ? sdChip(s, r.risposta, '').replace(/ <\/span>$/, '</span>') : '<span class="b o">In attesa</span>'}</td>
        ${s.numero ? `<td data-l="Persone">${r.numero === '' ? '' : esc(r.numero)}</td>` : ''}
        <td data-l="Nota">${esc(r.nota)}</td><td data-l="Chi ha risposto">${r.risposta && r.da ? esc(r.da) : ''}</td><td data-l="Quando">${esc(r.quando)}</td>
        <td class="ac" style="white-space:nowrap"><button class="mini wa" data-w="${i}" title="Apri WhatsApp con il messaggio pronto" aria-label="Invia su WhatsApp">${WA_ICON}</button><button class="mini" data-m="${i}" title="Invia email"${r.dest.some(z => z.email) && !s.chiuso ? '' : ' disabled'}>✉</button><button class="mini" data-k="${i}" title="Copia link">🔗</button>
        <select data-s="${i}" title="Inserisci la risposta a mano" style="font-size:14px;max-width:130px;margin-left:6px"><option value="">Imposta…</option>${s.opzioni.map(o => `<option>${esc(o)}</option>`).join('')}<option value="__">↺ Azzera</option></select></td></tr>`).join('')
    + '</table></div><p class="hint">Il menu «Imposta…» serve per inserire a mano una risposta ricevuta per telefono o messaggio.</p>';

  const note = (t, ok) => { $('#sdst').innerHTML = `<div class="${ok ? 'ok' : 'ko'}" style="${ok ? 'font-size:15px;padding:10px' : ''}">${t}</div>`; };
  $('#sdb').onclick = () => sondPage(++viewSeq);
  $('#sdu').onclick = () => sondDet(s.id);
  $('#sdx').onclick = async () => {
    if (!confirm('Eliminare «' + s.titolo + '» con tutte le risposte?\nI link già inviati smettono di funzionare.')) return;
    try { await post({ action: 'sondaggio', op: 'elimina', id: s.id }); sondPage(++viewSeq); } catch (e) { note(esc(e.message), false); }
  };
  const invia = async (ids, sollecito, btn) => {
    if (btn) btn.disabled = true;
    try {
      const x = (await post({ action: 'sondaggio', op: 'invia', id: s.id, ids, sollecito: !!sollecito, base: SDB() })).data;
      await sondDet(s.id);
      sondDetDraw('<div class="ok" style="font-size:15px;padding:10px">✓ Email inviate: ' + x.sent + (x.skip.length ? '</div><div class="ko">Senza email in anagrafica (usa WhatsApp): ' + esc(x.skip.join(', ')) : '') + '</div>');
    } catch (e) { note(esc(e.message), false); if (btn) btn.disabled = false; }
  };
  $('#sdm').onclick = e => { if (confirm('Inviare l’email a ' + nuovi + ' famiglie?')) invia(null, false, e.target); };
  $('#sds').onclick = e => { if (confirm('Inviare un sollecito a ' + soll + ' famiglie che hanno già ricevuto l’email ma non hanno risposto?')) invia(null, true, e.target); };
  if ($('#sdc')) $('#sdc').onclick = () => sondConvoca();
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => invia([R[b.dataset.m].pid], false, b));
  document.querySelectorAll('[data-w]').forEach(b => b.onclick = () => {
    const r = R[b.dataset.w];
    const t = disp
      ? 'Buongiorno, chiediamo la disponibilità di ' + r.nome + ' per: ' + s.titolo + ' (' + s.gruppo + ')' + (s.data ? ' ' + iFull(s.data) : '') + (s.ora ? ' ore ' + s.ora : '') + (s.luogo ? ' - ' + s.luogo : '') + '. Rispondi qui: ' + r.link
      : 'Buongiorno, ' + s.titolo + ': ' + s.domanda + ' (per ' + r.nome + '). Rispondi qui: ' + r.link;
    const n = waNum((r.dest.find(z => waNum(z.cell)) || {}).cell);
    window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
  });
  document.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => {
    try { await navigator.clipboard.writeText(R[b.dataset.k].link); note('Link copiato.', true); } catch (e) { note('Copia non riuscita: ' + esc(R[b.dataset.k].link), false); }
  });
  document.querySelectorAll('[data-s]').forEach(sel => sel.onchange = async () => {
    const r = R[sel.dataset.s]; let v = sel.value, n = '';
    if (!v) return;
    if (v === '__') v = '';
    else if (s.numero) { n = prompt('Quante persone?', '1'); if (n === null) { sel.value = ''; return; } }
    try { await post({ action: 'sondaggio', op: 'imposta', id: s.id, pid: r.pid, risposta: v, numero: n }); sondDet(s.id); }
    catch (e) { note(esc(e.message), false); sel.value = ''; }
  });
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
      if (!disp) { p.domanda = $('#sdq').value; p.opzioni = $('#sdo').value.split('\n'); p.numero = $('#sdn').checked; p.scade = $('#sds').value; }
      const r = (await post({ action: 'sondaggio', op: 'crea', p })).data;
      md.remove(); sondDet(r.id);
    } catch (e) { $('#me').textContent = e.message; $('#ms').disabled = false; }
  };
}
