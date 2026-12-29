/* Referto + Tiri: l'interfaccia resta quella originale. Qui cambia solo la parte dati:
   accesso con il tastierino del gestionale, rose da Persone/Tesseramenti (filtrate per gruppo), invio dei tiri al foglio "Tiri", statistiche. */
(function(){
var API='https://script.google.com/macros/s/AKfycbxeBJxge4Mve0OxTFoXUKxnv3EM2JsCTaMMaZKTXA5eOSV2761Ts1Nv9N75qFpKgsbY0A/exec';
var KRO='rb_roster_v2',KS='rt_s',token=sessionStorage.getItem('s')||localStorage.getItem(KS)||'';
var SF={g:'',gm:'',a:'',q:0,m:'z'},ST=null;
var css=document.createElement('style');css.textContent='.pad{display:grid;grid-template-columns:repeat(3,72px);gap:8px;justify-content:center;margin:10px 0}.pad button{height:60px;font-size:22px}#dots{font-size:28px;text-align:center;min-height:40px;letter-spacing:6px}@media (orientation:portrait) and (max-width:600px){.main{grid-template-rows:max-content minmax(170px,1fr) 76px max-content max-content}.main .ac{grid-template-rows:60px 40px 40px 40px 40px;gap:4px;min-height:max-content}.main .p .n{font-size:28px}.main .fl{min-height:max-content}}';document.head.appendChild(css);
function J(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}}

/* ---- accesso: stesso codice del gestionale ---- */
function askLogin(){return new Promise(function(ok,ko){var code='',m=document.createElement('div');m.className='mo';m.style.zIndex=60;
 m.innerHTML='<div class="md"><h3>Inserisci il tuo codice</h3><div id="dots">—</div><div class="pad">'+[1,2,3,4,5,6,7,8,9,'⌫',0,'OK'].map(function(k){return'<button data-k="'+k+'">'+k+'</button>'}).join('')+'</div><p class="hint" id="lm"></p><button id="lx" style="width:100%;min-height:44px">Annulla</button></div>';
 document.body.appendChild(m);
 function paint(){$('dots').textContent=code?'●'.repeat(code.length):'—'}
 $('lx').onclick=function(){m.remove();ko(new Error('Accesso annullato'))};
 m.onclick=function(e){var k=e.target.dataset&&e.target.dataset.k;if(k==null)return;
  if(k==='⌫')code=code.slice(0,-1);
  else if(k!=='OK'){if(code.length<10)code+=k}
  else{$('lm').textContent='Verifica…';
   fetch(API,{method:'POST',body:JSON.stringify({action:'login',codice:code})}).then(function(r){return r.json()}).then(function(r){
    if(r.error)throw new Error(r.error);token=r.session;try{sessionStorage.setItem('s',token);localStorage.setItem(KS,token)}catch(x){}m.remove();ok()
   }).catch(function(x){code='';paint();$('lm').textContent=x.message||'Errore'})}
  paint()}})}
function api(b){return fetch(API,{method:'POST',body:JSON.stringify(Object.assign({session:token},b))}).then(function(r){return r.json()}).then(function(r){
 if(r.error){if(r.error==='SESSIONE_SCADUTA'){token='';return askLogin().then(function(){return api(b)})}throw new Error(r.error)}return r},function(){throw new Error('Connessione non riuscita')})}

/* ---- squadre e giocatori (Persone + Tesseramenti), salvati sul tablet per l'uso offline ---- */
teams=function(){return J(KRO,{gruppi:[]}).gruppi.map(function(x){return x.gruppo})};
roster=function(sq){var g=J(KRO,{gruppi:[]}).gruppi.filter(function(x){return x.gruppo===sq})[0];
 return g?g.atleti.map(function(a){return{pk:'p|'+a.id,n:String(a.n||''),nm:((a.cog||'')+' '+(a.nome||'')).trim(),t:0}}).sort(byNum):[]};
/* qui non c'e' un tavolo collegato: tempo, quintetto e falli si gestiscono sempre da questo dispositivo */
linked=function(){return false};
var _sg=startGame;
startGame=function(id){var g=D.games.filter(function(z){return z.id===id})[0];
 if(g&&!g.roster&&g.sq&&roster(g.sq).length)return scegliConvocati(g,false);
 _sg(id)};

/* ---- convocati: si scelgono all'inizio e si possono cambiare dal menu ----
   Se per questo gruppo e questa data esiste una convocazione compare l'interruttore «Dalla convocazione / A mano»:
   - Dalla convocazione: spunta chi ha risposto «Ci sarà» o non ha ancora risposto, lascia fuori chi ha detto «Non ci sarà» e BLOCCA l'elenco.
   - A mano: sblocca e scegli tu.
   All'inizio partita è «Dalla convocazione»; dal menu 👥 Convocati (partita in corso) parte «A mano», per non cambiare l'elenco attuale. */
var MAXR=12; /* giocatori a referto */
function scegliConvocati(g,modifica){
 var tutti=roster(g.sq),ora={};(g.roster||[]).forEach(function(p){ora[p.pk]=1});
 var fisso={};if(modifica){R.log.forEach(function(e){if(e.pk)fisso[e.pk]=1;(e.on||[]).forEach(function(k){fisso[k]=1})});R.on.forEach(function(k){fisso[k]=1});D.shots.forEach(function(z){if(z.g===g.id)fisso[z.pk]=1})}
 var extra=(g.extra||[]).filter(function(p){return!p.t}).length,max=MAXR-extra;
 var sel={};tutti.forEach(function(p){if(ora[p.pk]||fisso[p.pk])sel[p.pk]=1});
 var cv=null,modo=modifica?'man':'conv',tocc=0; /* cv = convocazione trovata per questa data (st: risposta di ogni atleta) */
 var m=document.createElement('div');m.className='mo';m.id='conv';m.style.zIndex=55;
 m.innerHTML='<div class="md" style="max-height:92vh;overflow:auto;width:min(520px,94vw)"><h3>Convocati · '+esc(g.sq)+'</h3><div class="hint">Tocca chi gioca questa partita: massimo '+MAXR+' a referto.'+(modifica?' Chi è già sceso in campo non si può togliere.':'')+'</div><div id="ct_cv"></div><div class="row" style="margin:8px 0"><button id="ct_all" style="min-height:44px">Tutti</button><button id="ct_no" style="min-height:44px">Nessuno</button></div><div id="ct_l"></div><div class="row" style="position:sticky;bottom:-16px;background:inherit;padding:10px 0"><button id="ct_x" style="min-height:48px">Annulla</button><button id="ct_ok" class="gold" style="min-height:48px"></button></div></div>';
 document.body.appendChild(m);
 var q=function(i){return m.querySelector('#'+i)};
 function applicaConv(){sel={};var n=0;cv.extra=0;
  tutti.forEach(function(p){if(fisso[p.pk]){sel[p.pk]=1;n++}});
  tutti.forEach(function(p){var s=cv.st[p.pk];if(fisso[p.pk]||s===undefined||s==='No')return;if(n<max){sel[p.pk]=1;n++}else cv.extra++})}
 function cvUi(){var b=q('ct_cv');
  if(!cv){b.innerHTML='';return}
  if(!cv.n){b.innerHTML='<div class="hint">Nessuna convocazione per questa data: scegli tu i convocati.</div>';return}
  var no=Object.keys(cv.st).filter(function(k){return cv.st[k]==='No'}).length,ok=Object.keys(cv.st).length-no;
  b.innerHTML='<div class="row" style="margin:6px 0"><button data-m="conv" style="min-height:44px'+(modo==='conv'?';background:var(--gold);color:#111':'')+'">Dalla convocazione ('+ok+')</button><button data-m="man" style="min-height:44px'+(modo==='man'?';background:var(--gold);color:#111':'')+'">A mano</button></div>'
   +'<div class="hint">'+(modo==='conv'?'Elenco preso dalla convocazione'+(cv.n>1?' ('+cv.n+' unite)':'')+(no?' · '+no+' hanno risposto «Non ci sarà»':'')+(cv.extra?' · altri '+cv.extra+' oltre il massimo di '+MAXR+': passa ad «A mano» per scegliere chi lasciare fuori':'')+'. Elenco bloccato.':'Scelta a mano: tocca i giocatori.')+'</div>'}
 function paint(){var bl=!!(cv&&cv.n&&modo==='conv');
  q('ct_l').style.pointerEvents=bl?'none':'';
  q('ct_l').innerHTML=tutti.map(function(p,i){var s=sel[p.pk],z=cv&&cv.n?cv.st[p.pk]:null,t=cv&&cv.n?(z===undefined?' · non convocato':z==='No'?' · non ci sarà':z===''?' · ?':''):'';
   return'<button data-i="'+i+'" style="display:block;width:100%;min-height:44px;margin:4px 0;text-align:left;padding:0 12px'+(s?';background:var(--gold);color:#111':'')+'">'+(s?'✓ ':'')+'#'+esc(p.n)+' '+esc(p.nm)+esc(t)+'</button>'}).join('');
  var n=Object.keys(sel).length;q('ct_ok').textContent=(modifica?'Salva':'Inizia')+' ('+(n+extra)+'/'+MAXR+')';q('ct_all').hidden=tutti.length>max||bl;q('ct_no').hidden=bl}
 q('ct_l').onclick=function(e){var b=e.target.closest('[data-i]');if(!b)return;tocc=1;var k=tutti[+b.dataset.i].pk;if(fisso[k])return toast('È già sceso in campo');if(sel[k])delete sel[k];else{if(Object.keys(sel).length>=max)return toast('Massimo '+MAXR+' a referto: togli prima un giocatore');sel[k]=1}paint()};
 q('ct_cv').onclick=function(e){var b=e.target.closest('[data-m]');if(!b||!cv||!cv.n)return;modo=b.dataset.m;if(modo==='conv')applicaConv();cvUi();paint()};
 q('ct_all').onclick=function(){tutti.forEach(function(p){sel[p.pk]=1});paint()};
 q('ct_no').onclick=function(){sel={};tutti.forEach(function(p){if(fisso[p.pk])sel[p.pk]=1});paint()};
 q('ct_x').onclick=function(){m.remove();if(!modifica){mutD(function(){D.games=D.games.filter(function(z){return z.id!==g.id});if(D.cur===g.id)D.cur=''});render()}};
 q('ct_ok').onclick=function(){var l=tutti.filter(function(p){return sel[p.pk]});if(!l.length)return toast('Scegli almeno un giocatore');if(l.length>max)return toast('Massimo '+MAXR+' a referto');
  var altri=(g.roster||[]).filter(function(p){return p.t||!tutti.some(function(z){return z.pk===p.pk})});
  mutD(function(){var x=D.games.filter(function(z){return z.id===g.id})[0];if(x)x.roster=l.concat(altri)});m.remove();if(modifica)render();else _sg(g.id)};
 paint();
 /* cerco la convocazione di questo gruppo e di questa data (se ce n'è più di una, si uniscono). Senza accesso o offline: si sceglie a mano. */
 var d0=g.d||today(),base=new URL('conferma.html',location.href).href;
 api({action:'convoca',op:'lista'}).then(function(r){
  var Ls=r.data.lista.filter(function(c){return c.gruppo===g.sq&&c.data===d0});
  if(!Ls.length)return{n:0};
  return Promise.all(Ls.map(function(c){return api({action:'convoca',op:'dettaglio',id:c.id,base:base})})).then(function(rs){
   var st={};rs.forEach(function(x){x.data.righe.forEach(function(r){var k='p|'+r.pid,v=r.risposta||'',o=st[k];
    if(o===undefined||v==='Sì'||(v===''&&o==='No'))st[k]=v});});
   return{n:Ls.length,st:st}})
 }).then(function(x){if(!document.body.contains(m))return;cv=x;if(modo==='conv'&&tocc)modo='man';if(cv.n&&modo==='conv')applicaConv();cvUi();paint()}).catch(function(){})}
function loadRoster(){return api({action:'tiri',op:'rosa'}).then(function(r){localStorage.setItem(KRO,JSON.stringify({ts:Date.now(),s:token,gruppi:r.data.gruppi}));toast('Rose aggiornate');render()}).catch(function(e){toast(e.message)})}

/* ---- liberi, cambi e minuti: copiati nella partita, cosi' restano anche quando il registro si azzera ---- */
function cambi(){var cur=null,out=[];R.log.forEach(function(e){if(e.k!=='lineup')return;if(cur===null)cur=(e.on0||[]).slice();
 var via=function(ev){return function(pk){out.push({pk:pk,ev:ev,q:e.q,tm:fmt(e.c)})}};
 cur.filter(function(k){return e.on.indexOf(k)<0}).forEach(via('Esce'));e.on.filter(function(k){return cur.indexOf(k)<0}).forEach(via('Entra'));cur=e.on.slice()});return out}
var _sr=saveR;
saveR=function(){_sr();if(!R.g)return;
 var f=R.log.filter(function(e){return e.k==='ft'}).map(function(e){return{pk:e.pk,n:e.n,r:e.r,q:e.q}}),c=cambi(),m=R.sec||{};
 var pieno=f.length||c.length||Object.keys(m).length;if(!pieno&&!R.hadFt)return;if(pieno&&!R.hadFt){R.hadFt=1;_sr()}
 var g=G();if(!g||JSON.stringify([g.ft||[],g.cambi||[],g.sec||{}])===JSON.stringify([f,c,m]))return;
 mutD(function(){var x=D.games.filter(function(z){return z.id===R.g})[0];if(x){x.ft=f;x.cambi=c;x.sec=m;delete x.sent}})};

/* ---- elenco partite sul tablet: anche quelle con soli tiri liberi ---- */
savedCard=function(){var n=function(g){return D.shots.filter(function(z){return z.g===g.id}).length};
 var mie=teams(),gs=D.games.filter(function(g){return mie.indexOf(g.sq)>=0}).filter(function(g){return n(g)||(g.ft||[]).length||Object.keys(g.sec||{}).length});if(!gs.length)return'';
 return'<div class="card"><b>🎯 Partite con tiri su questo tablet</b>'+gs.map(function(g){var k=n(g),f=(g.ft||[]).length;
  return'<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--ln)"><b>'+esc(g.sq||'')+'</b> vs <b>'+esc(g.av||'')+'</b><div class="hint">'+esc(g.d||'')+' · '+k+' tiri · '+f+' liberi'+(Object.keys(g.sec||{}).length?' · minuti ✓':'')+' · '+(g.sent===k?'✓ inviata':'non ancora inviata')+'</div><div class="row">'+(g.sent===k?'':'<button class="gold" data-a="gsend" data-v="'+g.id+'">Invia all\'archivio</button>')+'<button data-a="gdel" data-v="'+g.id+'" style="color:#ff8a96">Elimina dal tablet</button></div></div>'}).join('')+'</div>'};

/* ---- partite inviate per intero: si tolgono dal tablet ---- */
function togli(ids){if(!ids.length)return;mutD(function(){D.games=D.games.filter(function(z){return ids.indexOf(z.id)<0});D.shots=D.shots.filter(function(z){return ids.indexOf(z.g)<0});if(ids.indexOf(D.cur)>=0)D.cur=''})}
togli(D.games.filter(function(g){return g.id!==R.g&&g.sent!==undefined&&g.sent===D.shots.filter(function(z){return z.g===g.id}).length}).map(function(g){return g.id}));

/* ---- invio dei tiri al foglio "Tiri" ---- */
sendTiri=function(id,quiet){var g=D.games.filter(function(z){return z.id===id})[0];if(!g)return Promise.resolve(0);
 var sh=D.shots.filter(function(z){return z.g===id}),ft=g.ft||[],cb=g.cambi||[],sec=g.sec||{},mk=Object.keys(sec);
 if(!sh.length&&!ft.length&&!mk.length){if(!quiet)toast('Nessun dato da inviare');return Promise.resolve(0)}
 var idp=function(pk){return pk.indexOf('p|')===0?pk.slice(2):''},noFt=false,noEv=false;
 var check=(ft.length||cb.length||mk.length)?api({action:'tiri',op:'rosa'}).then(function(r){noFt=ft.length>0&&!r.data.tl;noEv=(cb.length>0||mk.length>0)&&!r.data.ev}):Promise.resolve();
 return check.then(function(){
  var P={};ours(g).forEach(function(p){P[p.pk]=p});
  var riga=function(pk,o){var p=P[pk]||{};return Object.assign({i:idp(pk),n:p.n||'',nm:p.nm||'',q:1,v:0,r:0,x:0,y:0},o)};
  var tiri=sh.map(function(z){return{i:idp(z.pk),n:z.n,nm:z.nm,q:z.q,v:z.v,r:z.r,x:z.x,y:z.y,ev:'Tiro'}});
  if(!noFt)tiri=tiri.concat(ft.map(function(z){return riga(z.pk,{n:z.n,nm:(P[z.pk]||{}).nm||('N° '+z.n),q:z.q,v:1,r:z.r,ev:'Libero'})}));
  if(!noEv)tiri=tiri.concat(cb.map(function(z){return riga(z.pk,{q:z.q,ev:z.ev,tm:z.tm})}),mk.map(function(pk){return riga(pk,{ev:'Minuti',tm:fmt(sec[pk])})}));
  return api({action:'tiri',op:'invia',partita:{id:id,gruppo:g.sq,avv:g.av,data:g.d||today()},tiri:tiri})})
 .then(function(){var manca=noFt||noEv;mutD(function(){var x=D.games.filter(function(z){return z.id===id})[0];if(x&&manca)delete x.sent});if(!manca)togli([id]);
  if(manca)toast('Liberi o minuti NON inviati: aggiorna lo script e invia di nuovo');else if(!quiet)toast('Partita inviata e tolta dal tablet');render();return sh.length},
  function(e){if(!quiet)toast('Invio non riuscito: '+e.message);return 0})};

/* ---- schermata iniziale: tolgo il calendario, aggiungo Scarica rose e Statistiche ---- */
var _r=render,HS=location.hash==='#statistiche'||/[?&]stat=1/.test(location.search); var SOLO=HS&&!!token,st0=null;
if(SOLO){st0=document.createElement('style');st0.textContent='#app{display:none!important}#stv{overflow:auto}';document.head.appendChild(st0);setTimeout(function(){if(!$('stv')&&st0){st0.remove();SOLO=false}},10000)} /* arrivo dal gestionale: apre subito le statistiche appena le rose sono pronte */
render=function(){_r();if(SOLO){var ov=$('stv');if(!ov){SF.g=SF.g||defTeam();openStat()}else if(!SF.g&&defTeam()){SF.g=defTeam();openStat()}else if(!SF.g)drawStat()}var pv=document.querySelector('.md [data-a=prevq]');
 if(pv&&G()&&!document.querySelector('[data-a=conv]'))pv.insertAdjacentHTML('beforebegin','<button class="mi" data-a="conv">👥 Convocati</button>');
 if(G())return;
 var c=document.querySelector('[data-a=cal]');if(c)c.remove();
 var k=document.querySelector('[data-a=crea]');
 if(k&&!document.querySelector('[data-a=rose]'))k.parentNode.insertAdjacentHTML('beforeend','<button data-a="rose">⬇ Scarica rose</button><button data-a="stat">📊 Statistiche</button>')};

/* ---- nuova partita da una convocazione: compila gruppo, data e avversario (la data serve per ritrovare i convocati) ---- */
var CVL=null,CVP=null,_r2=render;
function menuConv(){var ns=$('ns'),nd=$('nd');if(!ns||!nd||$('ncv')||!CVL)return;
 var L=CVL.filter(function(c){return c.data>=today()&&teams().indexOf(c.gruppo)>=0}).sort(function(a,b){return a.data.localeCompare(b.data)});if(!L.length)return;
 var d=document.createElement('div');d.innerHTML='<label>Da una convocazione</label><select id="ncv"><option value="">— scegli, oppure compila a mano —</option>'+L.map(function(c,i){return'<option value="'+i+'">'+esc(c.data.split('-').reverse().join('/')+' · '+c.gruppo+' · '+c.titolo)+'</option>'}).join('')+'</select>';
 ns.parentNode.insertBefore(d,document.querySelector('label[for=ns]')||ns);
 d.querySelector('select').onchange=function(e){var c=L[e.target.value];if(!c||e.target.value==='')return;ns.value=c.gruppo;ns.dispatchEvent(new Event('change',{bubbles:true}));
  var set=function(id,v){var x=$(id);if(x)x.value=v};set('nd',c.data);set('nv',String(c.titolo||'').replace(/^\s*(partita\s+)?(vs\.?|contro)\s+/i,''))}}
render=function(){_r2();if(!token||G())return;menuConv();
 if(!CVP&&$('ns'))CVP=api({action:'convoca',op:'lista'}).then(function(r){CVL=r.data.lista;menuConv()}).catch(function(){CVP=null})};

/* ---- statistiche (squadra e singolo atleta) ---- */
/* squadra di partenza: Admin e Segreteria scelgono, l'Allenatore trova la sua gia' impostata */
function ruolo(){var u=J('rb_navu',null);return u&&u.ruolo||''}
function sceglie(){var r=ruolo();return r==='Admin'||r==='Segreteria'}
function defTeam(){var t=teams();return t.length===1?t[0]:(sceglie()?'':(t[0]||''))}
function openStat(){var o=$('stv');if(!o){o=document.createElement('div');o.id='stv';o.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:40';document.body.appendChild(o)}
 ST=null;drawStat();if(!SF.g)return;
 api({action:'tiri',op:'stat',gruppo:SF.g}).then(function(r){ST=r.data;drawStat()}).catch(function(e){ST={partite:[],tiri:[],err:e.message};drawStat()})}
function drawStat(){var o=$('stv');if(!o)return;
 var op=function(v,t,s){return'<option value="'+esc(v)+'"'+(s?' selected':'')+'>'+esc(t)+'</option>'};
 var h='<div class="wrap"><h1>📊 Statistiche tiri</h1><div class="card"><label>Squadra</label><select data-s="g"'+(teams().length===1&&!sceglie()?' disabled':'')+'>'+(SF.g?'':op('','Scegli la squadra…',true))+teams().map(function(t){return op(t,t,t===SF.g)}).join('')+'</select></div>';
 var back='<div class="row"><button data-a="sback">← Indietro</button></div></div>';
 if(!SF.g){o.innerHTML=h+'<p class="hint">Scegli una squadra per vedere le statistiche.</p>'+back;return}
 if(!ST){o.innerHTML=h+'<p class="hint">Caricamento…</p>'+back;return}
 if(ST.err){o.innerHTML=h+'<div class="card">'+esc(ST.err)+'</div>'+back;return}
 var tutti=ST.tiri.filter(function(t){return(!SF.gm||t.p===SF.gm)&&(!SF.q||t.q===SF.q)}),base=tutti.filter(function(t){return t.v!==1}),A={};
 tutti.forEach(function(t){var k=t.i||('x|'+t.nm),x=A[k]||(A[k]={nm:t.nm,n:t.n,a:0,m:0,a2:0,m2:0,a3:0,m3:0,f:0,fm:0,pt:0});if(t.v===1){x.f++;if(t.r){x.fm++;x.pt++}return}x.a++;if(t.v===3)x.a3++;else x.a2++;if(t.r){x.m++;x.pt+=t.v;if(t.v===3)x.m3++;else x.m2++}});
 var sec=function(t){var p=String(t||'').split(':');return(+p[0]||0)*60+(+p[1]||0)};
 (ST.eventi||[]).forEach(function(t){if(t.ev!=='Minuti'||(SF.gm&&t.p!==SF.gm))return;var k=t.i||('x|'+t.nm),x=A[k]||(A[k]={nm:t.nm,n:t.n,a:0,m:0,a2:0,m2:0,a3:0,m3:0,f:0,fm:0,pt:0});x.s=(x.s||0)+sec(t.tm)});
 var ks=Object.keys(A).sort(function(a,b){return A[a].nm.localeCompare(A[b].nm)}),sh=base.filter(function(t){return!SF.a||(t.i||('x|'+t.nm))===SF.a}),mk=sh.filter(function(t){return t.r}).length,fl=tutti.filter(function(t){return t.v===1&&(!SF.a||(t.i||('x|'+t.nm))===SF.a)}),fm=fl.filter(function(t){return t.r}).length;
 h+='<div class="card"><div class="row"><div><label>Partita</label><select data-s="gm">'+op('','Tutte le partite',!SF.gm)+ST.partite.map(function(p){return op(p.id,p.d.split('-').reverse().join('/')+' vs '+p.av,SF.gm===p.id)}).join('')+'</select></div>'
  +'<div><label>Giocatore</label><select data-s="a">'+op('','Tutta la squadra',!SF.a)+ks.map(function(k){return op(k,'#'+A[k].n+' '+A[k].nm,SF.a===k)}).join('')+'</select></div></div>'
  +'<div class="row"><div><label>Quarto</label><select data-s="q">'+[0,1,2,3,4,5].map(function(q){return op(q,q?(q<5?'Q'+q:'OT'):'Tutta la gara',SF.q===q)}).join('')+'</select></div>'
  +'<div><label>Mappa</label><select data-s="m">'+op('z','Zone',SF.m==='z')+op('d','Punti sul campo',SF.m==='d')+'</select></div></div></div>'
  +'<div class="card"><div class="hint"><b>'+mk+'/'+sh.length+'</b>'+(sh.length?' ('+Math.round(100*mk/sh.length)+'%)':'')+' dal campo · liberi <b>'+fm+'/'+fl.length+'</b>'+(fl.length?' ('+Math.round(100*fm/fl.length)+'%)':'')+' · <b>'+(fm+sh.reduce(function(s,t){return s+(t.r?t.v:0)},0))+' pt</b></div>'
  +'<div class="court" style="aspect-ratio:1560/1160">'+(SF.m==='z'?zoneSvg(sh):court(sh.map(dot).join('')).replace('id="ct"',''))+'</div>'+(SF.m==='z'?zoneLegend():'')+'</div>'
  +(ks.length?'<div class="card" style="overflow:auto"><table class="tbl"><tr><th>Giocatore</th><th>Min</th><th>Tiri</th><th>%</th><th>2P</th><th>3P</th><th>TL</th><th>Pt</th></tr>'
  +ks.map(function(k){var x=A[k];return'<tr data-a="sp" data-v="'+esc(k)+'"><td>#'+esc(x.n)+' '+esc(x.nm)+'</td><td>'+(x.s&&!SF.q?fmt(x.s):'–')+'</td><td>'+x.m+'/'+x.a+'</td><td>'+(x.a?Math.round(100*x.m/x.a)+'%':'–')+'</td><td>'+x.m2+'/'+x.a2+'</td><td>'+x.m3+'/'+x.a3+'</td><td>'+x.fm+'/'+x.f+'</td><td>'+x.pt+'</td></tr>'}).join('')+'</table></div>':'<p class="hint">Nessun tiro inviato per questa squadra.</p>');
 o.innerHTML=h+back}

document.addEventListener('click',function(e){var b=e.target.closest('[data-a]'),inS=e.target.closest('#stv');
 if(!inS&&!(b&&(b.dataset.a==='rose'||b.dataset.a==='stat'||b.dataset.a==='conv'||(b.dataset.a==='extra'&&G()&&ours(G()).length>=MAXR)||(b.dataset.a==='lineup'&&U.running))))return;
 e.stopImmediatePropagation();if(!b)return;var a=b.dataset.a;
 if(a==='lineup')toast('Ferma il cronometro prima del cambio');
 else if(a==='extra')toast('A referto ci sono già '+MAXR+' giocatori');
 else if(a==='conv'){U.modal=null;render();scegliConvocati(G(),true)}
 else if(a==='rose')loadRoster();
 else if(a==='stat'){if(!teams().length){toast('Scarica prima le rose');return}SF.g=SF.g||defTeam();openStat()}
 else if(a==='sback'){if(SOLO){location.href='index.html';return}var o=$('stv');if(o)o.remove()}
 else if(a==='sp'){SF.a=SF.a===b.dataset.v?'':b.dataset.v;drawStat()}
},true);
document.addEventListener('change',function(e){var k=e.target.dataset&&e.target.dataset.s;if(!k)return;
 SF[k]=k==='q'?+e.target.value:e.target.value;
 if(k==='g'){SF.gm='';SF.a='';openStat();return}
 if(k==='gm')SF.a='';drawStat()});
/* se e' entrata un'altra persona, le rose di prima si cancellano e si riscaricano le sue */
if(token)try{localStorage.setItem(KS,token)}catch(x){}
var vecchie=J(KRO,null);
if(vecchie&&vecchie.s!==token){localStorage.removeItem(KRO);if(token)loadRoster()}
else if(!vecchie&&token)loadRoster();
render();
})();
