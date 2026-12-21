const SUPABASE_URL = "https://tpvmxnlkzndysvewebxk.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRwdm14bmxrem5keXN2ZXdlYnhrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NzcxNzEsImV4cCI6MjExMzI1MzE3MX0.I-y111Ss3RL2Bc1kUvR8rHaLKVAFvoOdscPv06uiJXc";
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const TANKS = [{id:"FV1",name:"FV 1",cap:"14 HL"},{id:"FV2",name:"FV 2",cap:"14 HL"},{id:"FV3",name:"FV 3",cap:"14 HL"},{id:"FV4",name:"FV 4",cap:"7 HL"},{id:"FV5",name:"FV 5",cap:"14 HL"},{id:"FV6",name:"FV 6",cap:"14 HL"},{id:"BT1",name:"BT",cap:"12,5 HL"}];
const DEFAULT_BEERS = [{line:"TSUNAMI",name:"MELLON",color:"#0284c7"},{line:"TSUNAMI",name:"SAXON",color:"#0369a1"},{line:"TSUNAMI",name:"MAGDA",color:"#0d9488"},{line:"TSUNAMI",name:"HOPPY FISH",color:"#059669"},{line:"TSUNAMI",name:"FUORIPISTA",color:"#2563eb"},{line:"TSUNAMI",name:"ZIPA",color:"#4f46e5"},{line:"TSUNAMI",name:"BELZIBU",color:"#7c3aed"},{line:"TSUNAMI",name:"AUREA",color:"#d97706"},{line:"TSUNAMI",name:"TOCCASANA",color:"#16a34a"},{line:"FLAME",name:"BINKY",color:"#dc2626"},{line:"FLAME",name:"BOKK",color:"#b91c1c"},{line:"FLAME",name:"DOLCEFARNIENTE",color:"#ea580c"},{line:"FLAME",name:"SPACCACUORI",color:"#e11d48"},{line:"FLAME",name:"STO RAZZO",color:"#c026d3"},{line:"FLAME",name:"GUAPITA",color:"#db2777"},{line:"FLAME",name:"MALEDUCATA",color:"#9333ea"}];
const FORMATS = ["Bottiglie 33 cl (Cartone)","Bottiglie 75 cl (Cartone)","Lattine 33 cl (Vassoio)","Fusto PET 20 L","Fusto PET 24 L","Fusto Acciaio 15 L","Fusto Acciaio 20 L","Fusto Acciaio 25 L","Fusto Acciaio 30 L"];
const PACK_SPECS = [
  {key:"b33",check:"pkB33Check",qty:"pkB33Qty",lit:"pkB33Lit",lpu:0.33,blk:12,lbl:"Bottiglie 33 cl (Cartone 12pz)"},
  {key:"b75",check:"pkB75Check",qty:"pkB75Qty",lit:"pkB75Lit",lpu:0.75,blk:6,lbl:"Bottiglie 75 cl (Cartone 6pz)"},
  {key:"can",check:"pkCanCheck",qty:"pkCanQty",lit:"pkCanLit",lpu:0.33,blk:12,lbl:"Lattine 33 cl (Confezione 12pz)"},
  {key:"k15",check:"pkK15Check",qty:"pkK15Qty",lit:"pkK15Lit",lpu:15,blk:1,lbl:"Fusto 15 L"},
  {key:"k20",check:"pkK20Check",qty:"pkK20Qty",lit:"pkK20Lit",lpu:20,blk:1,lbl:"Fusto 20 L"},
  {key:"k24",check:"pkK24Check",qty:"pkK24Qty",lit:"pkK24Lit",lpu:24,blk:1,lbl:"Fusto 24 L"},
  {key:"k25",check:"pkK25Check",qty:"pkK25Qty",lit:"pkK25Lit",lpu:25,blk:1,lbl:"Fusto 25 L"},
  {key:"k30",check:"pkK30Check",qty:"pkK30Qty",lit:"pkK30Lit",lpu:30,blk:1,lbl:"Fusto 30 L"}
];

let appState = { beers:[...DEFAULT_BEERS], recipes:{}, supplierOrders: new Array(), batches:[], finished:[], emptyStock:{"Fusti Acciaio 30L":20,"Fusti Acciaio 25L":15,"Fusti Acciaio 20L":25,"Fusti Acciaio 15L":10,"Fusti PET 24L":40,"Fusti PET 20L":40}, clientKegs:[], rawMaterials:[{id:"r1",cat:"Malto",name:"Malto Pilsner (kg)",qty:500}], orders:[] };
let selectedSupOrderIds = new Array();
let viewStartDate = new Date(); viewStartDate.setDate(viewStartDate.getDate() - 4);

function el(tag, cls, txt) { const n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; }
function calcDaysSince(d) { if (!d) return 0; const s = new Date(d + "T00:00:00"), n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate()); return Math.max(0, Math.floor((t - s) / 86400000)); }
function setBadge(t, s) { const b = document.getElementById("syncStatus"); if (b) { b.textContent = t; b.className = "badge" + (s ? " " + s : ""); } }
function openModal(id) { const m = document.getElementById(id); if (m) m.classList.remove("hidden"); }
function closeModal(id) { const m = document.getElementById(id); if (m) m.classList.add("hidden"); }

function switchTab(t) {
  document.querySelectorAll(".tab-section").forEach(s => s.classList.add("hidden"));
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  const sec = document.getElementById("sec-" + t); if (sec) sec.classList.remove("hidden");
  const btn = document.querySelector('[data-tab="' + t + '"]'); if (btn) btn.classList.add("active");
  if (t === "ricette") renderRecipes();
  if (t === "ordini-fornitori") renderSupplierOrders();
}

async function loadFromCloud() {
  try {
    const { data, error } = await sb.from("dati_birrificio").select("contenuto").eq("id", "tsunami_main").maybeSingle();
    if (error) throw error;
    if (data && data.contenuto) {
      appState = { ...appState, ...data.contenuto };
      if (!appState.beers || !appState.beers.length) appState.beers = [...DEFAULT_BEERS];
      if (!appState.recipes) appState.recipes = {};
      if (!appState.supplierOrders) appState.supplierOrders = new Array();
      setBadge("● Cloud Sincronizzato", "ok");
    } else {
      appState.batches = [{id:"b1",beer:"TSUNAMI - MELLON",tank:"FV1",lot:"L01",start:new Date().toISOString().split("T")[0],vol:1400,status:"Fermentazione",notes:""}];
      await saveToCloud();
    }
  } catch (e) { setBadge("Errore DB", "err"); }
  refreshBeerSelects(); renderAll();
}

async function saveToCloud() {
  setBadge("Salvataggio...", "");
  try { const { error } = await sb.from("dati_birrificio").upsert({ id: "tsunami_main", contenuto: appState }); if (error) throw error; setBadge("● Cloud Sincronizzato", "ok"); }
  catch (e) { setBadge("Errore Salvataggio", "err"); }
}

function refreshBeerSelects() {
  ["batchBeer", "finBeer", "ordBeer", "recBeerSelect"].forEach(id => {
    const sel = document.getElementById(id); if (!sel) return; const prev = sel.value; sel.innerHTML = "";
    appState.beers.forEach(b => { const o = el("option", "", "[" + b.line + "] " + b.name); o.value = b.line + " - " + b.name; sel.appendChild(o); });
    if (prev) sel.value = prev;
  });
}

