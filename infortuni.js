/* =====================================================================
   INFORTUNI E STORICO MEDICO - interfaccia del gestionale
   Da caricare DOPO convocazioni.js e sondaggi.js:
   <script src="sondaggi.js"></script><script src="infortuni.js"></script>
   ===================================================================== */
const INF = { d: null, f: { q: '', s: 'a', g: '' }, map: null, t: 0 };
const INF_GR = ['Lieve', 'Media', 'Grave'];
Object.assign(DEF, { 'Zone infortunio': ['Caviglia', 'Ginocchio', 'Coscia / muscoli', 'Spalla', 'Mano / dita', 'Polso / gomito', 'Schiena', 'Testa', 'Piede', 'Altro'] }); // sostituibile con una colonna «Zone infortunio» in Impostazioni

// pulsante «Infortuni» per chi vede «Presenze»; apertura senza toccare load() in index.html
(function () {
  const n = navVis;
  navVis = function () { n(); const b = $('#nav [data-a=infortuni]'); if (b) b.hidden = $('#nav [data-a=presenze]').hidden; };
  const l = load;
  load = function (a) {
    if (a === 'infortuni') { const seq = ++viewSeq; document.body.classList.remove('calw'); return infPage(seq); }
    return l.apply(this, arguments);
  };
})();

const infCls = g => g === 'Grave' ? 'r' : g === 'Media' ? 'o' : '';

async function infPage(seq) {
  $('#msg').innerHTML = LD(); $('#out').innerHTML = '';
  try {
    const r = await post({ action: 'infortuni', op: 'lista' });
    if (seq !== viewSeq) return;
    $('#msg').textContent = ''; setU(r.user); INF.d = r.data; INF.map = null; infDraw();
  } catch (e) { if (seq === viewSeq) err(e); }
}

function infDraw() {
  const d = INF.d, L = d.lista, F = INF.f, att = L.filter(x => x.stato === 'In corso');
  const ritardo = att.filter(x => x.prev && x.prev < d.oggi).length;
  $('#out').innerHTML = `<div class="dk"><div class="t"><small>In corso</small><b>${att.length}</b></div><div class="t"><small>Gravi</small><b class="${att.some(x => x.gravita === 'Grave') ? 'rd' : ''}">${att.filter(x => x.gravita === 'Grave').length}</b></div><div class="t"><small>Rientro previsto superato</small><b class="${ritardo ? 'rd' : ''}">${ritardo}</b></div></div>
    <div class="tools"><input id="iq" type="search" placeholder="🔍 Cerca atleta…" value="${esc(F.q)}" autocomplete="off">
      <select id="is"><option value="a"${F.s === 'a' ? ' selected' : ''}>In corso</option><option value="t"${F.s === 't' ? ' selected' : ''}>Tutti (storico)</option><option value="r"${F.s === 'r' ? ' selected' : ''}>Rientrati</option></select>
      <select id="ig"><option value="">Tutti i gruppi</option>${d.gruppi.sort(byG).map(g => `<option${F.g === g ? ' selected' : ''}>${esc(g)}</option>`).join('')}</select>
      <button class="rst" id="inew" style="background:var(--yel);font-weight:700">+ Nuovo infortunio</button></div>
    <p class="hint">Dati sanitari. ${d.full ? 'Le «note riservate» sono visibili solo a te e alla segreteria.' : 'Vedi zona, gravità e rientro previsto dei tuoi gruppi, non le note.'} Scrivi solo ciò che serve a organizzare l’attività: niente diagnosi dettagliate.</p>
    <div id="icnt" class="hint"></div><div id="itab"></div>`;
  $('#iq').oninput = e => { F.q = e.target.value; infTab(); };
  $('#is').onchange = e => { F.s = e.target.value; infTab(); };
  $('#ig').onchange = e => { F.g = e.target.value; infTab(); };
  $('#inew').onclick = () => infForm(null);
  infTab();
}

