/* =====================================================================
   TRASFERTE - pagina del gestionale. File separato: va caricato in index.html
   DOPO lo script principale (vedi istruzioni).
   ===================================================================== */
const TRS = { list: [], cur: null, d: null, tab: 'p' };
(function () {
  const s = document.createElement('style');
  s.textContent = `.trp{padding:10px 12px}.trc{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.trc .b{border:0;font:inherit;font-size:12px;font-weight:700;padding:3px 9px;border-radius:10px;cursor:default}
.trc button.b{cursor:pointer}.trc .b.k{background:#c6e0b4}.trc .b.r{background:#f8cbad}
.trr{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.trr input{font:inherit;font-size:16px;padding:6px 8px;border:1px solid #d5d8e6;border-radius:10px;width:120px}
.trw{background:#fff3cd;border-radius:10px;padding:10px 12px;margin:0 0 10px;color:#7a5200}
.trg{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.trl{max-height:240px;overflow:auto;border:1px solid #d5d8e6;border-radius:10px;padding:6px 10px;background:#fff}`;
  document.head.append(s);
})();
const trDate = t => iFull(t.inizio) + (t.fine && t.fine !== t.inizio ? ' – ' + iFull(t.fine) : '');

/* ---------- Elenco trasferte ---------- */
async function trPage(seq) {
  $('#msg').innerHTML = LD(); $('#out').innerHTML = ''; TRS.cur = null;
  try {
    const r = await post({ action: 'trasferta', op: 'lista' });
    if (seq !== viewSeq) return;
    $('#msg').textContent = ''; setU(r.user); TRS.list = r.data; trListDraw();
  } catch (e) { if (seq === viewSeq) err(e); }
}
function trListDraw() {
  const L = TRS.list;
  $('#out').innerHTML = `<div class="tools"><button class="rst" id="trn" style="background:var(--yel);font-weight:700">+ Nuova trasferta</button></div>`
    + (L.length ? `<div class="trg">${L.map(t => `<div class="bc cl" data-t="${esc(t.id)}" style="cursor:pointer"><div class="bh">${esc(t.titolo)}</div><div class="bm">${esc(trDate(t))} · ${esc(t.gruppo)}${t.luogo ? ' · ' + esc(t.luogo) : ''}</div><div>${t.n} partecipanti · <span class="b ${t.n && !t.ko ? 'k' : 'o'}">${!t.n ? 'nessun partecipante' : t.ko ? t.ko + ' da completare' : 'tutti pronti'}</span></div></div>`).join('')}</div>`
      : '<p style="text-align:center;color:#5b6280">Nessuna trasferta. Creane una con «+ Nuova trasferta».</p>');
  $('#trn').onclick = () => trForm(null);
  document.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { const t = L.find(y => y.id === x.dataset.t); TRS.cur = { id: t.id, r: t.r }; TRS.tab = 'p'; trLoad(); });
}

