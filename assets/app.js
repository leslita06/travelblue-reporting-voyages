(function(){
const T = window.TB, C = T.clients;
const $ = s => document.querySelector(s);
const MOIS = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const COL = {a:'#1d3a56', h:'#5a8ab8', t:'#77a6d5', f:'#bcd3ea'};
const POSTE = {a:'Billets d\'avion', h:'Hôtels', t:'Transferts', f:'Frais de service'};
const nf = new Intl.NumberFormat('fr-FR');
const fmt = n => nf.format(Math.round(n)).replace(/\u202f|\u00a0/g, '\u202f');
const fM = n => { const a = Math.abs(n); if (a >= 1e9) return (n/1e9).toLocaleString('fr-FR',{maximumFractionDigits:2})+' Md'; if (a >= 1e6) return (n/1e6).toLocaleString('fr-FR',{maximumFractionDigits:1})+' M'; if (a >= 1e3) return Math.round(n/1e3).toLocaleString('fr-FR')+' k'; return fmt(n); };
const tot = x => x.a + x.h + x.t + x.f;
const ICON = {
  wallet:'<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.2"/>',
  plane:'<path d="M2 16l20-7-3-2-6 2-6-4-2 1 4 5-4 1-2-1-1 1z"/><path d="M3 21h18"/>',
  avg:'<path d="M4 19h16M7 15l3-4 3 2 4-6"/>',
  budget:'<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6 4"/>',
  save:'<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
  shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8.4-8 9-4.6-.6-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bed:'<path d="M3 18V6M3 14h18v4M21 14v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="10.5" r="1.8"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  warn:'<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'
};
const ic = k => `<svg viewBox="0 0 24 24">${ICON[k]}</svg>`;

// Filtres
const fC = $('#fClient'), fP = $('#fPeriode'), fS = $('#fService');
Object.entries(C).forEach(([k, v]) => fC.insertAdjacentHTML('beforeend', `<option value="${k}">${v.nom}</option>`));
const urlC = new URLSearchParams(location.search).get('entreprise');
if (urlC && C[urlC]) fC.value = urlC;
function fillServices(){
  const s = [...new Set(T.trips.filter(x => x.c === fC.value).map(x => x.s))].sort();
  fS.innerHTML = '<option value="">Tous les services</option>' + s.map(x => `<option>${x}</option>`).join('');
}
const PER = {
  ytd: {y:2026, m:[1,11], lab:'janv.–nov. 2026', cmp:'janv.–nov. 2025', share:11/12},
  t4:  {y:2026, m:[10,11], lab:'oct.–nov. 2026', cmp:'oct.–nov. 2025', share:2/12},
  t3:  {y:2026, m:[7,9], lab:'3ᵉ trimestre 2026', cmp:'3ᵉ trimestre 2025', share:3/12},
  '2025': {y:2025, m:[1,12], lab:'année 2025', cmp:null, share:1}
};
const inP = (x, y, m) => { const yy = +x.d.slice(0,4), mm = +x.d.slice(5,7); return yy === y && mm >= m[0] && mm <= m[1]; };

let charts = {}, rows = [], shown = 12;
Chart.defaults.font.family = 'Inter, system-ui, sans-serif'; Chart.defaults.font.size = 11.5; Chart.defaults.color = '#6b7280';
const mk = (id, cfg) => { if (charts[id]) charts[id].destroy(); charts[id] = new Chart($('#'+id), cfg); };
const tip = {backgroundColor:'#1d3a56', padding:10, cornerRadius:8, titleFont:{weight:'600'}, callbacks:{}};

function render(){
  const c = fC.value, P = PER[fP.value], sv = fS.value, cl = C[c];
  const base = T.trips.filter(x => x.c === c && (!sv || x.s === sv));
  const cur = base.filter(x => inP(x, P.y, P.m));
  const prev = P.cmp ? base.filter(x => inP(x, P.y - 1, P.m)) : null;
  $('#nomClient').textContent = cl.nom;
  $('#secteur').textContent = `${cl.secteur} · ${cl.effectif} salariés · ${P.lab}${sv ? ' · ' + sv : ''}`;
  const dm = new Date(T.maj); $('#maj').textContent = dm.toLocaleDateString('fr-FR', {day:'numeric', month:'long', year:'numeric'}) + ' à ' + dm.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'});

  // Indicateurs
  const S = arr => arr.reduce((s, x) => s + tot(x), 0);
  const sCur = S(cur), sPrev = prev ? S(prev) : null;
  const nV = cur.length, voy = new Set(cur.map(x => x.v)).size;
  const moy = nV ? sCur / nV : 0, moyP = prev && prev.length ? sPrev / prev.length : null;
  const conf = nV ? cur.filter(x => !x.hp).length / nV : 0, confP = prev && prev.length ? prev.filter(x => !x.hp).length / prev.length : null;
  const ant = nV ? cur.reduce((s, x) => s + x.an, 0) / nV : 0, antP = prev && prev.length ? prev.reduce((s, x) => s + x.an, 0) / prev.length : null;
  const eco = cur.reduce((s, x) => s + x.eco, 0);
  const nuits = cur.reduce((s, x) => s + x.n, 0), hot = cur.reduce((s, x) => s + x.h, 0);
  const budget = cl.budget * P.share * (sv ? 0 : 1);
  const pct = (a, b) => b ? (a - b) / b : null;
  const dlt = (v, goodWhenDown, unit) => { if (v === null || !isFinite(v)) return '<span class="d nt">exercice de référence</span>'; const up = v > 0; const cls = (up === !goodWhenDown) ? 'good' : 'badd'; const s = unit === 'pt' ? `${up ? '+' : ''}${(v*100).toLocaleString('fr-FR',{maximumFractionDigits:1})} pt` : unit === 'j' ? `${up ? '+' : ''}${v.toLocaleString('fr-FR',{maximumFractionDigits:1})} j` : `${up ? '+' : ''}${(v*100).toLocaleString('fr-FR',{maximumFractionDigits:1})} %`; return `<span class="d ${cls}">${s}</span>`; };
  const vs = P.cmp ? `vs ${P.cmp}` : '';
  const K = [
    ['wallet', 'Dépenses de voyage (FCFA TTC)', `${fM(sCur)}`, `${dlt(pct(sCur, sPrev), true)} ${vs}`],
    ['plane', 'Voyages réalisés', `${nV}`, `${voy} voyageurs · ${prev ? dlt(pct(nV, prev.length), false) + ' ' + vs : ''}`],
    ['avg', 'Coût moyen par voyage (FCFA TTC)', `${fM(moy)}`, `${dlt(moyP ? pct(moy, moyP) : null, true)} ${vs}`],
    sv ? ['budget', 'Budget voyages (FCFA TTC)', '—', 'Budget suivi au niveau de l\'entreprise'] :
    ['budget', 'Budget voyages consommé (FCFA TTC)', `${Math.round(sCur / budget * 100)}<small>%</small>`, `${fM(sCur)} sur ${fM(budget)} FCFA TTC prévus<div class="bar-mini" style="width:100%"><i style="width:${Math.min(100, sCur / budget * 100)}%"></i></div>`],
    ['save', 'Économies négociées (FCFA TTC)', `${fM(eco)}`, 'Tarifs entreprise comparés aux tarifs publics'],
    ['shield', 'Respect de la politique voyage', `${Math.round(conf * 100)}<small>%</small>`, `${dlt(confP !== null ? conf - confP : null, false, 'pt')} ${vs}`],
    ['clock', 'Anticipation moyenne', `${ant.toLocaleString('fr-FR',{maximumFractionDigits:0})}<small>jours</small>`, `${dlt(antP !== null ? ant - antP : null, false, 'j')} ${vs}`],
    ['bed', 'Nuit d\'hôtel moyenne (FCFA TTC)', `${fM(nuits ? hot / nuits : 0)}`, `${fmt(nuits)} nuits réservées`]
  ];
  $('#synthese').innerHTML = K.map(k => `<div class="kpi"><div class="kpi-h"><span class="ic">${ic(k[0])}</span>${k[1]}</div><div class="kpi-v">${k[2]}</div><div class="kpi-f">${k[3]}</div></div>`).join('');

  // Voyages à venir
  const av = T.avenir.filter(x => x.c === c && (!sv || x.s === sv)).sort((a, b) => a.d.localeCompare(b.d));
  $('#nbAvenir').textContent = `${av.length} voyage${av.length > 1 ? 's' : ''}`;
  const dd = s => new Date(s + 'T12:00').toLocaleDateString('fr-FR', {day:'numeric', month:'short'});
  const stc = s => s === 'Billet émis' ? 'emis' : s === 'Option posée' ? 'opt' : 'dem';
  $('#tripsAvenir').innerHTML = av.length ? av.map(x => `<div class="trip${x.ok ? '' : ' alert'}">
    <div class="trip-t"><div><div class="who">${x.v}</div><div class="role">${x.role} · ${x.s}</div></div><span class="st ${stc(x.statut)}">${x.statut}</span></div>
    <div class="route">Abidjan ${ic('arrow')} ${x.dest}</div>
    <div class="meta"><span>Dates</span><b>${dd(x.d)} → ${dd(x.r)} ${x.r.slice(0,4)}</b><span>Transport</span><b>${x.vol}${x.cl !== '—' ? ' · ' + (x.cl === 'Premium' ? 'premium economy' : 'économique') : ''}</b><span>Hôtel</span><b>${x.hotel}</b></div>
    ${x.note ? `<div class="note${x.ok ? ' ok' : ''}">${ic(x.ok ? 'check' : 'warn')}<span>${x.note}</span></div>` : ''}
    <div class="trip-f"><span class="role">Total du voyage (FCFA TTC)</span><span class="amt">${x.tot ? fmt(x.tot) : '<small>à confirmer</small>'}</span></div>
  </div>`).join('') : '<p class="role">Aucun voyage programmé pour ce service.</p>';

  // Dépenses mensuelles
  const months = []; for (let m = P.m[0]; m <= P.m[1]; m++) months.push(m);
  const byM = (arr, y, k) => months.map(m => arr.filter(x => +x.d.slice(0,4) === y && +x.d.slice(5,7) === m).reduce((s, x) => s + (k ? x[k] : tot(x)), 0));
  const ds = ['a','h','t','f'].map(k => ({type:'bar', label:POSTE[k], data:byM(cur, P.y, k), backgroundColor:COL[k], stack:'s', borderRadius:4, maxBarThickness:42}));
  if (prev) ds.push({type:'line', label:'Total ' + P.cmp, data:byM(prev, P.y - 1), borderColor:'#c9822b', backgroundColor:'#c9822b', borderDash:[5,4], pointRadius:3, borderWidth:2, tension:.3});
  $('#legMois').innerHTML = ['a','h','t','f'].map(k => `<span><i style="background:${COL[k]}"></i>${POSTE[k]}</span>`).join('') + (prev ? `<span><i class="ln" style="background:#c9822b"></i>Total ${P.cmp}</span>` : '');
  mk('cMois', {data:{labels:months.map(m => MOIS[m-1]), datasets:ds}, options:{maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{...tip, mode:'index', intersect:false, callbacks:{label:i => ` ${i.dataset.label} : ${fmt(i.raw)} FCFA TTC`}}}, scales:{x:{grid:{display:false}, stacked:true}, y:{stacked:true, grid:{color:'#eef1f4'}, border:{display:false}, ticks:{callback:v => fM(v)}}}}});

  // Destinations
  const grp = (arr, k) => { const o = {}; arr.forEach(x => o[x[k]] = (o[x[k]] || 0) + tot(x)); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const dst = grp(cur, 'dest').slice(0, 10);
  mk('cDest', {type:'bar', data:{labels:dst.map(d => d[0]), datasets:[{data:dst.map(d => d[1]), backgroundColor:dst.map((d, i) => i < 3 ? '#1d3a56' : '#77a6d5'), borderRadius:5, maxBarThickness:18}]}, options:{indexAxis:'y', maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{...tip, callbacks:{label:i => ` ${fmt(i.raw)} FCFA TTC`}}}, scales:{x:{grid:{color:'#eef1f4'}, border:{display:false}, ticks:{callback:v => fM(v), maxTicksLimit:5}}, y:{grid:{display:false}}}}});

  // Postes
  const pv = ['a','h','t','f'].map(k => cur.reduce((s, x) => s + x[k], 0));
  mk('cPoste', {type:'doughnut', data:{labels:Object.values(POSTE), datasets:[{data:pv, backgroundColor:Object.values(COL), borderWidth:2, borderColor:'#fff'}]}, options:{cutout:'70%', maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{...tip, callbacks:{label:i => ` ${fmt(i.raw)} FCFA TTC`}}}}});
  $('#donutC').innerHTML = `<b>${fM(sCur)}</b><span>FCFA TTC</span>`;
  $('#lPoste').innerHTML = ['a','h','t','f'].map((k, i) => `<li><i style="background:${COL[k]}"></i>${POSTE[k]}<span class="v">${fM(pv[i])}</span><span class="p">${sCur ? Math.round(pv[i] / sCur * 100) : 0} %</span></li>`).join('');

  // Barres services / compagnies
  const bars = (el, list) => { const mx = list.length ? list[0][1] : 1; $(el).innerHTML = list.map(([l, v]) => `<div class="brow"><span class="lb" title="${l}">${l}</span><span class="tr"><i style="width:${v / mx * 100}%"></i></span><span class="vv">${fM(v)}</span></div>`).join(''); };
  bars('#bService', grp(cur, 's'));
  const cie = {}; cur.forEach(x => cie[x.cie] = (cie[x.cie] || 0) + x.a);
  bars('#bCie', Object.entries(cie).sort((a, b) => b[1] - a[1]).slice(0, 6));

  // Politique
  const hp = cur.filter(x => x.hp);
  mk('cConf', {type:'doughnut', data:{datasets:[{data:[nV - hp.length, hp.length], backgroundColor:['#5a8ab8', '#f0d3a8'], borderWidth:0}]}, options:{cutout:'78%', maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{enabled:false}}}});
  $('#gConf').innerHTML = `<b>${Math.round(conf * 100)} %</b><span>des voyages<br>conformes</span>`;
  const mot = {}; hp.forEach(x => { mot[x.hp] = mot[x.hp] || {n:0, s:0}; mot[x.hp].n++; mot[x.hp].s += tot(x); });
  const MD = {'Réservation à moins de 7 jours':'Tarifs plus élevés à l\'approche du départ', 'Hôtel au-dessus du plafond':'Nuit au-delà de 180 € (118 072 FCFA)', 'Classe supérieure non justifiée':'Premium sur un vol de moins de 7 h'};
  $('#motifs').innerHTML = Object.keys(mot).length ? Object.entries(mot).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `<li><div class="m1"><span>${k}</span><b>${v.n} voyage${v.n > 1 ? 's' : ''}</b></div><div class="m2">${MD[k]} · ${fM(v.s)} FCFA TTC concernés</div></li>`).join('') : '<li>Aucun écart sur la période.</li>';

  const bk = [['Moins de 7 j', 0, 6], ['7 à 14 j', 7, 14], ['15 à 30 j', 15, 30], ['Plus de 30 j', 31, 999]];
  const bv = bk.map(b => cur.filter(x => x.an >= b[1] && x.an <= b[2]));
  mk('cAnticip', {type:'bar', data:{labels:bk.map(b => b[0]), datasets:[{data:bv.map(a => a.length), backgroundColor:['#f0d3a8', '#77a6d5', '#5a8ab8', '#1d3a56'], borderRadius:6, maxBarThickness:56}]}, options:{maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{...tip, callbacks:{label:i => ` ${i.raw} voyages`}}}, scales:{x:{grid:{display:false}}, y:{grid:{color:'#eef1f4'}, border:{display:false}, ticks:{precision:0}}}}});
  const avgB = a => a.length ? a.reduce((s, x) => s + x.a, 0) / a.length : 0;
  const late = avgB(bv[0]), early = avgB([...bv[2], ...bv[3]]);
  $('#hintAnticip').innerHTML = bv[0].length && early ? `Les billets réservés moins de 7 jours avant le départ ont coûté en moyenne <b>${fM(late)} FCFA TTC</b>, contre <b>${fM(early)} FCFA TTC</b> pour ceux réservés plus de 15 jours avant.` : 'Pas assez de réservations tardives sur la période pour comparer.';

  rows = cur.slice().sort((a, b) => b.d.localeCompare(a.d)); shown = 12; table();
}
function table(){
  const q = $('#q').value.trim().toLowerCase();
  const r = q ? rows.filter(x => (x.v + ' ' + x.dest + ' ' + x.s + ' ' + x.cie).toLowerCase().includes(q)) : rows;
  $('#tbody').innerHTML = r.slice(0, shown).map(x => `<tr><td>${new Date(x.d + 'T12:00').toLocaleDateString('fr-FR')}</td><td>${x.v}</td><td>${x.s}</td><td>${x.dest} <span class="role">· ${x.pays}</span></td><td>${x.cie} · ${x.cl === 'Premium' ? 'premium' : 'éco.'}</td><td class="r">${x.n}</td><td class="r">${fmt(tot(x))}</td><td>${x.hp ? `<span class="tag ko" title="${x.hp}">${x.hp}</span>` : '<span class="tag ok">Conforme</span>'}</td></tr>`).join('');
  $('#tCount').textContent = `${Math.min(shown, r.length)} sur ${r.length} voyages`;
  $('#more').style.display = shown < r.length ? '' : 'none';
}
fC.addEventListener('change', () => { fillServices(); history.replaceState(null, '', '?entreprise=' + fC.value + location.hash); render(); });
fP.addEventListener('change', render); fS.addEventListener('change', render);
$('#q').addEventListener('input', () => { shown = 12; table(); });
$('#more').addEventListener('click', () => { shown += 20; table(); });
fillServices(); render();

// Navigation active
const links = [...document.querySelectorAll('.nav a')];
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), {rootMargin:'-40% 0px -55% 0px'});
['synthese', 'avenir', 'depenses', 'politique', 'detail'].forEach(id => io.observe(document.getElementById(id)));
})();
