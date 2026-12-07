/* ZAF'S ACTU — application (HTML/CSS/JS pur, sans dépendance). Données : data.js (démo). */
(function(){
"use strict";

/* ---------- état persistant ---------- */
const KEY = "zaf.state.v1";
function defTz(){ try{ return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; }catch(e){ return "UTC"; } }
const DEFAULTS = {
  lang:"fr", theme:"auto", dataSaver:false, tz:defTz(),
  bookmarks:[], followed:[], rules:[], savedSearches:[], notifs:[], notified:{}, reports:[],
  daily:{date:"", n:0},
  set:{pause:false, mode:"immediate", min:"medium", cap:10, quietOn:false, qFrom:"22:00", qTo:"07:00", push:false}
};
let S;
function load(){
  try{ const r = JSON.parse(localStorage.getItem(KEY)||"null"); S = Object.assign({}, DEFAULTS, r||{}); S.set = Object.assign({}, DEFAULTS.set, (r&&r.set)||{}); }
  catch(e){ S = JSON.parse(JSON.stringify(DEFAULTS)); }
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
load();

/* ---------- utilitaires ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v==null?"":v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const L = () => I18N[S.lang] || I18N.fr;
const T = k => { const v = L()[k]; return v!=null ? v : (I18N.fr[k]!=null ? I18N.fr[k] : k); };
const catName = c => (L().cats||I18N.fr.cats)[c] || c;
const cName = cc => (COUNTRIES[cc] && (COUNTRIES[cc][S.lang]||COUNTRIES[cc].fr)) || cc;
const txt = o => o ? (o[S.lang==="en"?"en":"fr"]) : "";  /* MG : repli français (voir note dans l'interface) */
const PRIO = {4:"critical",3:"high",2:"medium",1:"low"};
const PRIO_NUM = {critical:4,high:3,medium:2,low:1};
const pName = n => T("p_"+PRIO[n]);
const sName = s => T("s_"+s);
function ageMin(x){ return Math.max(0, Math.round(x.age + (Date.now()-x.loadedAt)/60000)); }
function fmtAge(m){ if(m<60) return T("min_ago").replace("{n}",m); if(m<1440) return T("h_ago").replace("{n}",Math.round(m/60)); return T("d_ago").replace("{n}",Math.round(m/1440)); }
function toast(msg){ const t=$("#toast"); t.textContent=msg; t.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>t.hidden=true,3500); }
const story = id => STORIES.find(s=>s.id===id);
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- navigation ---------- */
const ROUTES = [
  ["/","nav_home","🏠"],["/feed","nav_feed","📰"],["/map","nav_map","🗺️"],
  ["/saved","nav_saved","⭐"],["/notifications","nav_notif","🔔"],["/settings","nav_settings","⚙️"]
];
function route(){
  const h = location.hash.replace(/^#/,"") || "/";
  const [path, qs] = h.split("?");
  return {path, q:new URLSearchParams(qs||"")};
}
function renderChrome(cur){
  document.documentElement.lang = S.lang;
  $("#lang").value = S.lang;
  $("#nav").innerHTML = ROUTES.map(r=>`<a href="#${r[0]}" ${cur===r[0]?'aria-current="page"':""}>${esc(T(r[1]))}</a>`).join("");
  $("#tabbar").innerHTML = ROUTES.map(r=>`<a href="#${r[0]}" ${cur===r[0]?'aria-current="page"':""}><span aria-hidden="true">${r[2]}</span>${esc(T(r[1]))}</a>`).join("");
  $("#demoBar").textContent = T("demo");
  document.querySelectorAll("[data-i18n]").forEach(n=>n.textContent=T(n.dataset.i18n));
  const un = S.notifs.filter(n=>!n.read && n.status==="displayed").length;
  const b = $("#badge"); b.hidden = !un; b.textContent = un;
  $("#bell").setAttribute("aria-label", T("nav_notif")+" ("+un+")");
  applyTheme();
}
function applyTheme(){
  const r = document.documentElement;
  if(S.theme==="auto") r.removeAttribute("data-theme"); else r.setAttribute("data-theme", S.theme);
  document.body.classList.toggle("saver", !!S.dataSaver);
}

/* ---------- composants ---------- */
function card(s){
  const orig = s.sources.filter(x=>x.kind==="original").length;
  return `<button class="card" data-open="${s.id}" aria-label="${esc(txt(s.title))}">
    <div class="meta"><span class="badge p-${s.imp}">${esc(pName(s.imp))}</span><span class="badge b-${s.status}">${esc(sName(s.status))}</span><span>${esc(catName(s.cat))}</span><span>${esc(cName(s.cc))}</span></div>
    <h3>${esc(txt(s.title))}</h3>
    <p>${esc(txt(s.concise))}</p>
    <div class="meta"><span>${s.sources.length} ${esc(T("source_n"))} (${orig} ${esc(T("original_report")).toLowerCase()})</span><span>${esc(T("updated"))} ${esc(fmtAge(ageMin(s)))}</span><span>${esc((LANGS[s.lang]||s.lang))}</span>${S.bookmarks.includes(s.id)?"<span>⭐</span>":""}</div>
  </button>`;
}
const section = (title, body) => `<section class="section"><h2>${esc(title)}</h2>${body}</section>`;

/* ---------- vues ---------- */
function viewHome(){
  const byImp = [...STORIES].sort((a,b)=>b.imp-a.imp || ageMin(a)-ageMin(b));
  const dev = STORIES.filter(s=>s.status==="developing").sort((a,b)=>ageMin(a)-ageMin(b));
  const tr = STORIES.filter(s=>s.trend).sort((a,b)=>b.trend.score-a.trend.score).slice(0,4);
  return `<h1>THE WORLD. ONE VIEW.</h1>`
   + section(T("top_stories"), `<div class="grid two">${byImp.slice(0,4).map(card).join("")}</div>`)
   + section(T("developing"), `<div class="grid two">${dev.map(card).join("")}</div>`)
   + section(T("trending"), `<div class="grid two">${tr.map(card).join("")}</div>`)
   + section(T("by_cat"), `<div class="chips">${CATS.map(c=>`<a class="chip" href="#/feed?cat=${c}">${esc(catName(c))}</a>`).join("")}</div>`);
}

let F = {q:"",cc:"",cat:"",lang:"",status:"",imp:"",sort:"new"};
function viewFeed(q){
  F = {q:"",cc:"",cat:q.get("cat")||"",lang:"",status:"",imp:"",sort:"new"};
  if(q.get("ss")){ const ss = S.savedSearches.find(x=>x.id===q.get("ss")); if(ss) F = Object.assign({}, F, ss.f); }
  const opt = (v,l,cur)=>`<option value="${esc(v)}" ${String(cur)===String(v)?"selected":""}>${esc(l)}</option>`;
  const sel = (id,label,opts,cur)=>`<div><label for="${id}">${esc(label)}</label><select id="${id}">${opts.map(o=>opt(o[0],o[1],cur)).join("")}</select></div>`;
  const all = ["",T("all")];
  return `<h1>${esc(T("nav_feed"))}</h1>
  <div class="filters">
    <div class="full"><label for="fq">${esc(T("search"))}</label><input id="fq" type="search" value="${esc(F.q)}" placeholder="${esc(T("search"))}"></div>
    ${sel("fcc",T("country"),[all,...Object.keys(COUNTRIES).map(c=>[c,cName(c)])],F.cc)}
    ${sel("fcat",T("category"),[all,...CATS.map(c=>[c,catName(c)])],F.cat)}
    ${sel("flang",T("language_f"),[all,...Object.keys(LANGS).map(l=>[l,LANGS[l]])],F.lang)}
    ${sel("fstatus",T("status"),[all,...["confirmed","official","corroborated","developing","allegation","opinion","unverified"].map(s=>[s,sName(s)])],F.status)}
    ${sel("fimp",T("importance"),[all,...[4,3,2,1].map(n=>[n,pName(n)])],F.imp)}
    ${sel("fsort",T("sort"),[["new",T("sort_new")],["rel",T("sort_rel")],["imp",T("sort_imp")],["trend",T("sort_trend")]],F.sort)}
  </div>
  <div class="row"><button class="btn" id="fsave">💾 ${esc(T("save_search"))}</button><button class="btn" id="freset">${esc(T("reset"))}</button><span class="muted small" id="fcount" aria-live="polite"></span></div>
  <div id="flist" class="grid two"></div>`;
}
function filterStories(){
  const q = F.q.trim().toLowerCase();
  let r = STORIES.filter(s=>{
    if(F.cc && s.cc!==F.cc) return false; if(F.cat && s.cat!==F.cat) return false;
    if(F.lang && s.lang!==F.lang) return false; if(F.status && s.status!==F.status) return false;
    if(F.imp && String(s.imp)!==String(F.imp)) return false;
    if(q){ const hay = [s.title.fr,s.title.en,s.concise.fr,s.concise.en,catName(s.cat),cName(s.cc),...s.sources.map(x=>x.name)].join(" ").toLowerCase(); return q.split(/\s+/).every(w=>hay.includes(w)); }
    return true;
  });
  const rel = s=>{ if(!q) return 0; let n=0; const t=(s.title.fr+" "+s.title.en).toLowerCase(); q.split(/\s+/).forEach(w=>{ if(t.includes(w)) n+=3; if((s.concise.fr+s.concise.en).toLowerCase().includes(w)) n+=1; }); return n; };
  const sorters = {new:(a,b)=>ageMin(a)-ageMin(b), rel:(a,b)=>rel(b)-rel(a)||ageMin(a)-ageMin(b), imp:(a,b)=>b.imp-a.imp||ageMin(a)-ageMin(b), trend:(a,b)=>((b.trend&&b.trend.score)||-1)-((a.trend&&a.trend.score)||-1)};
  return r.sort(sorters[F.sort]||sorters.new);
}
function updateFeedList(){
  const r = filterStories();
  $("#flist").innerHTML = r.length ? r.map(card).join("") : `<p class="muted">${esc(T("none"))}</p>`;
  $("#fcount").textContent = r.length+" "+T("results");
}

function viewMap(){
  const poly = {
    na:[[-168,66],[-140,70],[-95,72],[-80,70],[-60,55],[-55,47],[-70,42],[-80,30],[-97,26],[-83,10],[-78,8],[-105,20],[-118,32],[-125,48],[-140,60]],
    sa:[[-78,8],[-60,10],[-35,-5],[-40,-22],[-58,-38],[-68,-55],[-75,-48],[-72,-20],[-81,-5]],
    eu:[[-10,36],[-9,43],[0,50],[10,58],[30,70],[70,73],[110,77],[180,68],[170,60],[140,50],[122,30],[110,20],[105,8],[98,16],[80,8],[72,20],[58,24],[45,13],[35,30],[28,36],[10,38]],
    af:[[-17,21],[-6,36],[10,37],[32,31],[43,12],[51,12],[40,-15],[35,-25],[20,-35],[12,-18],[9,4],[-8,4],[-17,14]],
    au:[[113,-22],[130,-12],[142,-11],[153,-27],[146,-39],[130,-32],[115,-34]],
    mg:[[44,-25],[49,-12],[50,-15],[47,-25]]
  };
  const P = ([lo,la])=>`${(lo+180).toFixed(1)},${(90-la).toFixed(1)}`;
  const land = Object.values(poly).map(p=>`<polygon class="land" points="${p.map(P).join(" ")}"/>`).join("");
  let grat=""; for(let x=0;x<=360;x+=30) grat+=`<line class="grat" x1="${x}" y1="0" x2="${x}" y2="180"/>`; for(let y=0;y<=180;y+=30) grat+=`<line class="grat" x1="0" y1="${y}" x2="360" y2="${y}"/>`;
  const counts = {}; STORIES.forEach(s=>{ counts[s.cc]=(counts[s.cc]||0)+1; });
  const mk = Object.keys(counts).map(cc=>{ const c=COUNTRIES[cc]; return `<g class="mk" tabindex="0" role="button" data-cc="${cc}" aria-label="${esc(cName(cc))}: ${counts[cc]}"><circle cx="${c.lon+180}" cy="${90-c.lat}" r="6"/><text x="${c.lon+180}" y="${90-c.lat+2}" text-anchor="middle">${counts[cc]}</text></g>`; }).join("");
  return `<h1>${esc(T("map_title"))}</h1><p class="note">${esc(T("map_note"))}</p>
  <div class="mapwrap"><svg viewBox="0 0 360 180" role="img" aria-label="${esc(T("map_title"))}">${grat}${land}${mk}</svg></div>
  <div class="row"><label for="mcat" class="small muted">${esc(T("category"))}</label><select id="mcat" style="max-width:240px"><option value="">${esc(T("all"))}</option>${CATS.map(c=>`<option value="${c}">${esc(catName(c))}</option>`).join("")}</select></div>
  <div id="mlist" class="grid two"></div>`;
}
let mapCC = "";
function updateMap(){
  const cat = $("#mcat").value;
  const r = STORIES.filter(s=>(!mapCC||s.cc===mapCC)&&(!cat||s.cat===cat));
  $("#mlist").innerHTML = (mapCC?`<p class="full small muted" style="grid-column:1/-1">${esc(cName(mapCC))} · <a href="#/map" data-resetmap>${esc(T("reset"))}</a></p>`:"") + (r.length? r.map(card).join("") : `<p class="muted">${esc(T("none"))}</p>`);
}

function viewSaved(){
  const bm = S.bookmarks.map(story).filter(Boolean), fo = S.followed.map(story).filter(Boolean);
  return `<h1>${esc(T("nav_saved"))}</h1>`
   + section("⭐ "+T("nav_saved"), bm.length?`<div class="grid two">${bm.map(card).join("")}</div>`:`<p class="muted">${esc(T("saved_none"))}</p>`)
   + section(T("followed"), fo.length?`<div class="grid two">${fo.map(card).join("")}</div>`:`<p class="muted">—</p>`)
   + section(T("saved_searches"), S.savedSearches.length ? `<ul class="clean">${S.savedSearches.map(x=>`<li><a href="#/feed?ss=${x.id}"><strong>${esc(x.name)}</strong></a> <button class="btn" data-ss-rule="${x.id}">🔔 ${esc(T("to_rule"))}</button> <button class="btn danger" data-ss-del="${x.id}" aria-label="${esc(T("close"))}">✕</button></li>`).join("")}</ul>` : `<p class="muted">—</p>`);
}

let nTab = "all";
function statusLabel(n){ return T("n_status_"+n.status); }
function viewNotif(){
  const shown = S.notifs.filter(n=> nTab==="all" ? n.status==="displayed" : (n.status==="held"||n.status==="digest"));
  const un = S.notifs.filter(n=>!n.read && n.status==="displayed").length;
  const supp = S.notifs.filter(n=>n.status==="suppressed");
  return `<h1>${esc(T("n_title"))} <small class="muted">${un} ${esc(T("n_unread"))}</small></h1>
  <div class="row"><button class="btn primary" data-act="sim">🧪 ${esc(T("n_sim"))}</button><button class="btn" data-act="readall">${esc(T("n_mark_all"))}</button><button class="btn danger" data-act="clearn">${esc(T("n_clear"))}</button></div>
  <p class="note">${esc(T("n_sim_help"))}</p>
  <div class="tabs" role="group"><button data-ntab="all" aria-pressed="${nTab==="all"}">${esc(T("n_tab_all"))}</button><button data-ntab="held" aria-pressed="${nTab==="held"}">${esc(T("n_tab_held"))}</button></div>
  ${shown.length ? `<ul class="clean">${shown.map(n=>{ const s=story(n.sid); return `<li class="${n.read?"":"unread"}" style="padding-left:10px"><div class="meta"><span class="badge p-${n.imp}">${esc(pName(n.imp))}</span><span>${esc(statusLabel(n))}</span><span>${esc(new Date(n.at).toLocaleString(S.lang==="mg"?"fr":S.lang,{timeZone:S.tz}))}</span></div><strong>${esc(n.title[S.lang==="en"?"en":"fr"])}</strong><div class="row"><button class="btn" data-open="${n.sid}" data-nid="${n.id}">${esc(T("nav_feed"))} →</button><button class="btn danger" data-ndel="${n.id}">✕</button></div></li>`; }).join("")}</ul>` : `<p class="muted">${esc(T("n_none"))}</p>`}
  ${supp.length ? `<details><summary class="small muted">${esc(T("n_status_suppressed"))} (${supp.length})</summary><ul class="clean small">${supp.slice(0,15).map(n=>`<li>${esc(n.title[S.lang==="en"?"en":"fr"])} — <em>${esc(T("n_reason_"+n.reason))}</em></li>`).join("")}</ul></details>`:""}`;
}

function viewSettings(){
  const s = S.set;
  const lim = Object.keys(COUNTRIES);
  const ruleLabel = r => ({country:T("rule_country"),topic:T("rule_topic"),keyword:T("rule_keyword")}[r.type]) + " : " + (r.type==="country"?cName(r.value):r.type==="topic"?catName(r.value):r.value);
  const perm = ("Notification" in window) ? Notification.permission : T("push_unsupported");
  return `<h1>${esc(T("set_title"))}</h1>
  <div class="grid two">
   <section class="card"><h2>${esc(T("set_lang"))}</h2>
     <label for="slang" class="sr">${esc(T("set_lang"))}</label>
     <select id="slang"><option value="fr">Français</option><option value="en">English</option><option value="mg">Malagasy</option></select>
     <p class="note">${esc(T("mt_label"))}</p>
     <label for="stz" class="small muted">${esc(T("set_tz"))}</label><input id="stz" type="text" value="${esc(S.tz)}">
     <label for="stheme" class="small muted">${esc(T("set_theme"))}</label>
     <select id="stheme"><option value="auto">${esc(T("theme_auto"))}</option><option value="light">${esc(T("theme_light"))}</option><option value="dark">${esc(T("theme_dark"))}</option></select>
     <p><label><input type="checkbox" id="ssaver" ${S.dataSaver?"checked":""}> ${esc(T("set_data"))}</label><br><span class="small muted">${esc(T("set_data_help"))}</span></p>
   </section>
   <section class="card"><h2>${esc(T("set_notif"))}</h2>
     <p><label><input type="checkbox" id="npause" ${s.pause?"checked":""}> ${esc(T("set_pause"))}</label></p>
     <label for="nmode" class="small muted">${esc(T("set_mode"))}</label>
     <select id="nmode"><option value="immediate">${esc(T("set_immediate"))}</option><option value="digest">${esc(T("set_digest"))}</option></select>
     <label for="nmin" class="small muted">${esc(T("set_min"))}</label>
     <select id="nmin">${["low","medium","high","critical"].map(p=>`<option value="${p}">${esc(T("p_"+p))}</option>`).join("")}</select>
     <label for="ncap" class="small muted">${esc(T("set_cap"))}</label><input id="ncap" type="number" min="1" max="200" value="${esc(s.cap)}">
     <p><label><input type="checkbox" id="nquiet" ${s.quietOn?"checked":""}> ${esc(T("set_quiet"))}</label></p>
     <div class="row"><span class="small">${esc(T("set_from"))}</span><input id="nqf" type="time" value="${esc(s.qFrom)}" style="width:auto"><span class="small">${esc(T("set_to"))}</span><input id="nqt" type="time" value="${esc(s.qTo)}" style="width:auto"></div>
   </section>
   <section class="card"><h2>${esc(T("set_rules"))}</h2>
     ${S.rules.length?`<ul class="clean">${S.rules.map(r=>`<li>${esc(ruleLabel(r))} <button class="btn danger" data-rdel="${r.id}" aria-label="${esc(T("close"))}">✕</button></li>`).join("")}</ul>`:`<p class="muted small">${esc(T("rule_none"))}</p>`}
     <div class="row"><label class="sr" for="rtype">${esc(T("rule_type"))}</label>
     <select id="rtype" style="width:auto"><option value="country">${esc(T("rule_country"))}</option><option value="topic">${esc(T("rule_topic"))}</option><option value="keyword">${esc(T("rule_keyword"))}</option></select>
     <span id="rvalwrap"></span><button class="btn primary" id="radd">${esc(T("rule_add"))}</button></div>
   </section>
   <section class="card"><h2>${esc(T("set_push"))}</h2>
     <p class="note">${esc(T("push_help"))}</p>
     <p class="small">${esc(T("push_state"))} : <strong id="pstate">${esc(perm)}</strong></p>
     <button class="btn" id="pask">${esc(T("push_ask"))}</button>
   </section>
   <section class="card"><h2>Données / Data</h2>
     <div class="row"><button class="btn" id="sexport">${esc(T("set_export"))}</button><button class="btn danger" id="sdelete">${esc(T("set_delete"))}</button></div>
   </section>
  </div>`;
}
function ruleValueInput(){
  const t = $("#rtype").value, w = $("#rvalwrap");
  if(t==="country") w.innerHTML = `<label class="sr" for="rval">${esc(T("rule_value"))}</label><select id="rval" style="width:auto">${Object.keys(COUNTRIES).map(c=>`<option value="${c}">${esc(cName(c))}</option>`).join("")}</select>`;
  else if(t==="topic") w.innerHTML = `<label class="sr" for="rval">${esc(T("rule_value"))}</label><select id="rval" style="width:auto">${CATS.map(c=>`<option value="${c}">${esc(catName(c))}</option>`).join("")}</select>`;
  else w.innerHTML = `<label class="sr" for="rval">${esc(T("rule_value"))}</label><input id="rval" type="text" style="width:160px" maxlength="40">`;
}

async function viewStatus(){
  let cacheN = "—";
  try{ if("caches" in window){ const ks = await caches.keys(); let n=0; for(const k of ks){ n += (await (await caches.open(k)).keys()).length; } cacheN = n+" "+T("cached").toLowerCase(); } }catch(e){}
  const rows = [
    ["Données d'exemple (data.js)","Démo",T("st_demo"),"—","Jeu fictif intégré. Ne pas présenter comme de l'actualité réelle."],
    ["Flux RSS d'éditeurs / Google News","RSS",T("st_unconf"),T("st_never"),"À configurer côté serveur ; vérifier les conditions d'utilisation de chaque flux."],
    ["API d'agences / éditeurs sous licence","API",T("st_unconf"),T("st_never"),"Clé et licence requises."],
    ["YouTube Data API","API",T("st_unconf"),T("st_never"),"Clé API Google requise ; quota quotidien."],
    ["Reddit API","API",T("st_unconf"),T("st_never"),"Conditions et limites de débit en vigueur."],
    ["Fournisseur de données sportives","API",T("st_unconf"),T("st_never"),"Compte fournisseur requis."],
    ["Fournisseur IA (résumés / traduction)","IA",T("st_unconf"),T("st_never"),"Appel côté serveur uniquement, clé secrète jamais dans le navigateur."],
    ["Serveur Web Push / FCM","Push",T("st_unconf"),T("st_never"),"Clés VAPID / compte Firebase requis. Aucune livraison push n'est possible sans serveur."]
  ];
  return `<h1>${esc(T("st_title"))}</h1><p class="note">${esc(T("st_help"))}</p>
  <div class="tscroll"><table><thead><tr><th>${esc(T("st_name"))}</th><th>${esc(T("st_type"))}</th><th>${esc(T("st_state"))}</th><th>${esc(T("st_last"))}</th><th>${esc(T("st_notes"))}</th></tr></thead>
  <tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  <p class="small muted">${esc(T("st_reports"))} : ${S.reports.length} · ${esc(T("st_cache"))} : ${esc(cacheN)}</p>
  ${S.reports.length?`<ul class="clean small">${S.reports.slice(-5).map(r=>`<li>${esc(r.type)} — ${esc(r.sid)} — ${esc(new Date(r.at).toLocaleString())}</li>`).join("")}</ul>`:""}`;
}

function viewAbout(){
  const b = (h,t)=>`<section class="section"><h2>${esc(T(h))}</h2><p>${esc(T(t))}</p></section>`;
  return `<h1>${esc(T("about_title"))}</h1>
  <p><strong>ZAF'S ACTU</strong> — THE WORLD. ONE VIEW.<br>Founder / Creator : ZAFISOA Dilhan Jean Reyna<br>© 2026 ZAF'S ACTU. All rights reserved.</p>
  ${b("about_mission","about_mission_t")}${b("about_limits","about_limits_t")}${b("about_ai","about_ai_t")}${b("about_corr","about_corr_t")}${b("about_contact","about_contact_t")}${b("about_privacy","about_privacy_t")}`;
}

/* ---------- fiche d'une histoire ---------- */
let curSum = "standard";
function openStory(id, nid){
  const s = story(id); if(!s) return;
  if(nid){ const n=S.notifs.find(x=>x.id===nid); if(n){ n.read=true; save(); renderChrome(route().path); } }
  const bm = S.bookmarks.includes(id), fo = S.followed.includes(id);
  const sumList = (title, arr, cls) => arr.length ? `<h3>${esc(T(title))}</h3><ul class="clean ${cls||""}">${arr.map(x=>`<li>${esc(txt(x))}</li>`).join("")}</ul>` : "";
  const dlg = $("#dlg");
  const body = () => {
    let sum = txt(s.standard);
    if(curSum==="concise") sum = txt(s.concise);
    if(curSum==="detailed") sum = txt(s.standard) + " " + s.facts.map(f=>txt(f)).join(" ");
    const tr = s.trend ? `<div class="gauge" role="img" aria-label="${s.trend.score}/100"><i style="width:${s.trend.score}%"></i></div><p class="small"><strong>${s.trend.score}/100</strong> · ${esc(T("trend_conf"))} : ${esc(s.trend.conf)} · ${esc(T("trend_window"))} : ${esc(s.trend.win)}</p>` : `<p class="small muted">${esc(T("trend_none"))}</p>`;
    return `<div class="dlg-in">
      <div class="dlg-head"><div><div class="meta"><span class="badge p-${s.imp}">${esc(pName(s.imp))}</span><span class="badge b-${s.status}">${esc(sName(s.status))}</span><span>${esc(catName(s.cat))}</span><span>${esc(cName(s.cc))}</span><span>${esc(LANGS[s.lang]||s.lang)}</span></div><h2 id="dlgTitle" style="margin-top:8px">${esc(txt(s.title))}</h2></div><button class="btn" data-close aria-label="${esc(T("close"))}">✕</button></div>
      <div class="tabs" role="group">${["concise","standard","detailed"].map(k=>`<button data-sum="${k}" aria-pressed="${curSum===k}">${esc(T("sum_"+k))}</button>`).join("")}</div>
      <p>${esc(sum)}</p>
      <p class="note">${esc(T("ai_label"))}${S.lang!=="fr"&&S.lang!==s.lang?" · "+esc(T("mt_label")):""}${S.lang==="mg"?"<br>"+esc(T("mg_missing")):""}</p>
      ${sumList("facts",s.facts)}${sumList("statements",s.statements)}${sumList("allegations",s.allegations)}${sumList("unverified_h",s.unverified)}
      <h3>${esc(T("trend"))}</h3>${tr}<p class="note">${esc(T("trend_note"))}</p>
      <h3>${esc(T("sources"))}</h3>
      <ul class="clean">${s.sources.map(x=>`<li><strong>${esc(x.name)}</strong> — ${esc(x.kind==="original"?T("original_report"):T("syndicated"))} · ${esc(fmtAge(x.age+Math.round((Date.now()-s.loadedAt)/60000)))}<br><span class="small muted">${esc(T("no_link"))}</span></li>`).join("")}</ul>
      ${s.history.length?`<h3>${esc(T("history"))}</h3><ul class="clean small">${s.history.map(h=>`<li>${esc(fmtAge(h.age+Math.round((Date.now()-s.loadedAt)/60000)))} — ${esc(txt(h))}</li>`).join("")}</ul>`:""}
      <div class="row"><button class="btn" data-bm="${id}">${bm?"★ "+esc(T("unbookmark")):"☆ "+esc(T("bookmark"))}</button><button class="btn" data-fo="${id}">${fo?esc(T("unfollow")):esc(T("follow"))}</button><button class="btn" data-rep="${id}">⚑ ${esc(T("report"))}</button></div>
    </div>`;
  };
  dlg.innerHTML = body();
  dlg._render = body;
  if(!dlg.open) dlg.showModal();
}
function openReport(id){
  const dlg = $("#dlg");
  const types = [["misinfo","r_misinfo"],["dup","r_dup"],["link","r_link"],["tr","r_tr"],["inap","r_inap"]];
  dlg.innerHTML = `<form class="dlg-in" id="repForm"><div class="dlg-head"><h2 id="dlgTitle">${esc(T("report_title"))}</h2><button type="button" class="btn" data-close aria-label="${esc(T("close"))}">✕</button></div>
   <p class="small muted">${esc(txt(story(id).title))}</p>
   ${types.map((t,i)=>`<p><label><input type="radio" name="rt" value="${t[0]}" ${i===0?"checked":""}> ${esc(T(t[1]))}</label></p>`).join("")}
   <label for="rd" class="small muted">${esc(T("r_details"))}</label><textarea id="rd" rows="3" maxlength="500"></textarea>
   <div class="row"><button class="btn primary" type="submit">${esc(T("send"))}</button></div></form>`;
  dlg._render = null;
  $("#repForm").addEventListener("submit", e=>{
    e.preventDefault();
    S.reports.push({id:uid(), sid:id, type:$("#repForm").rt.value, details:$("#rd").value.slice(0,500), at:Date.now()});
    save(); dlg.close(); toast(T("report_ok"));
  });
}

/* ---------- moteur de notifications ---------- */
function nowInTz(){
  try{ const p = new Intl.DateTimeFormat("en-GB",{timeZone:S.tz,hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(new Date()); const h=+p.find(x=>x.type==="hour").value%24, m=+p.find(x=>x.type==="minute").value; return h*60+m; }
  catch(e){ const d=new Date(); return d.getHours()*60+d.getMinutes(); }
}
function todayInTz(){ try{ return new Intl.DateTimeFormat("en-CA",{timeZone:S.tz}).format(new Date()); }catch(e){ return new Date().toISOString().slice(0,10); } }
function inQuiet(){
  if(!S.set.quietOn) return false;
  const tm = v=>{ const [h,m]=String(v).split(":").map(Number); return (h||0)*60+(m||0); };
  const a=tm(S.set.qFrom), b=tm(S.set.qTo), n=nowInTz();
  return a<=b ? (n>=a && n<b) : (n>=a || n<b);
}
function matches(s){
  if(s.imp===4) return true;
  if(S.followed.includes(s.id)) return true;
  return S.rules.some(r=>{
    if(r.type==="country") return s.cc===r.value;
    if(r.type==="topic") return s.cat===r.value;
    if(r.type==="keyword"){ const k=r.value.toLowerCase(); return (s.title.fr+" "+s.title.en+" "+s.concise.fr+" "+s.concise.en).toLowerCase().includes(k); }
    return false;
  });
}
/* Retourne la notification créée, ou null si l'histoire ne concerne aucune règle ou est un doublon. */
function processStory(s){
  const key = s.id+":"+s.version;
  if(S.notified[key]) return null;                    /* anti-doublon (identifiant stable + version) */
  if(!matches(s)) return null;
  S.notified[key] = true;
  const base = {id:uid(), sid:s.id, imp:s.imp, title:{fr:s.title.fr,en:s.title.en}, at:Date.now(), read:false};
  const today = todayInTz();
  if(S.daily.date!==today) S.daily = {date:today,n:0};
  let status = "displayed", reason = "";
  if(S.set.pause && s.imp<4) { status="suppressed"; reason="paused"; }
  else if(s.imp < PRIO_NUM[S.set.min] && s.imp<4) { status="suppressed"; reason="prio"; }
  else if(S.daily.n >= S.set.cap && s.imp<4) { status="suppressed"; reason="cap"; }
  else if(S.set.mode==="digest" && s.imp<4) status = "digest";
  else if(inQuiet() && s.imp<4) status = "held";
  if(status==="displayed") S.daily.n++;
  const n = Object.assign(base,{status,reason});
  S.notifs.unshift(n); S.notifs = S.notifs.slice(0,200);
  save();
  if(status==="displayed" && S.set.push && "Notification" in window && Notification.permission==="granted"){
    try{ new Notification("ZAF'S ACTU", {body:n.title[S.lang==="en"?"en":"fr"]+" ("+T("demo").split("—")[0].trim()+")", tag:s.id}); }catch(e){}
  }
  return n;
}
function simulate(){
  const s = STORIES[Math.floor(Math.random()*STORIES.length)];
  s.version++; s.age = 0; s.loadedAt = Date.now();
  s.history.unshift({age:0, fr:"Mise à jour de démonstration (simulée).", en:"Demo update (simulated)."});
  const n = processStory(s);
  /* Test d'anti-doublon : rejouer la même version ne produit rien. */
  toast(n ? T("n_sim_result")+" → "+statusLabel(n)+(n.reason?" ("+T("n_reason_"+n.reason)+")":"") : T("n_dup_toast"));
  render();
}

/* ---------- rendu principal ---------- */
async function render(){
  const {path,q} = route();
  renderChrome(path);
  const m = $("#main");
  let html = "";
  switch(path){
    case "/": html = viewHome(); break;
    case "/feed": html = viewFeed(q); break;
    case "/map": html = viewMap(); break;
    case "/saved": html = viewSaved(); break;
    case "/notifications": html = viewNotif(); break;
    case "/settings": html = viewSettings(); break;
    case "/status": html = await viewStatus(); break;
    case "/about": html = viewAbout(); break;
    default: html = `<h1>404</h1><p><a href="#/">${esc(T("nav_home"))}</a></p>`;
  }
  m.innerHTML = html;
  document.title = "ZAF'S ACTU — THE WORLD. ONE VIEW.";
  if(path==="/feed") updateFeedList();
  if(path==="/map") updateMap();
  if(path==="/settings"){
    $("#slang").value=S.lang; $("#stheme").value=S.theme; $("#nmode").value=S.set.mode; $("#nmin").value=S.set.min; ruleValueInput();
  }
}

/* ---------- événements ---------- */
document.addEventListener("click", e=>{
  const t = e.target.closest("[data-open],[data-close],[data-sum],[data-bm],[data-fo],[data-rep],[data-act],[data-ntab],[data-ndel],[data-rdel],[data-ss-rule],[data-ss-del],.mk,#fsave,#freset,#radd,#pask,#sexport,#sdelete,[data-resetmap]");
  if(!t) { if(e.target===$("#dlg")) $("#dlg").close(); return; }
  const d = t.dataset;
  if(d.open){ curSum="standard"; openStory(d.open, d.nid); return; }
  if(t.hasAttribute("data-close")){ $("#dlg").close(); return; }
  if(d.sum){ curSum=d.sum; const dl=$("#dlg"); dl.innerHTML=dl._render(); return; }
  if(d.bm){ const i=S.bookmarks.indexOf(d.bm); i<0?S.bookmarks.push(d.bm):S.bookmarks.splice(i,1); save(); const dl=$("#dlg"); dl.innerHTML=dl._render(); return; }
  if(d.fo){ const i=S.followed.indexOf(d.fo); i<0?S.followed.push(d.fo):S.followed.splice(i,1); save(); const dl=$("#dlg"); dl.innerHTML=dl._render(); return; }
  if(d.rep){ openReport(d.rep); return; }
  if(d.act==="sim"){ simulate(); return; }
  if(d.act==="readall"){ S.notifs.forEach(n=>n.read=true); save(); render(); return; }
  if(d.act==="clearn"){ S.notifs=[]; S.notified={}; save(); render(); return; }
  if(d.ntab){ nTab=d.ntab; render(); return; }
  if(d.ndel){ S.notifs=S.notifs.filter(n=>n.id!==d.ndel); save(); render(); return; }
  if(d.rdel){ S.rules=S.rules.filter(r=>r.id!==d.rdel); save(); render(); return; }
  if(d.ssDel){ S.savedSearches=S.savedSearches.filter(x=>x.id!==d.ssDel); save(); render(); return; }
  if(d.ssRule){ const ss=S.savedSearches.find(x=>x.id===d.ssRule); if(ss){ const f=ss.f; if(f.cc) S.rules.push({id:uid(),type:"country",value:f.cc}); if(f.cat) S.rules.push({id:uid(),type:"topic",value:f.cat}); if(f.q&&f.q.trim()) S.rules.push({id:uid(),type:"keyword",value:f.q.trim()}); save(); toast(T("rule_add")+" ✓"); } return; }
  if(t.classList.contains("mk")||t.closest(".mk")){ const g=t.closest(".mk"); mapCC=g.dataset.cc; updateMap(); return; }
  if(t.hasAttribute("data-resetmap")){ e.preventDefault(); mapCC=""; updateMap(); return; }
  if(t.id==="fsave"){ const name=(F.q||[F.cat&&catName(F.cat),F.cc&&cName(F.cc)].filter(Boolean).join(" · ")||T("nav_feed")); S.savedSearches.push({id:uid(),name,f:Object.assign({},F)}); save(); toast(T("search_saved")); return; }
  if(t.id==="freset"){ location.hash="#/feed"; render(); return; }
  if(t.id==="radd"){ const type=$("#rtype").value, v=($("#rval").value||"").trim(); if(!v) return; S.rules.push({id:uid(),type,value:v}); save(); render(); return; }
  if(t.id==="pask"){
    if(!("Notification" in window)){ $("#pstate").textContent=T("push_unsupported"); return; }
    Notification.requestPermission().then(p=>{
      $("#pstate").textContent=p;
      if(p==="granted"){ S.set.push=true; save(); try{ new Notification("ZAF'S ACTU", {body:"Test local — "+T("push_help").split(".")[0]}); }catch(err){} }
      else { S.set.push=false; save(); }
    });
    return;
  }
  if(t.id==="sexport"){ const blob=new Blob([JSON.stringify(S,null,2)],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="zafs-actu-data.json"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); return; }
  if(t.id==="sdelete"){ if(confirm(T("delete_confirm"))){ localStorage.removeItem(KEY); load(); render(); } return; }
});
document.addEventListener("keydown", e=>{ if((e.key==="Enter"||e.key===" ") && e.target.classList && e.target.classList.contains("mk")){ e.preventDefault(); mapCC=e.target.dataset.cc; updateMap(); } });
document.addEventListener("input", e=>{
  const id=e.target.id;
  if(id==="fq"){ F.q=e.target.value; updateFeedList(); }
});
document.addEventListener("change", e=>{
  const id=e.target.id, v=e.target.type==="checkbox"?e.target.checked:e.target.value;
  const fmap={fcc:"cc",fcat:"cat",flang:"lang",fstatus:"status",fimp:"imp",fsort:"sort"};
  if(fmap[id]){ F[fmap[id]]=v; updateFeedList(); return; }
  if(id==="mcat"){ updateMap(); return; }
  if(id==="lang"||id==="slang"){ S.lang=v; save(); render(); return; }
  if(id==="stheme"){ S.theme=v; save(); applyTheme(); return; }
  if(id==="ssaver"){ S.dataSaver=v; save(); applyTheme(); return; }
  if(id==="stz"){ try{ new Intl.DateTimeFormat("en",{timeZone:v}); S.tz=v; save(); }catch(err){ toast("Fuseau invalide / invalid time zone"); e.target.value=S.tz; } return; }
  if(id==="npause"){ S.set.pause=v; save(); return; }
  if(id==="nmode"){ S.set.mode=v; save(); return; }
  if(id==="nmin"){ S.set.min=v; save(); return; }
  if(id==="ncap"){ S.set.cap=Math.max(1,Math.min(200,parseInt(v,10)||10)); save(); return; }
  if(id==="nquiet"){ S.set.quietOn=v; save(); return; }
  if(id==="nqf"){ S.set.qFrom=v; save(); return; }
  if(id==="nqt"){ S.set.qTo=v; save(); return; }
  if(id==="rtype"){ ruleValueInput(); return; }
});
window.addEventListener("hashchange", render);
window.addEventListener("online", ()=>toast("En ligne / Online"));
window.addEventListener("offline", ()=>toast(T("offline")+" — "+T("cached")));

/* ---------- démarrage ---------- */
render();
if("serviceWorker" in navigator && /^https?:$/.test(location.protocol)){
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}
window.__zaf = {S:()=>S, STORIES, processStory, simulate}; /* aide aux tests */
})();