function renderAll() { renderDashboard(); renderGantt(); renderFinished(); renderEmpties(); renderRaw(); renderRecipes(); renderSupplierOrders(); renderOrders(); }

function renderDashboard() {
  const kpiBox = document.getElementById("kpiGrid"); if (!kpiBox) return; kpiBox.innerHTML = "";
  const kpis = [
    { t: "Birra in Cantina", v: appState.batches.reduce((s, b) => s + Number(b.vol || 0), 0) + " L", s: appState.batches.length + " cotte attive" },
    { t: "Ordini in Corso", v: appState.orders.filter(o => !o.done).length, s: "Da consegnare" },
    { t: "Fusti Acciaio Fuori", v: appState.clientKegs.reduce((s, k) => s + Number(k.qty || 0), 0) + " pz", s: "Presso clienti" },
    { t: "Materie Prime", v: appState.rawMaterials.length + " voci", s: "Articoli a magazzino" }
  ];
  kpis.forEach(k => { const c = el("div", "kpi-card"); c.append(el("div", "kpi-title", k.t), el("div", "kpi-val", k.v), el("div", "kpi-sub", k.s)); kpiBox.appendChild(c); });

  const tanksBox = document.getElementById("dashTanks"); if (!tanksBox) return; tanksBox.innerHTML = "";
  TANKS.forEach(t => {
    const b = appState.batches.find(x => x.tank === t.id), r = el("div", "row-item"), l = el("div", "");
    l.append(el("strong", "", t.name + " "), el("span", "muted", "(" + t.cap + ")"));
    const rt = el("span", b ? "" : "muted", b ? b.beer + " (" + b.status + " • " + calcDaysSince(b.start) + " gg)" : "Libero");
    if (b) rt.style.fontWeight = "700"; r.append(l, rt); tanksBox.appendChild(r);
  });

  const ordBox = document.getElementById("dashOrders"); if (!ordBox) return; ordBox.innerHTML = "";
  const open = appState.orders.filter(o => !o.done).slice(0, 5);
  if (!open.length) ordBox.appendChild(el("p", "muted", "Nessun ordine in sospeso."));
  else open.forEach(o => { const r = el("div", "row-item"); r.append(el("strong", "", o.client), el("span", "", o.qty + "x " + o.beer + " (" + o.format + ")")); ordBox.appendChild(r); });
}

function renderGantt() {
  const box = document.getElementById("ganttContainer"); if (!box) return; box.innerHTML = "";
  const dates = Array.from({ length: 28 }, (_, i) => { const d = new Date(viewStartDate); d.setDate(d.getDate() + i); return d; });
  const today = new Date().toISOString().split("T")[0];
  const head = el("div", "gantt g-head"); head.appendChild(el("div", "g-tank", "Serbatoio"));
  dates.forEach(d => { const iso = d.toISOString().split("T")[0]; head.appendChild(el("div", "g-cell" + (iso === today ? " g-today" : ""), d.getDate() + "/" + (d.getMonth() + 1))); });
  box.appendChild(head);

  TANKS.forEach(t => {
    const row = el("div", "gantt g-row"), tc = el("div", "g-tank", t.name); tc.appendChild(el("small", "", t.cap)); row.appendChild(tc);
    dates.forEach(d => { const iso = d.toISOString().split("T")[0], sl = el("div", "g-slot"); sl.onclick = () => openBatchModal(null, t.id, iso); row.appendChild(sl); });
    appState.batches.filter(b => b.tank === t.id).forEach(b => {
      const diff = Math.round((new Date(b.start + "T00:00:00") - new Date(dates[0].toISOString().split("T")[0] + "T00:00:00")) / 86400000);
      const s = Math.max(0, diff), e = Math.min(28, diff + Math.max(14, calcDaysSince(b.start) + 1));
      if (e > 0 && s < 28) {
        const col = (appState.beers.find(x => (x.line + " - " + x.name) === b.beer) || { color: "#0284c7" }).color;
        const bar = el("div", "g-bar", b.beer + " (" + b.vol + " L) • " + calcDaysSince(b.start) + " gg");
        bar.style.left = "calc(125px + (100% - 125px) * " + (s / 28) + ")"; bar.style.width = "calc((100% - 125px) * " + ((e - s) / 28) + ")"; bar.style.background = col;
        bar.onclick = ev => { ev.stopPropagation(); openBatchModal(b.id); }; row.appendChild(bar);
      }
    });
    box.appendChild(row);
  });

  const cards = document.getElementById("batchCards"); if (!cards) return; cards.innerHTML = "";
  appState.batches.forEach(b => {
    const c = el("div", "batch-card"); c.style.cursor = "pointer"; c.onclick = () => openBatchModal(b.id);
    const top = el("div", "card-head"); top.style.marginBottom = "4px"; top.append(el("strong", "", b.beer), el("span", "badge ok", b.tank));
    c.append(top, el("div", "muted", "Lotto " + (b.lot || "-") + " • Dal " + b.start + " (" + calcDaysSince(b.start) + " gg) • " + b.vol + " L • " + b.status));
    cards.appendChild(c);
  });
}