function infTab() {
  const d = INF.d, F = INF.f, q = norm(F.q).split(/\s+/).filter(Boolean);
  const L = d.lista.filter(x => (F.s === 't' || (F.s === 'a' ? x.stato === 'In corso' : x.stato === 'Rientrato')) && (!F.g || x.gruppo === F.g) && q.every(w => norm(x.nome).includes(w)));
  $('#icnt').textContent = L.length + (L.length === 1 ? ' infortunio' : ' infortuni');
  $('#itab').innerHTML = L.length ? `<div class="card"><table class="rt"><tr class="hd"><th>Atleta</th><th>Dal</th><th>Zona</th><th>Gravità</th><th>Stato</th><th>Rientro</th>${d.full ? '<th>Note riservate</th>' : ''}<th></th></tr>`
    + L.map((x, i) => `<tr><td data-l="Atleta"><b>${esc(x.nome)}</b><br><small style="color:#5b6280">${esc(x.gruppo)}</small></td><td data-l="Dal">${esc(fiso(x.data))}</td><td data-l="Zona">${esc(x.zona)}</td>
      <td data-l="Gravità"><span class="b ${infCls(x.gravita)}"${infCls(x.gravita) ? '' : ' style="background:#e6e8f0"'}>${esc(x.gravita)}</span></td>
      <td data-l="Stato"><span class="b ${x.stato === 'In corso' ? 'o' : 'k'}">${esc(x.stato)}</span></td>
      <td data-l="Rientro">${x.stato === 'Rientrato' ? 'il ' + esc(fiso(x.rientro)) : x.prev ? 'previsto ' + esc(fiso(x.prev)) + (x.prev < d.oggi ? ' <span class="b r">da verificare</span>' : '') : ''}</td>
      ${d.full ? `<td data-l="Note riservate">${esc(x.note)}</td>` : ''}
      <td class="ac" style="white-space:nowrap">${x.stato === 'In corso' ? `<button class="mini" data-ir="${i}" title="Segna come rientrato">✓ Rientrato</button>` : ''}<button class="mini" data-ie="${i}" title="Modifica">✏️</button>${d.full ? `<button class="mini d" data-id="${i}" title="Elimina">🗑</button>` : ''}</td></tr>`).join('')
    + '</table></div>' : '<p style="text-align:center;color:#5b6280">Nessun infortunio con questo filtro.</p>';
  const go = async (b, f) => { try { await f(); infPage(++viewSeq); } catch (e) { err(e); } };
  document.querySelectorAll('#itab [data-ir]').forEach(b => b.onclick = () => { const x = L[b.dataset.ir]; if (confirm(x.nome + ': segnare come rientrato oggi?')) go(b, () => post({ action: 'infortuni', op: 'rientro', id: x.id, r: x.r })); });
  document.querySelectorAll('#itab [data-ie]').forEach(b => b.onclick = () => infForm(L[b.dataset.ie]));
  document.querySelectorAll('#itab [data-id]').forEach(b => b.onclick = () => { const x = L[b.dataset.id]; if (confirm('Eliminare definitivamente l’infortunio di ' + x.nome + '?')) go(b, () => post({ action: 'infortuni', op: 'elimina', id: x.id, r: x.r })); });
}

async function infForm(x) {
  x = x || {};
  if (!x.id && !PEOPLE) { try { PEOPLE = (await post({ action: 'persone' })).data; } catch (e) { return err(e); } }
  const full = INF.d.full, ed = !!x.id, A = ed ? [] : PEOPLE.filter(p => !isStaff(p) && p.gruppo);
  const zone = LN('Zone infortunio'), zl = zone.includes(x.zona) || !x.zona ? zone : zone.concat(x.zona);
  const md = document.createElement('div'); md.id = 'md';
  md.innerHTML = `<div class="box"><h2 style="margin:0">${ed ? 'Modifica' : 'Nuovo'} infortunio</h2>
    ${ed ? `<p style="margin:6px 0"><b>${esc(x.nome)}</b> <small>${esc(x.gruppo)}</small></p>`
      : `<label>Atleta (scrivi il cognome e scegli dall’elenco)<input id="ia" list="ial" autocomplete="off"></label><datalist id="ial">${A.map(p => `<option value="${esc(p.nome + ' [' + p.id + ']')}">`).join('')}</datalist>`}
    <label>Data dell’infortunio<input id="id1" type="date" value="${esc(x.data || iToday())}" max="${iToday()}"></label>
    <label>Zona<select id="iz">${zl.map(z => `<option${z === x.zona ? ' selected' : ''}>${esc(z)}</option>`).join('')}</select></label>
    <label>Gravità<select id="igr">${INF_GR.map(g => `<option${g === (x.gravita || 'Lieve') ? ' selected' : ''}>${g}</option>`).join('')}</select></label>
    <label>Stato<select id="ist"><option${x.stato !== 'Rientrato' ? ' selected' : ''}>In corso</option><option${x.stato === 'Rientrato' ? ' selected' : ''}>Rientrato</option></select></label>
    <label>Rientro previsto (facoltativo)<input id="ipv" type="date" value="${esc(x.prev || '')}"></label>
    <div id="irw"><label>Data di rientro<input id="iri" type="date" value="${esc(x.rientro || iToday())}"></label></div>
    ${full ? `<label>Note riservate (solo Admin e Segreteria)<textarea id="ino" rows="3" maxlength="500" class="ta">${esc(x.note || '')}</textarea></label><p class="hint">Scrivi solo ciò che serve (es. «visita ortopedica il 12/1»). Niente diagnosi dettagliate.</p>` : ''}
    <p id="me" style="color:#b00;margin:8px 0"></p>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms" style="background:var(--yel);font-weight:700">Salva</button></div></div>`;
  document.body.append(md); $('#mc').onclick = () => md.remove();
  const upd = () => { $('#irw').hidden = $('#ist').value !== 'Rientrato'; }; $('#ist').onchange = upd; upd();
  $('#ms').onclick = async () => {
    $('#me').textContent = '';
    let pid = x.pid;
    if (!ed) { pid = pickId($('#ia').value, PEOPLE); if (!pid) { $('#me').textContent = 'Scegli l’atleta dai suggerimenti dell’elenco.'; return; } }
    $('#ms').disabled = true;
    try {
      await post({ action: 'infortuni', op: 'salva', id: x.id || null, r: x.r || null, p: { pid, data: $('#id1').value, zona: $('#iz').value, gravita: $('#igr').value, stato: $('#ist').value,
        prev: $('#ipv').value, rientro: $('#iri').value, note: full ? $('#ino').value : '' } });
      md.remove(); infPage(++viewSeq);
    } catch (e) { $('#me').textContent = e.message; $('#ms').disabled = false; }
  };
}