/* ---------- Dettaglio ---------- */
async function trLoad(quiet) {
  const seq = ++viewSeq, t = TRS.cur;
  if (!quiet) { $('#msg').innerHTML = LD(); $('#out').innerHTML = ''; }
  try {
    const r = await post({ action: 'trasferta', op: 'dett', id: t.id, r: t.r });
    if (seq !== viewSeq) return;
    $('#msg').textContent = ''; TRS.d = r.data; trDraw();
  } catch (e) { if (seq === viewSeq) err(e); }
}
function trDraw() {
  const d = TRS.d, t = d.trasferta, P = d.parts, ok = P.filter(p => p.ok).length;
  const ln = (i, x) => x ? `<div class="an"><span class="ic">${i}</span><span>${x}</span></div>` : '';
  const maps = t.indirizzo ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.indirizzo)}" target="_blank" rel="noopener">${esc(t.indirizzo)}</a>` : '';
  const tel = t.tel ? `<a href="tel:${esc(t.tel.replace(/[^\d+]/g, ''))}">${esc(t.tel)}</a>` : '';
  const tb = (k, x) => `<button class="rst${TRS.tab === k ? ' on' : ''}" data-tt="${k}">${x}</button>`;
  $('#out').innerHTML = `<button class="back bkp" id="trb">← Trasferte</button>
    <h2 style="margin:0 0 6px">${esc(t.titolo)}<button class="mini" id="tre">✏️ Modifica</button><button class="mini d" id="trd">🗑 Elimina</button></h2>
    <div class="card" style="padding:10px 14px">${ln('📅', esc(trDate(t)))}${ln('🏀', esc(t.gruppo) + (t.luogo ? ' · ' + esc(t.luogo) : '') + (t.estero ? ' · <b>estero</b>' : ''))}${ln('🏨', [esc(t.hotel), maps, tel].filter(Boolean).join(' · '))}${ln('📝', esc(t.note))}${ln('💶', t.quota ? 'Quota: ' + esc(t.quota) : '')}</div>
    <p style="margin:10px 2px"><b>${ok}</b> su <b>${P.length}</b> partecipanti pronti</p>
    ${d.avvisi.length ? `<div class="trw">${d.avvisi.map(x => '⚠ ' + esc(x)).join('<br>')}</div>` : ''}
    <div class="tools">${tb('p', 'Partecipanti')}${tb('s', 'Stanze')}${tb('d', 'Documenti')}</div><div id="trbody"></div>`;
  $('#trb').onclick = () => trPage(++viewSeq);
  $('#tre').onclick = () => trForm(t);
  $('#trd').onclick = async () => {
    if (!confirm('Eliminare la trasferta «' + t.titolo + '» e il suo elenco partecipanti?')) return;
    try { await post({ action: 'trasferta', op: 'elimina', id: t.id, r: t.r }); trPage(++viewSeq); } catch (e) { err(e); }
  };
  document.querySelectorAll('[data-tt]').forEach(b => b.onclick = () => { TRS.tab = b.dataset.tt; trDraw(); });
  TRS.tab === 'p' ? trTabP() : TRS.tab === 's' ? trTabS() : trTabD();
}

/* ---------- Scheda Partecipanti ---------- */
function trTabP() {
  const P = TRS.d.parts, rooms = [...new Set(P.map(p => p.stanza).filter(Boolean))];
  $('#trbody').innerHTML = `<div class="tools"><button class="rst" id="tra" style="background:var(--yel);font-weight:700">+ Aggiungi partecipanti</button><button class="rst" id="trx">⬇️ Excel</button></div>
    <datalist id="trdl">${rooms.map(r => `<option value="${esc(r)}">`).join('')}</datalist>`
    + (P.length ? P.map(p => `<div class="bc trp"><div class="bh">${esc(p.nome)} <small style="font-weight:400;color:#5b6280">${esc(p.tipo)}${p.eta != null ? ' · ' + p.eta + ' anni' : ''}${p.min ? ' · minorenne' : ''}</small></div>
      <div class="bm">${p.cell ? '📞 ' + esc((p.ref ? p.ref + ' · ' : '') + p.cell) : ''}${p.allergie ? ' · ⚠ ' + p.allergie + ' allergie/intolleranze' : ''}</div>
      <div class="trc">${p.chk.map(c => c.f
        ? `<button class="b ${c.st === 'ok' ? 'k' : 'r'}" data-tg="${p.r}" data-f="${esc(c.f)}" data-v="${c.st === 'ok' ? 'No' : 'Sì'}" title="Tocca per cambiare">${c.st === 'ok' ? '✓' : '✗'} ${esc(c.k)}</button>`
        : `<span class="b ${c.st === 'ok' ? 'k' : 'r'}" title="${esc(c.txt)}">${c.st === 'ok' ? '✓' : '✗'} ${esc(c.k)}${c.st === 'ko' && c.txt ? ': ' + esc(c.txt) : ''}</span>`).join('')}</div>
      <div class="trr"><input data-st="${p.r}" value="${esc(p.stanza)}" placeholder="Stanza" list="trdl" autocomplete="off">
      ${p.chk.some(c => c.st === 'ko' && c.fam) ? `<button class="mini" data-sl="${p.r}">✉ Sollecita</button>` : ''}<button class="mini d" data-rm="${p.r}">🗑</button></div></div>`).join('')
      : '<p style="text-align:center;color:#5b6280">Nessun partecipante: aggiungi gli atleti e lo staff con «+ Aggiungi partecipanti».</p>');
  $('#tra').onclick = trAgg; $('#trx').onclick = trExcel;
  const byR = r => P.find(p => p.r === Number(r));
  document.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => trCampo(+b.dataset.tg, b.dataset.f, b.dataset.v));
  document.querySelectorAll('[data-st]').forEach(i => i.onchange = () => trCampo(+i.dataset.st, 'Stanza', i.value));
  document.querySelectorAll('[data-sl]').forEach(b => b.onclick = () => trSoll(byR(b.dataset.sl)));
  document.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => {
    const p = byR(b.dataset.rm);
    if (!confirm('Togliere ' + p.nome + ' dalla trasferta?')) return;
    try { await post({ action: 'trasferta', op: 'rimuovi', id: TRS.cur.id, pr: p.r, pid: p.pid }); trLoad(true); } catch (e) { err(e); }
  });
}
async function trCampo(pr, f, v) {
  const p = TRS.d.parts.find(x => x.r === pr);
  if (f === 'Stanza') { // le stanze cambiano anche gli avvisi: serve il ricalcolo del server
    try { await post({ action: 'trasferta', op: 'campo', id: TRS.cur.id, pr: pr, pid: p.pid, campo: f, valore: v }); await trLoad(true); } catch (e) { err(e); }
    return;
  }
  const c = p.chk.find(z => z.f === f), prev = c && c.st;
  if (c) { c.st = v === 'Sì' ? 'ok' : 'ko'; c.txt = v === 'Sì' ? '' : 'Mancante'; p.mancano = p.chk.filter(z => z.st === 'ko').length; p.ok = !p.mancano; trDraw(); }
  try { await post({ action: 'trasferta', op: 'campo', id: TRS.cur.id, pr: pr, pid: p.pid, campo: f, valore: v }); }
  catch (e) { if (c) c.st = prev; err(e); trLoad(true); }
}