function updateBatchDayCounters() {
const s = document.getElementById("batchStart").value;
document.getElementById("batchDays").value = s ? calcDaysSince(s) + " gg" : "0 gg";
const bt = document.getElementById("trBtChecked").checked;
document.getElementById("btExtraFields").classList.toggle("hidden", !bt);
const btd = document.getElementById("trBtDate").value;
document.getElementById("btDays").value = btd ? calcDaysSince(btd) + " gg" : "0 gg";
}
function updatePackagingLiters() {
let tot = 0;
PACK_SPECS.forEach(p => {
const l = document.getElementById(p.check).checked ? Number((Number(document.getElementById(p.qty).value || 0) * p.lpu).toFixed(2)) : 0;
document.getElementById(p.lit).textContent = l + " L"; tot += l;
});
document.getElementById("packTotalLiters").textContent = "Totale: " + Number(tot.toFixed(2)) + " L";
}
function openBatchModal(id = null, tank = "FV1", dt = null) {
openModal("batchModal");
const del = document.getElementById("btnDeleteBatch");
if (id) {
const b = appState.batches.find(x => x.id === id);
document.getElementById("batchModalTitle").textContent = "Scheda Cotta — " + b.tank;
document.getElementById("batchId").value = b.id; document.getElementById("batchBeer").value = b.beer; document.getElementById("batchTank").value = b.tank;
document.getElementById("batchLot").value = b.lot || ""; document.getElementById("batchStart").value = b.start; document.getElementById("batchVol").value = b.vol;
document.getElementById("batchStatus").value = b.status; document.getElementById("batchNotes").value = b.notes || "";
document.getElementById("dhChecked").checked = !!b.dhChecked; document.getElementById("dhDate").value = b.dhDate || "";
document.getElementById("dhStatus").value = b.dhStatus || "Presenti"; document.getElementById("dhNotes").value = b.dhNotes || "";
document.getElementById("trBtChecked").checked = !!b.trBtChecked; document.getElementById("trBtDate").value = b.trBtDate || "";
document.getElementById("trDirectChecked").checked = !!b.trDirectChecked; document.getElementById("btTemp").value = b.btTemp || "";
document.getElementById("btCo2").value = b.btCo2 || ""; document.getElementById("btNotes").value = b.btNotes || "";
const pk = b.packaging || {};
PACK_SPECS.forEach(p => { document.getElementById(p.check).checked = !!(pk[p.key] && pk[p.key].checked); document.getElementById(p.qty).value = (pk[p.key] && pk[p.key].qty) || ""; });
del.classList.remove("hidden");
} else {
document.getElementById("batchModalTitle").textContent = "Nuova Cotta";
document.getElementById("batchId").value = ""; document.getElementById("batchTank").value = tank;
document.getElementById("batchStart").value = dt || new Date().toISOString().split("T")[0];
document.getElementById("batchVol").value = tank === "FV4" ? 700 : 1400; document.getElementById("batchLot").value = ""; document.getElementById("batchNotes").value = "";
document.getElementById("dhChecked").checked = false; document.getElementById("dhDate").value = ""; document.getElementById("dhStatus").value = "Presenti"; document.getElementById("dhNotes").value = "";
document.getElementById("trBtChecked").checked = false; document.getElementById("trBtDate").value = ""; document.getElementById("trDirectChecked").checked = false;
document.getElementById("btTemp").value = ""; document.getElementById("btCo2").value = ""; document.getElementById("btNotes").value = "";
PACK_SPECS.forEach(p => { document.getElementById(p.check).checked = false; document.getElementById(p.qty).value = ""; });
del.classList.add("hidden");
}
updateBatchDayCounters(); updatePackagingLiters();
}
function collectBatchForm() {
const packaging = {};
PACK_SPECS.forEach(p => { packaging[p.key] = { checked: document.getElementById(p.check).checked, qty: Number(document.getElementById(p.qty).value || 0) }; });
return {
id: document.getElementById("batchId").value || "b" + Date.now(), beer: document.getElementById("batchBeer").value, tank: document.getElementById("batchTank").value,
lot: document.getElementById("batchLot").value.trim(), start: document.getElementById("batchStart").value, vol: Number(document.getElementById("batchVol").value || 0),
status: document.getElementById("batchStatus").value, notes: document.getElementById("batchNotes").value, dhChecked: document.getElementById("dhChecked").checked,
dhDate: document.getElementById("dhDate").value, dhStatus: document.getElementById("dhStatus").value, dhNotes: document.getElementById("dhNotes").value,
trBtChecked: document.getElementById("trBtChecked").checked, trBtDate: document.getElementById("trBtDate").value, trDirectChecked: document.getElementById("trDirectChecked").checked,
btTemp: document.getElementById("btTemp").value, btCo2: document.getElementById("btCo2").value, btNotes: document.getElementById("btNotes").value, packaging
};
}
async function saveBatch() {
const item = collectBatchForm(), idx = appState.batches.findIndex(x => x.id === item.id);
if (idx >= 0) appState.batches[idx] = item; else appState.batches.push(item);
closeModal("batchModal"); renderAll(); await saveToCloud();
}
async function confirmPackaging() {
const item = collectBatchForm(), today = new Date().toISOString().split("T")[0], lot = item.lot || "Senza Lotto"; let ok = false;
PACK_SPECS.forEach(p => {
const e = item.packaging[p.key];
if (e && e.checked && e.qty > 0) {
const units = p.blk > 1 ? Math.floor(e.qty / p.blk) : e.qty;
if (units > 0) {
ok = true;
const ex = appState.finished.find(x => x.beer === item.beer && x.format === p.lbl && x.lot === lot);
if (ex) ex.qty += units; else appState.finished.push({ id: "f" + Date.now() + "_" + p.key, beer: item.beer, format: p.lbl, lot, prodDate: today, expDate: "", qty: units });
}
}
});
if (!ok) { alert("Inserisci almeno una quantità valida (es. 12 bottiglie 33cl = 1 cartone)."); return; }
const idx = appState.batches.findIndex(x => x.id === item.id);
if (idx >= 0) appState.batches[idx] = item; else appState.batches.push(item);
closeModal("batchModal"); renderAll(); await saveToCloud(); switchTab("finito");
}
async function deleteBatch() { appState.batches = appState.batches.filter(x => x.id !== document.getElementById("batchId").value); closeModal("batchModal"); renderAll(); await saveToCloud(); }
async function addNewBeerOption() {
const line = (document.getElementById("newBeerLine").value.trim() || "TSUNAMI").toUpperCase(), name = document.getElementById("newBeerName").value.trim().toUpperCase();
if (!name) return;
const full = line + " - " + name;
if (!appState.beers.some(b => (b.line + " - " + b.name) === full)) { appState.beers.push({ line, name, color: line === "FLAME" ? "#dc2626" : "#0284c7" }); refreshBeerSelects(); }
document.getElementById("batchBeer").value = full; document.getElementById("newBeerName").value = ""; await saveToCloud();
}
function renderFinished() {
const box = document.getElementById("finishedList"); if (!box) return; box.innerHTML = "";
if (!appState.finished.length) { box.appendChild(el("p", "muted", "Nessun prodotto finito a magazzino.")); return; }
const grp = {};
appState.finished.forEach((it, i) => { if (!grp[it.beer]) grp[it.beer] = new Array(); grp[it.beer].push({ ...it, _i: i }); });
Object.entries(grp).forEach(([beer, rows]) => {
const gd = el("div", "lot-group"), tot = {};
rows.forEach(r => { tot[r.format] = (tot[r.format] || 0) + Number(r.qty || 0); });
const hd = el("div", "lot-header"); hd.append(el("strong", "", beer), el("span", "badge ok", "Totale: " + Object.entries(tot).map(([f, q]) => q + "x " + f).join(" • "))); gd.appendChild(hd);
rows.forEach(r => {
const row = el("div", "lot-row"), inf = el("div", "");
inf.append(el("strong", "", "Lotto: " + (r.lot || "N/D") + " "), el("span", "", "• " + r.format + " • Conf: " + (r.prodDate || "-")));
const ctrl = el("div", "btn-group"), exp = el("input", "exp-input"); exp.type = "date"; exp.value = r.expDate || "";
exp.onchange = async () => { appState.finished[r._i].expDate = exp.value; await saveToCloud(); };
const b1 = el("button", "btn btn-light btn-sm", "-1"); b1.onclick = () => updateFinished(r._i, -1);
const b2 = el("button", "btn btn-light btn-sm", "+1"); b2.onclick = () => updateFinished(r._i, 1);
const bd = el("button", "btn btn-danger btn-sm", "Elimina"); bd.onclick = () => deleteFinishedItem(r._i);
ctrl.append(el("span", "muted", "Scad:"), exp, el("strong", "", r.qty + " pz"), b1, b2, bd); row.append(inf, ctrl); gd.appendChild(row);
});
box.appendChild(gd);
});
}
async function saveFinished() { appState.finished.push({ id: "f" + Date.now(), beer: document.getElementById("finBeer").value, format: document.getElementById("finFormat").value, lot: "Manuale", prodDate: new Date().toISOString().split("T")[0], expDate: "", qty: Number(document.getElementById("finQty").value) }); closeModal("finishedModal"); renderFinished(); await saveToCloud(); }
async function updateFinished(i, d) { appState.finished[i].qty = Math.max(0, appState.finished[i].qty + d); if (!appState.finished[i].qty) appState.finished.splice(i, 1); renderFinished(); await saveToCloud(); }
async function deleteFinishedItem(i) { appState.finished.splice(i, 1); renderFinished(); await saveToCloud(); }
function renderEmpties() {
const eb = document.getElementById("emptyStockList"); if (!eb) return; eb.innerHTML = "";
Object.entries(appState.emptyStock).forEach(([k, v]) => { const r = el("div", "row-item"); r.append(el("span", "", k), el("strong", "", v + " pz")); eb.appendChild(r); });
const cb = document.getElementById("clientKegsList"); if (!cb) return; cb.innerHTML = "";
if (!appState.clientKegs.length) { cb.appendChild(el("p", "muted", "Nessun fusto acciaio presso clienti.")); return; }
appState.clientKegs.forEach((k, i) => { const r = el("div", "row-item row-amber"), b = el("button", "btn btn-green btn-sm", "Rientrato"); b.onclick = () => returnClientKeg(i); r.append(el("span", "", k.client + " — " + k.format + " (" + k.qty + " fusti)"), b); cb.appendChild(r); });
}
async function adjustEmptyStock() { const t = document.getElementById("newEmptyType").value, q = Number(document.getElementById("newEmptyQty").value); if (!q) return; appState.emptyStock[t] = Math.max(0, (appState.emptyStock[t] || 0) + q); document.getElementById("newEmptyQty").value = ""; renderEmpties(); await saveToCloud(); }
async function addClientKeg() { const c = document.getElementById("kegClientName").value.trim(), f = document.getElementById("kegClientFormat").value, q = Number(document.getElementById("kegClientQty").value); if (!c || !q) return; appState.clientKegs.push({ client: c, format: f, qty: q }); document.getElementById("kegClientName").value = ""; document.getElementById("kegClientQty").value = ""; renderAll(); await saveToCloud(); }
async function returnClientKeg(i) { const k = appState.clientKegs[i]; appState.emptyStock["Fusti " + k.format] = (appState.emptyStock["Fusti " + k.format] || 0) + k.qty; appState.clientKegs.splice(i, 1); renderAll(); await saveToCloud(); }
function renderRaw() {
const box = document.getElementById("rawList"); if (!box) return; box.innerHTML = "";
if (!appState.rawMaterials.length) { box.appendChild(el("p", "muted", "Nessuna materia prima registrata.")); return; }
const head = el("div", "raw-head"), hr = el("div", "raw-kg-wrap");
const kt = el("span", "", "KG"); kt.style.width = "95px"; kt.style.textAlign = "right";
const sp = el("span", "", "Azioni"); sp.style.width = "215px"; sp.style.textAlign = "right";
hr.append(kt, sp); head.append(el("span", "", "Materia Prima & Categoria"), hr); box.appendChild(head);
appState.rawMaterials.forEach((r, i) => {
const row = el("div", "row-item"), l = el("div", ""); l.append(el("strong", "", r.name), el("span", "muted", " (" + r.cat + ")"));
const rt = el("div", "btn-group"), inp = el("input", "raw-kg-input");
inp.type = "number"; inp.step = "0.01"; inp.min = "0"; inp.value = Number(r.qty || 0).toFixed(2);
inp.onchange = async () => { const v = parseFloat(inp.value.replace(",", ".")); appState.rawMaterials[i].qty = isNaN(v) ? 0 : Math.max(0, v); inp.value = appState.rawMaterials[i].qty.toFixed(2); await saveToCloud(); };
const bEdit = el("button", "btn btn-amber btn-sm", "Modifica Elemento"); bEdit.onclick = () => editRawItem(i);
const bDel = el("button", "btn btn-danger btn-sm", "Cancella elemento"); bDel.onclick = () => deleteRawItem(i);
rt.append(inp, bEdit, bDel); row.append(l, rt); box.appendChild(row);
});
}
async function saveRaw() {
const nEl = document.getElementById("rawName"), cEl = document.getElementById("rawCat"), qEl = document.getElementById("rawQty");
const n = nEl ? nEl.value.trim() : "";
if (!n) return;
const q = parseFloat(String(qEl ? qEl.value : "0").replace(",", "."));
appState.rawMaterials.push({ id: "r" + Date.now(), cat: cEl ? cEl.value : "Malto", name: n, qty: isNaN(q) ? 0 : Math.max(0, q) });
if (nEl) nEl.value = "";
if (qEl) qEl.value = "0.00";
closeModal("rawModal"); renderAll(); await saveToCloud();
}
async function editRawItem(i) {
const it = appState.rawMaterials[i];
const nn = prompt("Modifica nome materia prima:", it.name); if (nn === null || !nn.trim()) return;
const nc = prompt("Categoria (Malto, Luppolo, Lievito, Coadiuvanti, Imballaggi):", it.cat); if (nc !== null && nc.trim()) it.cat = nc.trim();
it.name = nn.trim(); renderAll(); await saveToCloud();
}
async function deleteRawItem(i) {
if (!confirm('Vuoi cancellare definitivamente "' + appState.rawMaterials[i].name + '" dalle Materie Prime?')) return;
appState.rawMaterials.splice(i, 1); renderAll(); await saveToCloud();
}
function buildRecipeRows(containerId, count, categoryName, savedItems) {
const box = document.getElementById(containerId); if (!box) return; box.innerHTML = "";
const list = Array.isArray(savedItems) ? savedItems : new Array();
const options = appState.rawMaterials.filter(r => r.cat === categoryName);
for (let i = 0; i < count; i++) {
const row = el("div", "rec-row"), num = el("span", "rec-num", String(i + 1)), sel = el("select", "rec-ing-sel");
const defOpt = el("option", "", "-- Seleziona " + categoryName + " --"); defOpt.value = ""; sel.appendChild(defOpt);
options.forEach(m => { const opt = el("option", "", m.name); opt.value = m.name; sel.appendChild(opt); });
const saved = (list.length > i && list[i]) ? list[i] : { name: "", qty: "" };
if (saved.name && !options.some(m => m.name === saved.name)) { const ex = el("option", "", saved.name); ex.value = saved.name; sel.appendChild(ex); }
sel.value = saved.name || "";
const qtyInp = el("input", "rec-ing-qty"); qtyInp.type = "number"; qtyInp.step = "0.01"; qtyInp.placeholder = "Quantità"; qtyInp.value = saved.qty || "";
row.append(num, sel, qtyInp); box.appendChild(row);
}
}
function renderRecipes() {
const sel = document.getElementById("recBeerSelect"); if (!sel) return;
if (!appState.recipes) appState.recipes = {};
if (!sel.options.length) {
appState.beers.forEach(b => { const o = el("option", "", "[" + b.line + "] " + b.name); o.value = b.line + " - " + b.name; sel.appendChild(o); });
}
const beerKey = sel.value || (appState.beers[0] ? appState.beers[0].line + " - " + appState.beers[0].name : "");
if (beerKey && sel.value !== beerKey) sel.value = beerKey;
const rec = appState.recipes[beerKey] || { style: "", density: "", plato: "", malts: new Array(), hops: new Array(), yeasts: new Array(), others: new Array() };
const stEl = document.getElementById("recStyle"); if (stEl) stEl.value = rec.style || "";
const dnEl = document.getElementById("recDensity"); if (dnEl) dnEl.value = rec.density || "";
const plEl = document.getElementById("recPlato"); if (plEl) plEl.value = rec.plato || "";
buildRecipeRows("recMaltsList", 12, "Malto", rec.malts);
buildRecipeRows("recHopsList", 10, "Luppolo", rec.hops);
buildRecipeRows("recYeastsList", 2, "Lievito", rec.yeasts);
buildRecipeRows("recOthersList", 5, "Coadiuvanti", rec.others);
}
function readRecipeRows(containerId) {
const box = document.getElementById(containerId); if (!box) return new Array();
return Array.from(box.querySelectorAll(".rec-row")).map(r => ({ name: r.querySelector(".rec-ing-sel").value, qty: r.querySelector(".rec-ing-qty").value }));
}
async function saveCurrentRecipe() {
const beerKey = document.getElementById("recBeerSelect").value; if (!beerKey) return;
if (!appState.recipes) appState.recipes = {};
appState.recipes[beerKey] = {
style: document.getElementById("recStyle").value.trim(), density: document.getElementById("recDensity").value, plato: document.getElementById("recPlato").value,
malts: readRecipeRows("recMaltsList"), hops: readRecipeRows("recHopsList"), yeasts: readRecipeRows("recYeastsList"), others: readRecipeRows("recOthersList")
};
renderSupplierOrders(); await saveToCloud(); alert("Ricetta salvata per " + beerKey + "!");
}
async function addRecipeBeer() {
const li = prompt("Linea della nuova birra (es. TSUNAMI oppure FLAME):", "TSUNAMI"); if (li === null) return;
const ni = prompt("Nome della nuova birra:"); if (!ni || !ni.trim()) return;
const line = (li.trim() || "TSUNAMI").toUpperCase(), name = ni.trim().toUpperCase(), full = line + " - " + name;
if (!appState.beers.some(b => (b.line + " - " + b.name) === full)) { appState.beers.push({ line, name, color: line === "FLAME" ? "#dc2626" : "#0284c7" }); refreshBeerSelects(); }
document.getElementById("recBeerSelect").value = full; renderRecipes(); await saveToCloud();
}
function renderSupplierOrders() {
const sel = document.getElementById("supBeerSelect"); if (!sel) return;
if (!appState.recipes) appState.recipes = {};
const prev = sel.value; sel.innerHTML = "";
const savedKeys = Object.keys(appState.recipes);
const keysToShow = savedKeys.length ? savedKeys : appState.beers.map(b => b.line + " - " + b.name);
keysToShow.forEach(k => { const opt = el("option", "", k); opt.value = k; sel.appendChild(opt); });
if (prev && keysToShow.includes(prev)) sel.value = prev;
loadRecipeIntoSupplierOrder(sel.value);
}
function loadRecipeIntoSupplierOrder(beerKey) {
const rec = (appState.recipes && appState.recipes[beerKey]) || { malts: new Array(), hops: new Array(), yeasts: new Array(), others: new Array() };
buildRecipeRows("supMaltsList", 12, "Malto", rec.malts);
buildRecipeRows("supHopsList", 10, "Luppolo", rec.hops);
buildRecipeRows("supYeastsList", 2, "Lievito", rec.yeasts);
buildRecipeRows("supOthersList", 5, "Coadiuvanti", rec.others);
}
function renderOrders() {
const box = document.getElementById("ordersList"); if (!box) return; box.innerHTML = "";
if (!appState.orders.length) { box.appendChild(el("p", "muted", "Nessun ordine registrato.")); return; }
appState.orders.forEach((o, i) => {
const row = el("div", "row-item"); if (o.done) row.style.opacity = "0.55";
const l = el("div", ""); l.append(el("strong", "", o.client), el("div", "muted", o.qty + "x " + o.beer + " — " + o.format));
const rt = el("div", "btn-group");
if (!o.done) { const b = el("button", "btn btn-green btn-sm", "Consegnato"); b.onclick = () => completeOrder(i); rt.appendChild(b); } else rt.appendChild(el("span", "badge ok", "✓ Consegnato"));
const del = el("button", "btn btn-danger btn-sm", "Elimina"); del.onclick = () => deleteOrder(i); rt.appendChild(del); row.append(l, rt); box.appendChild(row);
});
}
async function saveOrder() { const c = document.getElementById("ordClient").value.trim(); if (!c) return; appState.orders.unshift({ client: c, beer: document.getElementById("ordBeer").value, format: document.getElementById("ordFormat").value, qty: Number(document.getElementById("ordQty").value), notes: document.getElementById("ordNotes").value, done: false }); closeModal("orderModal"); renderAll(); await saveToCloud(); }
async function completeOrder(i) { const o = appState.orders[i]; o.done = true; const fin = appState.finished.find(x => x.beer === o.beer && x.format.includes(o.format.split(" (")[0])); if (fin) fin.qty = Math.max(0, fin.qty - o.qty); if (o.format.includes("Fusto Acciaio")) appState.clientKegs.push({ client: o.client, format: o.format.replace("Fusto ", "").replace(" L", "L"), qty: o.qty }); renderAll(); await saveToCloud(); }
async function deleteOrder(i) { appState.orders.splice(i, 1); renderAll(); await saveToCloud(); }
function exportBackup() { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(appState, null, 2)], { type: "application/json" })); a.download = "backup-birrificio-tsunami.json"; a.click(); }
function initApp() {
refreshBeerSelects();
const ts = document.getElementById("batchTank"); if (ts) TANKS.forEach(t => { const o = el("option", "", t.name + " (" + t.cap + ")"); o.value = t.id; ts.appendChild(o); });
["finFormat", "ordFormat"].forEach(id => { const s = document.getElementById(id); if (s) FORMATS.forEach(f => { const o = el("option", "", f); o.value = f; s.appendChild(o); }); });
document.querySelectorAll(".tab-btn").forEach(b => { b.onclick = () => switchTab(b.dataset.tab); });
document.querySelectorAll("[data-goto]").forEach(b => { b.onclick = () => switchTab(b.dataset.goto); });
document.querySelectorAll("[data-close]").forEach(b => { b.onclick = () => closeModal(b.dataset.close); });
const bind = (id, ev, fn) => { const node = document.getElementById(id); if (node) node[ev] = fn; };
bind("btnPrev7", "onclick", () => { viewStartDate.setDate(viewStartDate.getDate() - 7); renderGantt(); });
bind("btnNext7", "onclick", () => { viewStartDate.setDate(viewStartDate.getDate() + 7); renderGantt(); });
bind("btnToday", "onclick", () => { viewStartDate = new Date(); viewStartDate.setDate(viewStartDate.getDate() - 4); renderGantt(); });
bind("btnNewBatch", "onclick", () => openBatchModal());
bind("btnAddNewBeer", "onclick", addNewBeerOption);
bind("btnSaveBatch", "onclick", saveBatch);
bind("btnDeleteBatch", "onclick", deleteBatch);
bind("btnConfirmPackaging", "onclick", confirmPackaging);
bind("batchStart", "onchange", updateBatchDayCounters);
bind("trBtChecked", "onchange", updateBatchDayCounters);
bind("trBtDate", "onchange", updateBatchDayCounters);
PACK_SPECS.forEach(p => { bind(p.check, "onchange", updatePackagingLiters); bind(p.qty, "oninput", updatePackagingLiters); });
bind("btnOpenFinished", "onclick", () => openModal("finishedModal"));
bind("btnSaveFinished", "onclick", saveFinished);
bind("btnAdjustEmpty", "onclick", adjustEmptyStock);
bind("btnAddKeg", "onclick", addClientKeg);
bind("btnOpenRaw", "onclick", () => openModal("rawModal"));
bind("btnSaveRaw", "onclick", saveRaw);
bind("btnOpenOrder", "onclick", () => openModal("orderModal"));
bind("btnDashNewOrder", "onclick", () => openModal("orderModal"));
bind("btnSaveOrder", "onclick", saveOrder);
bind("btnBackup", "onclick", exportBackup);
bind("recBeerSelect", "onchange", renderRecipes);
bind("btnAddRecipe", "onclick", addRecipeBeer);
bind("btnSaveRecipe", "onclick", saveCurrentRecipe);
bind("supBeerSelect", "onchange", e => loadRecipeIntoSupplierOrder(e.target.value));
loadFromCloud();
setTimeout(() => { renderRecipes(); renderSupplierOrders(); }, 350);
}
initApp();
function renderSupplierOrders() {
  const sel = document.getElementById("supBeerSelect"); if (!sel) return;
  if (!appState.recipes) appState.recipes = {};
  if (!appState.supplierOrders) appState.supplierOrders = new Array();

  const prev = sel.value; sel.innerHTML = "";
  const savedKeys = Object.keys(appState.recipes);
  const keysToShow = savedKeys.length ? savedKeys : appState.beers.map(b => b.line + " - " + b.name);
  keysToShow.forEach(k => { const opt = el("option", "", k); opt.value = k; sel.appendChild(opt); });
  if (prev && keysToShow.includes(prev)) sel.value = prev;

  const editIdEl = document.getElementById("supEditOrderId");
  if (!editIdEl || !editIdEl.value) {
    loadRecipeIntoSupplierOrder(sel.value);
  }
  renderSupplierHistory();
}

