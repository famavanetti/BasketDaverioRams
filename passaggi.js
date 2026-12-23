/* Scheda «Passaggi» - caricare in index.html DOPO trasferte.js */
(function () {
  const draw0 = trDraw;
  trDraw = function () {
    draw0();
    const b = document.createElement('button');
    b.className = 'rst' + (TRS.tab === 'x' ? ' on' : ''); b.textContent = 'Passaggi';
    b.onclick = () => { TRS.tab = 'x'; trDraw(); };
    document.querySelector('[data-tt="d"]').after(b);
    if (TRS.tab === 'x') paCall({});
  };
})();

async function paCall(extra) {
  const t = TRS.cur, box = $('#trbody');
  if (!extra.op) box.innerHTML = LD();
  try {
    const r = await post({ action: 'passaggi', id: t.id, r: t.r, ...extra });
    if (TRS.cur && TRS.cur.id === t.id && TRS.tab === 'x' && box.isConnected) paDraw(r.data);
  } catch (e) { err(e); if (extra.op && box.isConnected) paCall({}); }
}

function paDraw(d) {
  const link = new URL('passaggi.html', location.href.split(/[?#]/)[0]).href + '?t=' + d.token;
  const msg = 'Passaggi per «' + TRS.d.trasferta.titolo + '»: offrite o cercate un posto qui ' + link;
  const chi = x => esc(x.nome) + (x.tel ? ` · <a href="tel:${esc(x.tel.replace(/ /g, ''))}">${esc(x.tel)}</a>` : '');
  const del = x => `<button class="mini d" data-pd="${x.id}" title="Togli">🗑</button>`;
  const liberi = a => a.posti - d.req.filter(q => q.auto === a.id).reduce((s, q) => s + q.posti, 0);
  const sel = q => `<select data-pa="${q.id}"><option value="">Da assegnare</option>${d.auto.filter(a => a.id === q.auto || liberi(a) >= q.posti).map(a => `<option value="${a.id}"${a.id === q.auto ? ' selected' : ''}>${esc(a.nome)}</option>`).join('')}</select>`;
  const riga = q => `<div style="padding:6px 0;border-top:1px solid #e6e8f0">${chi(q)} · ${q.posti} ${q.posti > 1 ? 'posti' : 'posto'}${q.da ? ' · da ' + esc(q.da) : ''}<div>${sel(q)} ${del(q)}</div></div>`;
  const attesa = d.req.filter(q => !q.auto);
  $('#trbody').innerHTML = `<div class="tools"><a class="rst" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Manda su WhatsApp</a><button class="rst" id="pc">Copia link</button><button class="rst" data-pn="auto">+ Auto</button><button class="rst" data-pn="req">+ Richiesta</button></div>
    <div class="trg"><div class="bc"><div class="bh">Cercano un passaggio (${attesa.length})</div>${attesa.map(riga).join('') || '<p class="hint">Nessuno in attesa.</p>'}</div>
    ${d.auto.map(a => `<div class="bc"><div class="bh">${esc(a.nome)} <small>${liberi(a)} liberi su ${a.posti}</small></div><div class="bm">${chi(a)}${a.da ? ' · da ' + esc(a.da) : ''}${a.ora ? ' · ore ' + esc(a.ora) : ''} ${del(a)}</div>${d.req.filter(q => q.auto === a.id).map(riga).join('')}</div>`).join('')}</div>`;
  $('#pc').onclick = async () => { try { await navigator.clipboard.writeText(link); $('#pc').textContent = 'Link copiato'; } catch (e) { prompt('Copia il link', link); } };
  document.querySelectorAll('[data-pd]').forEach(b => b.onclick = () => { if (confirm('Togliere questa voce?')) paCall({ op: 'togli', vid: b.dataset.pd }); });
  document.querySelectorAll('[data-pa]').forEach(s => s.onchange = () => paCall({ op: 'assegna', vid: s.dataset.pa, auto: s.value }));
  document.querySelectorAll('[data-pn]').forEach(b => b.onclick = () => paForm(b.dataset.pn));
}

function paForm(tipo) {
  const md = document.createElement('div'); md.id = 'md';
  md.innerHTML = `<div class="box"><h2 style="margin:0">${tipo === 'auto' ? 'Nuova auto' : 'Nuova richiesta'}</h2>
    <label>Nome e cognome<input id="pn" maxlength="60"></label><label>Telefono<input id="pt" type="tel"></label>
    <label>${tipo === 'auto' ? 'Posti offerti' : 'Posti necessari'}<input id="pp" type="number" min="1" max="8" value="1"></label>
    <label>Partenza da<input id="pl" maxlength="80"></label>${tipo === 'auto' ? '<label>Ora di partenza<input id="po" type="time"></label>' : ''}
    <div style="display:flex;gap:8px;justify-content:flex-end"><button class="rst" id="mc">Annulla</button><button class="rst" id="ms">Salva</button></div></div>`;
  document.body.append(md); $('#mc').onclick = () => md.remove();
  $('#ms').onclick = () => {
    const p = { tipo, nome: $('#pn').value, tel: $('#pt').value, posti: $('#pp').value, da: $('#pl').value, ora: tipo === 'auto' ? $('#po').value : '' };
    md.remove(); paCall({ op: 'aggiungi', p });
  };
}