// ---------- Segnalazione automatica nelle convocazioni ----------
async function infAttivi() {
  if (INF.map && Date.now() - INF.t < 60000) return INF.map;
  const M = {};
  try { (await post({ action: 'infortuni', op: 'attivi' })).data.forEach(x => M[x.pid] = x); } catch (e) { /* chi non ha accesso non vede i badge */ }
  INF.map = M; INF.t = Date.now(); return M;
}
const infBadge = x => `<span class="b ${infCls(x.gravita) || 'o'} inf" title="Infortunio in corso${x.prev ? ': rientro previsto ' + iFull(x.prev) : ''}" style="margin-left:6px">🩹 ${esc(x.zona)}${x.prev ? ' · rientro ' + esc(iFull(x.prev).slice(0, 5)) : ''}</span>`;

// dettaglio convocazione: badge accanto al nome
(function () {
  const o = convDetDraw;
  convDetDraw = function (msg) {
    o(msg);
    const seq = viewSeq;
    infAttivi().then(M => {
      if (seq !== viewSeq || !CV.sel) return;
      const rows = document.querySelectorAll('#out table.rt tr:not(.hd)');
      CV.sel.righe.forEach((r, i) => {
        const x = M[r.pid], td = rows[i] && rows[i].children[0];
        if (x && td && !td.querySelector('.inf')) td.querySelector('b').insertAdjacentHTML('afterend', infBadge(x));
      });
    });
  };
})();

// modulo nuova convocazione: badge accanto ai nomi, così si vede chi è infortunato prima di convocare
(function () {
  const o = convForm;
  convForm = function () {
    const p = o.apply(this, arguments), el = $('#cva');
    if (el) {
      const mark = async () => {
        const L = [...el.querySelectorAll('label')].filter(l => l.querySelector('[data-a]') && !l.dataset.inf);
        if (!L.length) return;
        const M = await infAttivi();
        L.forEach(l => { l.dataset.inf = '1'; const x = M[l.querySelector('[data-a]').dataset.a]; if (x) l.insertAdjacentHTML('beforeend', infBadge(x)); });
      };
      new MutationObserver(mark).observe(el, { childList: true });
    }
    return p;
  };
})();

// ---------- Avviso nelle Presenze (allenamento e partita) ----------
const infTxt = x => esc(x.zona) + (x.prev ? ' · rientro ' + esc(iFull(x.prev).slice(0, 5)) : '');
(function () {
  const o = drawRosa;
  drawRosa = function () {
    o();
    const r = PD;
    if (!r || !r.atleti || !r.atleti.length) return;
    infAttivi().then(M => {
      const box = $('#pr'); if (PD !== r || !box || box.querySelector('#pinf')) return;
      const inj = [];
      box.querySelectorAll('.pb').forEach(b => {
        const a = r.atleti[b.dataset.i], x = a && M[a.id];
        if (!x || b.querySelector('.inf')) return;
        b.insertAdjacentHTML('beforeend', `<small class="inf" style="display:block;font-size:12px;font-weight:700;color:${x.gravita === 'Grave' ? '#a61b1b' : '#b36b00'}">🩹 ${infTxt(x)}</small>`);
        inj.push(esc(a.nome) + ' (' + infTxt(x) + ')');
      });
      if (inj.length && $('#pm')) $('#pm').insertAdjacentHTML('afterend', `<div id="pinf" style="background:#fff3cd;color:#7a5200;padding:10px 12px;border-radius:10px;margin:10px 0">🩹 <b>${inj.length === 1 ? '1 atleta con infortunio in corso' : inj.length + ' atleti con infortunio in corso'}:</b> ${inj.join(', ')}</div>`);
    });
  };
  // tabella «Statistiche gruppo»: badge accanto al nome
  const s = statGruppo;
  statGruppo = async function () {
    await s.apply(this, arguments);
    const M = await infAttivi();
    document.querySelectorAll('#pb tr.cl').forEach(tr => {
      const x = M[tr.dataset.id], td = tr.children[0];
      if (x && td && !td.querySelector('.inf')) td.insertAdjacentHTML('beforeend', infBadge(x));
    });
  };
})();