function loadRecipeIntoSupplierOrder(beerKey) {
  const rec = (appState.recipes && appState.recipes[beerKey]) || { malts: new Array(), hops: new Array(), yeasts: new Array(), others: new Array() };
  buildRecipeRows("supMaltsList", 12, "Malto", rec.malts);
  buildRecipeRows("supHopsList", 10, "Luppolo", rec.hops);
  buildRecipeRows("supYeastsList", 2, "Lievito", rec.yeasts);
  buildRecipeRows("supOthersList", 5, "Coadiuvanti", rec.others);
}

function getOrderIngredientsList(ord) {
  const all = new Array();
  const pushCat = (arr, catLabel) => {
    if (!Array.isArray(arr)) return;
    arr.forEach(item => {
      const q = parseFloat(String(item.qty || "0").replace(",", "."));
      if (item.name && !isNaN(q) && q > 0) all.push({ name: item.name, cat: catLabel, qty: q });
    });
  };
  pushCat(ord.malts, "Malto");
  pushCat(ord.hops, "Luppolo");
  pushCat(ord.yeasts, "Lievito");
  pushCat(ord.others, "Coadiuvanti");
  return all;
}

function checkShortagesForItems(itemsList) {
  const totalsByName = {};
  itemsList.forEach(it => {
    if (!totalsByName[it.name]) totalsByName[it.name] = { name: it.name, cat: it.cat, needed: 0 };
    totalsByName[it.name].needed = Number((totalsByName[it.name].needed + it.qty).toFixed(3));
  });
  return Object.values(totalsByName).map(entry => {
    const stockItem = appState.rawMaterials.find(r => r.name === entry.name);
    const available = stockItem ? Number(stockItem.qty || 0) : 0;
    const missing = Math.max(0, Number((entry.needed - available).toFixed(3)));
    return { name: entry.name, cat: stockItem ? stockItem.cat : entry.cat, needed: entry.needed, available: available, missing: missing };
  });
}