/* ---------- Scheda Stanze ---------- */
function trTabS() {
  const R = {}; TRS.d.parts.forEach(p => (R[p.stanza || ''] = R[p.stanza || ''] || []).push(p));
  const ks = Object.keys(R).sort((a, b) => !a ? 1 : !b ? -1 : a.localeCompare(b, 'it', { numeric: true }));
  $('#trbody').innerHTML = ks.length ? `<p class="hint" style="margin:0 2px 8px">Le stanze si assegnano nella scheda Partecipanti, scrivendo il nome o numero della stanza.</p><div class="trg">${ks.map(k => `<div class="bc"><div class="bh">${k ? 'Stanza ' + esc(k) : 'Senza stanza'} <small style="font-weight:400;color:#5b6280">${R[k].length}</small></div>${R[k].map(p => `<div>• ${esc(p.nome)} <small style="color:#5b6280">${esc(p.tipo)}${p.sesso ? ' · ' + esc(p.sesso) : ''}${p.min ? ' · minorenne' : ''}</small></div>`).join('')}</div>`).join('')}</div>`
    : '<p style="text-align:center;color:#5b6280">Nessun partecipante.</p>';
}

/* ---------- Scheda Documenti ---------- */
function trTabD() {
 const nm = TRS.d.parts.filter(p => p.min).length, A = TRS.d.parts.filter(p => p.voci && p.voci.length);
  $('#trbody').innerHTML = `<div class="mdl">
    <button class="mdc" data-dm="rooming"><b>Rooming list</b><span>Stanze e ospiti, da mandare all’hotel e alle famiglie.</span></button>
    <button class="mdc" data-dm="checklist"><b>Checklist di partenza</b><span>Semaforo dei documenti con casella «presente» per l’appello alla partenza.</span></button>
    <button class="mdc" data-dm="contatti"><b>Contatti di emergenza</b><span>Nome, codice fiscale e telefono del genitore di ciascuno. Riservato allo staff.</span></button>
    <button class="mdc" data-dm="autorizzazione"><b>Autorizzazioni dei genitori</b><span>Un modulo per ogni minorenne (${nm}), precompilato, da far firmare.</span></button></div>
      <div class="card trp" style="margin-top:12px"><h3 style="margin:0 0 6px;color:var(--navy)">⚠ Allergie e intolleranze<span class="n">${A.length}</span></h3>
    ${A.length ? A.map(p => `<div style="padding:6px 0;border-top:1px solid #e6e8f0"><b>${esc(p.nome)}</b> <small style="color:#5b6280">${esc(p.tipo)}</small>${p.voci.map(v => `<div>• ${esc(v.sost || v.tipo)}${v.tipo && v.sost ? ' <small style="color:#5b6280">(' + esc(v.tipo) + ')</small>' : ''}${v.grav ? ' <span class="b ' + (/grav|anafil|sever/i.test(v.grav) ? 'r' : 'o') + '">' + esc(v.grav) + '</span>' : ''}${v.reaz ? '<br><small>Reazione: ' + esc(v.reaz) + '</small>' : ''}${v.farm ? '<br><small>Farmaco: ' + esc(v.farm) + '</small>' : ''}</div>`).join('')}</div>`).join('') + `<div style="margin-top:8px"><button class="rst" data-dm="allergie" style="background:var(--yel);font-weight:700">🖨 Stampa elenco allergie</button></div>` : '<p class="hint">Nessun partecipante ha allergie o intolleranze registrate.</p>'}</div>`;
  document.querySelectorAll('[data-dm]').forEach(b => b.onclick = async () => {
    b.disabled = true;
    try { const r = (await post({ action: 'trasferta', op: 'doc', id: TRS.cur.id, r: TRS.cur.r, modello: b.dataset.dm })).data; trDocView(r, b.dataset.dm); }
    catch (e) { err(e); }
    b.disabled = false;
  });
}
function trDocView(r, m) {
  const md = document.createElement('div'); md.id = 'md';
  md.innerHTML = `<div class="box w"><h2 style="margin:0">${esc(r.titolo)}</h2>
    <iframe id="rf" style="width:100%;height:55vh;border:1px solid #d5d8e6;border-radius:10px;margin-top:8px;background:#fff"></iframe>
    <p id="me" style="margin:8px 0"></p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
    <button class="rst" id="mc">Chiudi</button><button class="rst" id="rpr">🖨 Stampa / PDF</button><button class="rst" id="rdr" style="background:var(--yel);font-weight:700">💾 Salva su Drive</button></div></div>`;
  document.body.append(md); $('#rf').srcdoc = r.html; $('#mc').onclick = () => md.remove();
  $('#rpr').onclick = () => { const w = window.open('', '_blank'); if (!w) { $('#me').textContent = 'Consenti i popup per stampare.'; return } w.document.write(r.html); w.document.close(); w.focus(); setTimeout(() => w.print(), 400); };
  $('#rdr').onclick = async () => {
    $('#rdr').disabled = true; $('#me').style.color = ''; $('#me').textContent = 'Salvataggio in corso…';
    try {
      const x = (await post({ action: 'trasferta', op: 'doc', id: TRS.cur.id, r: TRS.cur.r, modello: m, salva: true })).data;
      $('#me').style.color = '#1a7a2e'; $('#me').innerHTML = '✓ Salvato su Drive' + (/^https:\/\//.test(x.link) ? ` · <a href="${esc(x.link)}" target="_blank" rel="noopener">apri</a>` : '');
    } catch (e) { $('#me').style.color = '#b00'; $('#me').textContent = e.message; $('#rdr').disabled = false; }
  };
}

/* ---------- Aggiungi partecipanti ---------- */
async function trAgg() {
  const t = TRS.cur;
  if (!PEOPLE) { try { PEOPLE = (await post({ action: 'persone' })).data } catch (e) { return err(e) } }
  let C; try { C = (await post({ action: 'trasferta', op: 'candidati', id: t.id, r: t.r })).data } catch (e) { return err(e) }
  const md = document.createElement('div'); md.id = 'md';
  const lst = (a, att, chk) => a.length ? `<div class="trl">${a.map(x => `<label class="chk"><input type="checkbox" ${att}="${esc(x.id)}"${chk ? ' checked' : ''}> ${esc(x.nome)}${x.ruolo ? ' <small>(' + esc(x.ruolo) + ')</small>' : ''}</label>`).join('')}</div>` : '<p class="hint">Nessuno da aggiungere.</p>';
  md.innerHTML = `<div class="box"><h2 style="margin:0">Aggiungi partecipanti</h2>
    <h3 class="sub">Atleti del gruppo ${esc(TRS.d.trasferta.gruppo)}</h3><p class="hint">Sono tutti selezionati: togli chi non viene.</p>${lst(C.atleti, 'data-a', true)}
    <h3 class="sub">Staff</h3>${lst(C.staff, 'data-s', false)}
    <h3 class="sub">Altra persona (autista, genitore accompagnatore, atleta di un altro gruppo…)</h3>
    <label>Scrivi il cognome e scegli dall’elenco<input id="tro" list="trol" autocomplete="off"></label><datalist id="trol">${PEOPLE.map(p => `<option value="${esc(p.nome + ' [' + p.id + ']')}">`).join('')}</datalist>
    <label>Ruolo nella trasferta<select id="trt"><option>Accompagnatore</option><option>Autista</option><option>Atleta</option><option>Staff</option></select></label>
    <p id="me" style="color:#b00;margin:8px 0"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms" style="background:var(--yel);font-weight:700">Aggiungi</button></div></div>`;
  document.body.append(md); $('#mc').onclick = () => md.remove();
  $('#ms').onclick = async () => {
    const A = [...md.querySelectorAll('[data-a]:checked')].map(x => x.dataset.a), S = [...md.querySelectorAll('[data-s]:checked')].map(x => x.dataset.s), o = $('#tro').value.trim();
    let oid = ''; if (o) { oid = pickId(o, PEOPLE); if (!oid) { $('#me').textContent = 'Scegli la persona dai suggerimenti dell’elenco.'; return } }
    const jobs = []; if (A.length) jobs.push({ ids: A, tipo: 'Atleta' }); if (S.length) jobs.push({ ids: S, tipo: 'Staff' }); if (oid) jobs.push({ ids: [oid], tipo: $('#trt').value });
    if (!jobs.length) { $('#me').textContent = 'Seleziona almeno una persona.'; return }
    $('#ms').disabled = true; $('#me').textContent = '';
    try { for (const j of jobs) await post({ action: 'trasferta', op: 'agg', id: t.id, r: t.r, ids: j.ids, tipo: j.tipo }); md.remove(); trLoad(); }
    catch (e) { $('#me').textContent = e.message; $('#ms').disabled = false; }
  };
}

/* ---------- Nuova / modifica trasferta ---------- */
function trForm(t) {
  t = t || {};
  const GR = (LISTE && LISTE.gruppi && LISTE.gruppi.length) ? LISTE.gruppi : ORD, g0 = t.gruppo || (GR.includes('Under 17') ? 'Under 17' : GR[0]);
  const md = document.createElement('div'); md.id = 'md';
  md.innerHTML = `<div class="box"><h2 style="margin:0">${t.id ? 'Modifica' : 'Nuova'} trasferta</h2>
    <label>Titolo<input id="tt" maxlength="120" value="${esc(t.titolo || '')}" placeholder="es. Torneo di Pasqua - Rimini"></label>
    <label>Gruppo<select id="tg">${GR.map(g => `<option${g === g0 ? ' selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
    <label>Data di partenza<input id="ti" type="date" value="${esc(t.inizio || '')}"></label>
    <label>Data di rientro<input id="tf" type="date" value="${esc(t.fine || '')}"></label>
    <label>Luogo<input id="tl" value="${esc(t.luogo || '')}"></label>
    <label>Destinazione<select id="te"><option value="No"${t.estero ? '' : ' selected'}>Italia</option><option value="Sì"${t.estero ? ' selected' : ''}>Estero (serve documento per l’espatrio)</option></select></label>
    <h3 class="sub">Albergo</h3>
    <label>Nome hotel<input id="th" value="${esc(t.hotel || '')}"></label>
    <label>Indirizzo<input id="ta" value="${esc(t.indirizzo || '')}"></label>
    <label>Telefono<input id="tp" type="tel" value="${esc(t.tel || '')}"></label>
    <label>Note (penali, orari colazione/cena, camere…)<input id="tn" maxlength="500" value="${esc(t.note || '')}"></label>
    <label>Quota per partecipante (testo libero)<input id="tq" value="${esc(t.quota || '')}" placeholder="es. 180 €"></label>
    <p id="me" style="color:#b00;margin:8px 0"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms" style="background:var(--yel);font-weight:700">Salva</button></div></div>`;
  document.body.append(md); $('#mc').onclick = () => md.remove();
  $('#ms').onclick = async () => {
    const dati = { 'Titolo': $('#tt').value, 'Gruppo': $('#tg').value, 'Data inizio': $('#ti').value, 'Data fine': $('#tf').value, 'Luogo': $('#tl').value, 'Estero': $('#te').value,
      'Hotel': $('#th').value, 'Indirizzo hotel': $('#ta').value, 'Telefono hotel': $('#tp').value, 'Note hotel': $('#tn').value, 'Quota': $('#tq').value };
    $('#ms').disabled = true; $('#me').textContent = '';
    try {
      const r = (await post({ action: 'trasferta', op: 'salva', id: t.id || null, r: t.r || null, dati })).data;
      md.remove(); TRS.cur = { id: r.id, r: r.r }; trLoad();
    } catch (e) { $('#me').textContent = e.message; $('#ms').disabled = false; }
  };
}

/* ---------- Sollecito per email ---------- */
async function trSoll(p) {
  const t = TRS.cur, md = document.createElement('div'); md.id = 'md';
  md.innerHTML = `<div class="box"><h2 style="margin:0">Sollecito documenti</h2><p class="hint">${esc(p.nome)}</p><div id="awb">${LD('Preparo il messaggio…')}</div></div>`;
  document.body.append(md);
  const close = '<div style="display:flex;justify-content:flex-end"><button class="rst" id="mc">Chiudi</button></div>', base = { action: 'trasferta', op: 'sollecito', id: t.id, r: t.r, pid: p.pid };
  try {
    const r = (await post({ ...base, sub: 'anteprima' })).data;
    if (!r.dest.length) { $('#awb').innerHTML = '<div class="ko">Nessun indirizzo email disponibile: aggiungi l’email del genitore nella scheda.</div>' + close; $('#mc').onclick = () => md.remove(); return }
    $('#awb').innerHTML = `<label class="fl">A<select id="awd">${r.dest.map(d => `<option value="${esc(d.email)}">${esc(d.nome)} (${esc(d.rel)}) · ${esc(d.email)}</option>`).join('')}</select></label>
      <label class="fl">Oggetto<input id="awo" value="${esc(r.oggetto)}"></label>
      <label class="fl">Messaggio<textarea id="awt" rows="9">${esc(r.testo)}</textarea></label>
      <p id="me" style="margin:8px 0;color:#b00"></p>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms" style="background:var(--yel);font-weight:700">Invia</button></div>`;
    $('#mc').onclick = () => md.remove();
    $('#ms').onclick = async () => {
      $('#ms').disabled = true; $('#me').textContent = '';
      try { await post({ ...base, sub: 'invia', to: $('#awd').value, oggetto: $('#awo').value, testo: $('#awt').value }); $('#awb').innerHTML = '<div class="ok">✓ Email inviata</div>' + close; $('#mc').onclick = () => md.remove(); }
      catch (e) { $('#me').textContent = e.message; $('#ms').disabled = false; }
    };
  } catch (e) { $('#awb').innerHTML = '<div class="ko">' + esc(e.message) + '</div>' + close; $('#mc').onclick = () => md.remove(); }
}

/* ---------- Esporta in Excel ---------- */
async function trExcel() {
  try {
    await loadXlsx();
    const d = TRS.d, t = d.trasferta, P = d.parts;
    const labs = ['Tesseramento', 'Certificato medico', 'Consensi', 'Documento identità', 'Tessera sanitaria', 'Autorizzazione genitori', 'Passaporto/CIE espatrio', 'Quota pagata'].filter(k => P.some(p => p.chk.some(c => c.k === k)));
    const aoa = [['Nome', 'Tipo', 'Stanza', 'Nato il', ...labs, 'Contatto', 'Telefono']].concat(P.map(p => [p.nome, p.tipo, p.stanza, p.nascita ? iFull(p.nascita) : '',
      ...labs.map(k => { const c = p.chk.find(z => z.k === k); return !c ? '–' : c.st === 'ok' ? '✓' : '✗ ' + (c.txt || ''); }), p.ref, p.cell]));
    const ws = XLSX.utils.aoa_to_sheet(aoa), wb = XLSX.utils.book_new();
    ws['!cols'] = aoa[0].map((h, i) => ({ wch: i === 0 ? 28 : 18 }));
    XLSX.utils.book_append_sheet(wb, ws, 'Trasferta');
    XLSX.writeFile(wb, 'Trasferta_' + t.titolo.replace(/[^\p{L}\p{N}]+/gu, '_') + '.xlsx');
  } catch (e) { err(e); }
}