async function saveSupplierOrder() {
  const beerKey = document.getElementById("supBeerSelect").value;
  if (!beerKey) return;
  const lotEl = document.getElementById("supLot");
  const editEl = document.getElementById("supEditOrderId");
  const lotVal = lotEl ? lotEl.value.trim() : "";
  const editId = editEl ? editEl.value : "";
  if (!appState.supplierOrders) appState.supplierOrders = new Array();

  const record = {
    id: editId || "so" + Date.now(),
    date: new Date().toISOString().split("T")[0],
    beer: beerKey,
    lot: lotVal || "-",
    archived: false,
    malts: readRecipeRows("supMaltsList"),
    hops: readRecipeRows("supHopsList"),
    yeasts: readRecipeRows("supYeastsList"),
    others: readRecipeRows("supOthersList")
  };

  if (editId) {
    const idx = appState.supplierOrders.findIndex(x => x.id === editId);
    if (idx >= 0) {
      record.date = appState.supplierOrders[idx].date;
      record.archived = !!appState.supplierOrders[idx].archived;
      appState.supplierOrders[idx] = record;
    }
  } else {
    appState.supplierOrders.unshift(record);
  }

  renderSupplierHistory();
  await saveToCloud();

  const shortages = checkShortagesForItems(getOrderIngredientsList(record)).filter(x => x.missing > 0);
  if (shortages.length > 0) {
    const lines = shortages.map(s => "• " + s.name + " (" + s.cat + "): richiesti " + s.needed.toFixed(2) + " kg, disponibili " + s.available.toFixed(2) + " kg -> MANCANO " + s.missing.toFixed(2) + " kg");
    alert("⚠️ ATTENZIONE GIACENZE INSUFFICIENTI PER " + beerKey + ":\n\n" + lines.join("\n"));
  }

  resetSupplierEditor();
}

function resetSupplierEditor() {
  const editEl = document.getElementById("supEditOrderId");
  if (editEl) editEl.value = "";
  const lotEl = document.getElementById("supLot");
  if (lotEl) lotEl.value = "";
  const btnCancel = document.getElementById("btnCancelSupEdit");
  if (btnCancel) btnCancel.classList.add("hidden");
  const btnSave = document.getElementById("btnSaveSupOrder");
  if (btnSave) btnSave.textContent = "Salva ricetta per Ordine";
  const sel = document.getElementById("supBeerSelect");
  if (sel) loadRecipeIntoSupplierOrder(sel.value);
}


function renderSupplierHistory() {
  const box = document.getElementById("supHistoryList");
  if (!box) return;
  box.innerHTML = "";
  if (!Array.isArray(appState.supplierOrders)) appState.supplierOrders = new Array();
  if (!Array.isArray(selectedSupOrderIds)) selectedSupOrderIds = new Array();
  selectedSupOrderIds = selectedSupOrderIds.filter(id => appState.supplierOrders.some(x => x.id === id));

  const btnCart = document.getElementById("btnOpenSupCart");
  const btnEdit = document.getElementById("btnEditSupHistory");
  const btnDel = document.getElementById("btnDelSupHistory");

  if (btnCart) {
    btnCart.disabled = selectedSupOrderIds.length === 0;
    btnCart.textContent = "🛒 Carrello (" + selectedSupOrderIds.length + ")";
  }
  if (btnEdit) btnEdit.disabled = selectedSupOrderIds.length !== 1;
  if (btnDel) btnDel.disabled = selectedSupOrderIds.length === 0;

  if (!appState.supplierOrders.length) {
    box.appendChild(el("p", "muted", "Nessun ordine salvato nello storico."));
    return;
  }

  const head = el("div", "sup-hist-head");
  head.append(el("span", "", "Data"), el("span", "", "Birra"), el("span", "", "Lotto"));
  box.appendChild(head);

  appState.supplierOrders.forEach(ord => {
    const isSel = selectedSupOrderIds.includes(ord.id);
    const row = el("div", "sup-hist-row" + (isSel ? " selected" : ""));
    if (ord.archived && !isSel) row.style.opacity = "0.65";

    row.onclick = () => {
      if (selectedSupOrderIds.includes(ord.id)) selectedSupOrderIds = selectedSupOrderIds.filter(x => x !== ord.id);
      else selectedSupOrderIds.push(ord.id);
      renderSupplierHistory();
    };

    const beerCell = el("div", "");
    beerCell.append(el("strong", "", ord.beer));
    if (ord.archived) {
      const tag = el("span", "badge ok", " ✓ Ordinato");
      tag.style.marginLeft = "8px";
      beerCell.appendChild(tag);
    }

    row.append(el("span", "", ord.date), beerCell, el("span", "", ord.lot));
    box.appendChild(row);
  });
}

function editSelectedSupplierOrder() {
  if (selectedSupOrderIds.length !== 1) return;
  const ord = appState.supplierOrders.find(x => x.id === selectedSupOrderIds[0]);
  if (!ord) return;

  document.getElementById("supEditOrderId").value = ord.id;
  document.getElementById("supBeerSelect").value = ord.beer;
  document.getElementById("supLot").value = ord.lot === "-" ? "" : ord.lot;

  buildRecipeRows("supMaltsList", 12, "Malto", ord.malts);
  buildRecipeRows("supHopsList", 10, "Luppolo", ord.hops);
  buildRecipeRows("supYeastsList", 2, "Lievito", ord.yeasts);
  buildRecipeRows("supOthersList", 5, "Coadiuvanti", ord.others);

  document.getElementById("btnCancelSupEdit").classList.remove("hidden");
  document.getElementById("btnSaveSupOrder").textContent = "Aggiorna Ordine";
  document.getElementById("sec-ordini-fornitori").scrollIntoView({ behavior: "smooth" });
}

async function deleteSelectedSupplierOrder() {
  if (!selectedSupOrderIds.length) return;
  if (!confirm("Vuoi eliminare definitivamente " + selectedSupOrderIds.length + " riga/righe selezionate dallo Storico Ordini?")) return;
  const editingId = document.getElementById("supEditOrderId").value;
  if (editingId && selectedSupOrderIds.includes(editingId)) resetSupplierEditor();

  appState.supplierOrders = appState.supplierOrders.filter(x => !selectedSupOrderIds.includes(x.id));
  selectedSupOrderIds = new Array();
  renderSupplierHistory();
  await saveToCloud();
}

function openSupplierCartModal() {
  if (!selectedSupOrderIds.length) return;
  const selectedOrders = appState.supplierOrders.filter(x => selectedSupOrderIds.includes(x.id));
  const combinedItems = new Array();
  selectedOrders.forEach(ord => getOrderIngredientsList(ord).forEach(it => combinedItems.push(it)));

  const analysis = checkShortagesForItems(combinedItems);
  const sub = document.getElementById("supCartSubtitle");
  if (sub) sub.textContent = "Riepilogo cumulativo per " + selectedOrders.length + " cotte selezionate (" + selectedOrders.map(o => o.beer + " [" + o.lot + "]").join(", ") + ")";

  const listBox = document.getElementById("supCartSummaryList");
  listBox.innerHTML = "";

  if (!analysis.length) {
    listBox.appendChild(el("p", "muted", "Nessuna materia prima valorizzata negli ordini selezionati."));
  } else {
    const head = el("div", "cart-table-head");
    head.append(el("span", "", "Materia Prima"), el("span", "num-right", "Richiesti (KG)"), el("span", "num-right", "Magazzino (KG)"), el("span", "num-right", "Da Ordinare"));
    listBox.appendChild(head);

    analysis.forEach(row => {
      const isShort = row.missing > 0;
      const rDiv = el("div", "cart-table-row" + (isShort ? " row-shortage" : ""));
      const nameCol = el("div", "");
      nameCol.append(el("strong", "", row.name), el("span", "muted", " (" + row.cat + ")"));
      rDiv.append(nameCol, el("span", "num-right", row.needed.toFixed(2)), el("span", "num-right", row.available.toFixed(2)), el("strong", "num-right", isShort ? row.missing.toFixed(2) + " KG" : "OK"));
      listBox.appendChild(rDiv);
    });
  }
  openModal("supCartModal");
}

async function checkoutSupplierCartAndPrintPdf() {
  if (!selectedSupOrderIds.length) return;
  const selectedOrders = appState.supplierOrders.filter(x => selectedSupOrderIds.includes(x.id));
  const combinedItems = new Array();
  selectedOrders.forEach(ord => getOrderIngredientsList(ord).forEach(it => combinedItems.push(it)));

  const shortages = checkShortagesForItems(combinedItems).filter(x => x.missing > 0);
  if (!shortages.length) {
    alert("Tutte le materie prime richieste sono già disponibili in magazzino!");
  } else {
    const todayStr = new Date().toLocaleDateString("it-IT");
    const lotsInfo = selectedOrders.map(o => o.beer + " (" + o.lot + ")").join(" | ");
    const rowsHtml = shortages.map(s =>
      "<tr><td style='padding:8px;border:1px solid #cbd5e1;'>" + s.cat + "</td>" +
      "<td style='padding:8px;border:1px solid #cbd5e1;font-weight:bold;'>" + s.name + "</td>" +
      "<td style='padding:8px;border:1px solid #cbd5e1;text-align:right;'>" + s.needed.toFixed(2) + " kg</td>" +
      "<td style='padding:8px;border:1px solid #cbd5e1;text-align:right;'>" + s.available.toFixed(2) + " kg</td>" +
      "<td style='padding:8px;border:1px solid #cbd5e1;text-align:right;font-weight:bold;color:#b91c1c;'>" + s.missing.toFixed(2) + " kg</td></tr>"
    ).join("");

    const win = window.open("", "_blank");
    if (win) {
      win.document.write(
        "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>Ordine Fornitore</title></head>" +
        "<body style='font-family:sans-serif;padding:24px;'>" +
        "<h2>BIRRIFICIO TSUNAMI - Ordine Materie Prime Carenti</h2>" +
        "<p><strong>Data:</strong> " + todayStr + "<br><strong>Cotti:</strong> " + lotsInfo + "</p>" +
        "<table style='width:100%;border-collapse:collapse;margin-top:16px;'>" +
        "<thead><tr style='background:#f1f5f9;'>" +
        "<th style='padding:8px;border:1px solid #cbd5e1;text-align:left;'>Categoria</th>" +
        "<th style='padding:8px;border:1px solid #cbd5e1;text-align:left;'>Materia Prima</th>" +
        "<th style='padding:8px;border:1px solid #cbd5e1;text-align:right;'>Fabbisogno</th>" +
        "<th style='padding:8px;border:1px solid #cbd5e1;text-align:right;'>In Magazzino</th>" +
        "<th style='padding:8px;border:1px solid #cbd5e1;text-align:right;'>Da Ordinare</th>" +
        "</tr></thead><tbody>" + rowsHtml + "</tbody></table></body></html>"
      );
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 250);
    }
  }

  appState.supplierOrders.forEach(ord => { if (selectedSupOrderIds.includes(ord.id)) ord.archived = true; });
  selectedSupOrderIds = new Array();
  closeModal("supCartModal");
  renderSupplierHistory();
  await saveToCloud();
}

function renderOrders() {
const box = document.getElementById("ordersList"); if (!box) return; box.innerHTML = "";
if (!appState.orders.length) { box.appendChild(el("p", "muted", "Nessun ordine registrato.")); return; }
appState.orders.forEach((o, i) => {
const row = el("div", "row-item"); if (o.done) row.style.opacity = "0.55";
const l = el("div", ""); l.append(el("strong", "", o.client), el("div", "muted", o.qty + "x " + o.beer + " — " + o.format));
const rt = el("div", "btn-group");
if (!o.done) { const b = el("button", "btn btn-green btn-sm", "Consegnato"); b.onclick = () => completeOrder(i); rt.appendChild(b); } else rt.appendChild(el("span", "badge ok", "✓ Consegnato"));
const del = el("button", "btn btn-danger btn-sm", "Elimina"); del.onclick = () => deleteOrder(i); rt.appendChild(del); row.append(l, rt); box.appendChild(row);
});
}
async function saveOrder() { const c = document.getElementById("ordClient").value.trim(); if (!c) return; appState.orders.unshift({ client: c, beer: document.getElementById("ordBeer").value, format: document.getElementById("ordFormat").value, qty: Number(document.getElementById("ordQty").value), notes: document.getElementById("ordNotes").value, done: false }); closeModal("orderModal"); renderAll(); await saveToCloud(); }
async function completeOrder(i) { const o = appState.orders[i]; o.done = true; const fin = appState.finished.find(x => x.beer === o.beer && x.format.includes(o.format.split(" (")[0])); if (fin) fin.qty = Math.max(0, fin.qty - o.qty); if (o.format.includes("Fusto Acciaio")) appState.clientKegs.push({ client: o.client, format: o.format.replace("Fusto ", "").replace(" L", "L"), qty: o.qty }); renderAll(); await saveToCloud(); }
async function deleteOrder(i) { appState.orders.splice(i, 1); renderAll(); await saveToCloud(); }
function exportBackup() { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(appState, null, 2)], { type: "application/json" })); a.download = "backup-birrificio-tsunami.json"; a.click(); }
function initApp() {
refreshBeerSelects();
const ts = document.getElementById("batchTank"); if (ts) TANKS.forEach(t => { const o = el("option", "", t.name + " (" + t.cap + ")"); o.value = t.id; ts.appendChild(o); });
["finFormat", "ordFormat"].forEach(id => { const s = document.getElementById(id); if (s) FORMATS.forEach(f => { const o = el("option", "", f); o.value = f; s.appendChild(o); }); });
document.querySelectorAll(".tab-btn").forEach(b => { b.onclick = () => switchTab(b.dataset.tab); });
document.querySelectorAll("[data-goto]").forEach(b => { b.onclick = () => switchTab(b.dataset.goto); });
document.querySelectorAll("[data-close]").forEach(b => { b.onclick = () => closeModal(b.dataset.close); });
const bind = (id, ev, fn) => { const node = document.getElementById(id); if (node) node[ev] = fn; };
bind("btnPrev7", "onclick", () => { viewStartDate.setDate(viewStartDate.getDate() - 7); renderGantt(); });
bind("btnNext7", "onclick", () => { viewStartDate.setDate(viewStartDate.getDate() + 7); renderGantt(); });
bind("btnToday", "onclick", () => { viewStartDate = new Date(); viewStartDate.setDate(viewStartDate.getDate() - 4); renderGantt(); });
bind("btnNewBatch", "onclick", () => openBatchModal());
bind("btnAddNewBeer", "onclick", addNewBeerOption);
bind("btnSaveBatch", "onclick", saveBatch);
bind("btnDeleteBatch", "onclick", deleteBatch);
bind("btnConfirmPackaging", "onclick", confirmPackaging);
bind("batchStart", "onchange", updateBatchDayCounters);
bind("trBtChecked", "onchange", updateBatchDayCounters);
bind("trBtDate", "onchange", updateBatchDayCounters);
PACK_SPECS.forEach(p => { bind(p.check, "onchange", updatePackagingLiters); bind(p.qty, "oninput", updatePackagingLiters); });
bind("btnOpenFinished", "onclick", () => openModal("finishedModal"));
bind("btnSaveFinished", "onclick", saveFinished);
bind("btnAdjustEmpty", "onclick", adjustEmptyStock);
bind("btnAddKeg", "onclick", addClientKeg);
bind("btnOpenRaw", "onclick", () => openModal("rawModal"));
bind("btnSaveRaw", "onclick", saveRaw);
bind("btnOpenOrder", "onclick", () => openModal("orderModal"));
bind("btnDashNewOrder", "onclick", () => openModal("orderModal"));
bind("btnSaveOrder", "onclick", saveOrder);
bind("btnBackup", "onclick", exportBackup);
bind("recBeerSelect", "onchange", renderRecipes);
bind("btnAddRecipe", "onclick", addRecipeBeer);
bind("btnSaveRecipe", "onclick", saveCurrentRecipe);
bind("supBeerSelect", "onchange", e => loadRecipeIntoSupplierOrder(e.target.value));
bind("btnSaveSupOrder", "onclick", saveSupplierOrder);
bind("btnCancelSupEdit", "onclick", resetSupplierEditor);
bind("btnEditSupHistory", "onclick", editSelectedSupplierOrder);
bind("btnDelSupHistory", "onclick", deleteSelectedSupplierOrder);
bind("btnOpenSupCart", "onclick", openSupplierCartModal);
bind("btnSupCheckoutPdf", "onclick", checkoutSupplierCartAndPrintPdf);
loadFromCloud();
setTimeout(() => { renderRecipes(); renderSupplierOrders(); }, 350);
}
initApp();
