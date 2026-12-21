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

let appState = { beers:[...DEFAULT_BEERS], recipes: {}, batches:[], finished:[], emptyStock:{"Fusti Acciaio 30L":20,"Fusti Acciaio 25L":15,"Fusti Acciaio 20L":25,"Fusti Acciaio 15L":10,"Fusti PET 24L":40,"Fusti PET 20L":40}, clientKegs:[], rawMaterials:[{id:"r1",cat:"Malto",name:"Malto Pilsner (kg)",qty:500,min:150}], orders:[] };
let viewStartDate = new Date(); viewStartDate.setDate(viewStartDate.getDate() - 4);

function el(tag, cls, txt) { const n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; }
function calcDaysSince(d) { if (!d) return 0; const s = new Date(d + "T00:00:00"), n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate()); return Math.max(0, Math.floor((t - s) / 86400000)); }
function setBadge(t, s) { const b = document.getElementById("syncStatus"); b.textContent = t; b.className = "badge" + (s ? " " + s : ""); }
function switchTab(t) {
  document.querySelectorAll(".tab-section").forEach(s => s.classList.add("hidden"));
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("sec-" + t).classList.remove("hidden");
  document.querySelector('[data-tab="' + t + '"]').classList.add("active");
  if (t === "ricette" && typeof renderRecipes === "function") renderRecipes();
  if (t === "ordini-fornitori" && typeof renderSupplierOrders === "function") renderSupplierOrders();
}

function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModal(id) { document.getElementById(id).classList.add("hidden"); }

async function loadFromCloud() {
  try {
    const { data, error } = await sb.from("dati_birrificio").select("contenuto").eq("id", "tsunami_main").maybeSingle();
    if (error) throw error;
    if (data && data.contenuto) { appState = { ...appState, ...data.contenuto }; if (!appState.beers?.length) appState.beers = [...DEFAULT_BEERS]; setBadge("● Cloud Sincronizzato", "ok"); }
    else { appState.batches = [{id:"b1",beer:"TSUNAMI - MELLON",tank:"FV1",lot:"L01",start:new Date().toISOString().split("T")[0],vol:1400,status:"Fermentazione",notes:""}]; await saveToCloud(); }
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
  const kpiBox = document.getElementById("kpiGrid"); kpiBox.innerHTML = "";
  const kpis = [
    { t: "Birra in Cantina", v: appState.batches.reduce((s, b) => s + Number(b.vol || 0), 0) + " L", s: appState.batches.length + " cotte attive" },
    { t: "Ordini in Corso", v: appState.orders.filter(o => !o.done).length, s: "Da consegnare" },
    { t: "Fusti Acciaio Fuori", v: appState.clientKegs.reduce((s, k) => s + Number(k.qty || 0), 0) + " pz", s: "Presso clienti" },
    { t: "Materie Prime", v: appState.rawMaterials.length + " voci", s: "Articoli a magazzino" }
];
  kpis.forEach(k => { const c = el("div", "kpi-card"); c.append(el("div", "kpi-title", k.t), el("div", "kpi-val", k.v), el("div", "kpi-sub", k.s)); kpiBox.appendChild(c); });

  const tanksBox = document.getElementById("dashTanks"); tanksBox.innerHTML = "";
  TANKS.forEach(t => {
    const b = appState.batches.find(x => x.tank === t.id), r = el("div", "row-item"), l = el("div", "");
    l.append(el("strong", "", t.name + " "), el("span", "muted", "(" + t.cap + ")"));
    const rt = el("span", b ? "" : "muted", b ? b.beer + " (" + b.status + " • " + calcDaysSince(b.start) + " gg)" : "Libero");
    if (b) rt.style.fontWeight = "700"; r.append(l, rt); tanksBox.appendChild(r);
  });

  const ordBox = document.getElementById("dashOrders"); ordBox.innerHTML = "";
  const open = appState.orders.filter(o => !o.done).slice(0, 5);
  if (!open.length) ordBox.appendChild(el("p", "muted", "Nessun ordine in sospeso."));
  else open.forEach(o => { const r = el("div", "row-item"); r.append(el("strong", "", o.client), el("span", "", o.qty + "x " + o.beer + " (" + o.format + ")")); ordBox.appendChild(r); });
}

function renderGantt() {
  const box = document.getElementById("ganttContainer"); box.innerHTML = "";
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

  const cards = document.getElementById("batchCards"); cards.innerHTML = "";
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
PACK_SPECS.forEach(p => { document.getElementById(p.check).checked = !!(pk[p.key]?.checked); document.getElementById(p.qty).value = pk[p.key]?.qty || ""; });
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
const box = document.getElementById("finishedList"); box.innerHTML = "";
if (!appState.finished.length) { box.appendChild(el("p", "muted", "Nessun prodotto finito a magazzino.")); return; }
const grp = {};
appState.finished.forEach((it, i) => { if (!grp[it.beer]) grp[it.beer] = []; grp[it.beer].push({ ...it, _i: i }); });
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
const eb = document.getElementById("emptyStockList"); eb.innerHTML = "";
Object.entries(appState.emptyStock).forEach(([k, v]) => { const r = el("div", "row-item"); r.append(el("span", "", k), el("strong", "", v + " pz")); eb.appendChild(r); });
const cb = document.getElementById("clientKegsList"); cb.innerHTML = "";
if (!appState.clientKegs.length) { cb.appendChild(el("p", "muted", "Nessun fusto acciaio presso clienti.")); return; }
appState.clientKegs.forEach((k, i) => { const r = el("div", "row-item row-amber"), b = el("button", "btn btn-green btn-sm", "Rientrato"); b.onclick = () => returnClientKeg(i); r.append(el("span", "", k.client + " — " + k.format + " (" + k.qty + " fusti)"), b); cb.appendChild(r); });
}
async function adjustEmptyStock() { const t = document.getElementById("newEmptyType").value, q = Number(document.getElementById("newEmptyQty").value); if (!q) return; appState.emptyStock[t] = Math.max(0, (appState.emptyStock[t] || 0) + q); document.getElementById("newEmptyQty").value = ""; renderEmpties(); await saveToCloud(); }
async function addClientKeg() { const c = document.getElementById("kegClientName").value.trim(), f = document.getElementById("kegClientFormat").value, q = Number(document.getElementById("kegClientQty").value); if (!c || !q) return; appState.clientKegs.push({ client: c, format: f, qty: q }); document.getElementById("kegClientName").value = ""; document.getElementById("kegClientQty").value = ""; renderAll(); await saveToCloud(); }
async function returnClientKeg(i) { const k = appState.clientKegs[i]; appState.emptyStock["Fusti " + k.format] = (appState.emptyStock["Fusti " + k.format] || 0) + k.qty; appState.clientKegs.splice(i, 1); renderAll(); await saveToCloud(); }
function renderRaw() {
  const box = document.getElementById("rawList");
  box.innerHTML = "";

  if (!appState.rawMaterials.length) {
    box.appendChild(el("p", "muted", "Nessuna materia prima registrata."));
    return;
  }

  const head = el("div", "raw-head");
  const headRight = el("div", "raw-kg-wrap");
  const kgTitle = el("span", "", "KG");
  kgTitle.style.width = "95px";
  kgTitle.style.textAlign = "right";
  const actionsSpacer = el("span", "", "Azioni");
  actionsSpacer.style.width = "215px";
  actionsSpacer.style.textAlign = "right";
  headRight.append(kgTitle, actionsSpacer);
  head.append(el("span", "", "Materia Prima & Categoria"), headRight);
  box.appendChild(head);

  appState.rawMaterials.forEach((r, i) => {
    const row = el("div", "row-item");
    const l = el("div", "");
    l.append(el("strong", "", r.name), el("span", "muted", " (" + r.cat + ")"));

    const rt = el("div", "btn-group");
    const kgInput = el("input", "raw-kg-input");
    kgInput.type = "number";
    kgInput.step = "0.01";
    kgInput.min = "0";
    kgInput.value = Number(r.qty || 0).toFixed(2);
    kgInput.onchange = async () => {
      const val = parseFloat(kgInput.value.replace(",", "."));
      appState.rawMaterials[i].qty = isNaN(val) ? 0 : Math.max(0, val);
      kgInput.value = appState.rawMaterials[i].qty.toFixed(2);
      await saveToCloud();
    };

    const bEdit = el("button", "btn btn-amber btn-sm", "Modifica Elemento");
    bEdit.onclick = () => editRawItem(i);

    const bDel = el("button", "btn btn-danger btn-sm", "Cancella elemento");
    bDel.onclick = () => deleteRawItem(i);

    rt.append(kgInput, bEdit, bDel);
    row.append(l, rt);
    box.appendChild(row);
  });
}

async function saveRaw() {
  const nameInput = document.getElementById("rawName");
  const name = nameInput ? nameInput.value.trim() : "";
  if (!name) {
    alert("Inserisci il nome dell'articolo.");
    return;
  }
  const rawQtyEl = document.getElementById("rawQty");
  const rawVal = rawQtyEl ? String(rawQtyEl.value).replace(",", ".") : "0";
  const parsedQty = parseFloat(rawVal);
  const finalQty = isNaN(parsedQty) ? 0 : Math.max(0, parsedQty);

  appState.rawMaterials.push({
    id: "r" + Date.now(),
    cat: document.getElementById("rawCat").value,
    name: name,
    qty: finalQty
  });

  if (nameInput) nameInput.value = "";
  if (rawQtyEl) rawQtyEl.value = "0.00";
  closeModal("rawModal");
  renderAll();
  await saveToCloud();
}

async function editRawItem(i) {
  const item = appState.rawMaterials[i];
  const newName = prompt("Modifica nome materia prima:", item.name);
  if (newName === null || !newName.trim()) return;

  const newCat = prompt("Categoria (Malto, Luppolo, Lievito, Coadiuvanti, Imballaggi):", item.cat);
  if (newCat !== null && newCat.trim()) {
    item.cat = newCat.trim();
  }

  item.name = newName.trim();
  renderAll();
  await saveToCloud();
}

async function deleteRawItem(i) {
  const item = appState.rawMaterials[i];
  if (!confirm('Vuoi cancellare definitivamente "' + item.name + '" dalle Materie Prime?')) return;
  appState.rawMaterials.splice(i, 1);
  renderAll();
  await saveToCloud();
}


async function saveRaw() { const n = document.getElementById("rawName").value.trim(); if (!n) return; appState.rawMaterials.push({ id: "r" + Date.now(), cat: document.getElementById("rawCat").value, name: n, qty: Number(document.getElementById("rawQty").value), min: Number(document.getElementById("rawMin").value) }); closeModal("rawModal"); renderAll(); await saveToCloud(); }
async function adjustRaw(i, d) { appState.rawMaterials[i].qty = Math.max(0, appState.rawMaterials[i].qty + d); renderAll(); await saveToCloud(); }
function buildRecipeRows(containerId, count, categoryName, savedItems) {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.innerHTML = "";
  const list = Array.isArray(savedItems) ? savedItems : [];
  const options = appState.rawMaterials.filter(r => r.cat === categoryName);

  for (let i = 0; i < count; i++) {
    const row = el("div", "rec-row");
    const num = el("span", "rec-num", String(i + 1));
    const sel = el("select", "rec-ing-sel");

    const defOpt = el("option", "", "-- Seleziona " + categoryName + " --");
    defOpt.value = "";
    sel.appendChild(defOpt);

    options.forEach(m => {
      const opt = el("option", "", m.name);
      opt.value = m.name;
      sel.appendChild(opt);
    });

    const saved = (list.length > i && list[i]) ? list[i] : { name: "", qty: "" };
    if (saved.name && !options.some(m => m.name === saved.name)) {
      const extraOpt = el("option", "", saved.name);
      extraOpt.value = saved.name;
      sel.appendChild(extraOpt);
    }
    sel.value = saved.name || "";

    const qtyInp = el("input", "rec-ing-qty");
    qtyInp.type = "number";
    qtyInp.step = "0.01";
    qtyInp.placeholder = "Quantità";
    qtyInp.value = saved.qty || "";

    row.append(num, sel, qtyInp);
    box.appendChild(row);
  }
}

function renderRecipes() {
  const sel = document.getElementById("recBeerSelect");
  if (!sel) return;
  if (!appState.recipes) appState.recipes = {};

  if (!sel.options.length) {
    appState.beers.forEach(b => {
      const o = el("option", "", "[" + b.line + "] " + b.name);
      o.value = b.line + " - " + b.name;
      sel.appendChild(o);
    });
  }

  const beerKey = sel.value || (appState.beers[0] ? appState.beers[0].line + " - " + appState.beers[0].name : "");
  if (beerKey && sel.value !== beerKey) sel.value = beerKey;

  const rec = appState.recipes[beerKey] || { style: "", density: "", plato: "", malts: new Array(), hops: new Array(), yeasts: new Array(), others: new Array() };
  document.getElementById("recStyle").value = rec.style || "";
  document.getElementById("recDensity").value = rec.density || "";
  document.getElementById("recPlato").value = rec.plato || "";

  buildRecipeRows("recMaltsList", 12, "Malto", rec.malts);
  buildRecipeRows("recHopsList", 10, "Luppolo", rec.hops);
  buildRecipeRows("recYeastsList", 2, "Lievito", rec.yeasts);
  buildRecipeRows("recOthersList", 5, "Coadiuvanti", rec.others);
}
function readRecipeRows(containerId) {
  const box = document.getElementById(containerId);
  if (!box) return [];
  return Array.from(box.querySelectorAll(".rec-row")).map(r => ({
    name: r.querySelector(".rec-ing-sel").value,
    qty: r.querySelector(".rec-ing-qty").value
  }));
}

async function saveCurrentRecipe() {
  const beerKey = document.getElementById("recBeerSelect").value;
  if (!beerKey) return;
  if (!appState.recipes) appState.recipes = {};
  appState.recipes[beerKey] = {
    style: document.getElementById("recStyle").value.trim(),
    density: document.getElementById("recDensity").value,
    plato: document.getElementById("recPlato").value,
    malts: readRecipeRows("recMaltsList"),
    hops: readRecipeRows("recHopsList"),
    yeasts: readRecipeRows("recYeastsList"),
    others: readRecipeRows("recOthersList")
  };
  renderSupplierOrders();
  await saveToCloud();
  alert("Ricetta salvata per " + beerKey + "!");
}

async function addRecipeBeer() {
  const lineInput = prompt("Linea della nuova birra (es. TSUNAMI oppure FLAME):", "TSUNAMI");
  if (lineInput === null) return;
  const nameInput = prompt("Nome della nuova birra:");
  if (!nameInput || !nameInput.trim()) return;

  const line = (lineInput.trim() || "TSUNAMI").toUpperCase();
  const name = nameInput.trim().toUpperCase();
  const full = line + " - " + name;

  if (!appState.beers.some(b => (b.line + " - " + b.name) === full)) {
    appState.beers.push({ line, name, color: line === "FLAME" ? "#dc2626" : "#0284c7" });
    refreshBeerSelects();
  }
  document.getElementById("recBeerSelect").value = full;
  renderRecipes();
  await saveToCloud();
}

function renderOrders() {
const box = document.getElementById("ordersList"); box.innerHTML = "";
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

function renderSupplierOrders() {
  const sel = document.getElementById("supBeerSelect");
  if (!sel) return;
  if (!appState.recipes) appState.recipes = {};

  const prev = sel.value;
  sel.innerHTML = "";

  const savedKeys = Object.keys(appState.recipes);
  const keysToShow = savedKeys.length ? savedKeys : appState.beers.map(b => b.line + " - " + b.name);

  keysToShow.forEach(k => {
    const opt = el("option", "", k);
    opt.value = k;
    sel.appendChild(opt);
  });

  if (prev && keysToShow.includes(prev)) sel.value = prev;
  loadRecipeIntoSupplierOrder(sel.value);
}

function loadRecipeIntoSupplierOrder(beerKey) {
  const rec = (appState.recipes && appState.recipes[beerKey]) || {
    malts: new Array(),
    hops: new Array(),
    yeasts: new Array(),
    others: new Array()
  };

  buildRecipeRows("supMaltsList", 12, "Malto", rec.malts);
  buildRecipeRows("supHopsList", 10, "Luppolo", rec.hops);
  buildRecipeRows("supYeastsList", 2, "Lievito", rec.yeasts);
  buildRecipeRows("supOthersList", 5, "Coadiuvanti", rec.others);
}


function loadRecipeIntoSupplierOrder(beerKey) {
  const rec = (appState.recipes && appState.recipes[beerKey]) || {
    malts: [],
    hops: [],
    yeasts: [],
    others: []
  };

  buildRecipeRows("supMaltsList", 12, "Malto", rec.malts);
  buildRecipeRows("supHopsList", 10, "Luppolo", rec.hops);
  buildRecipeRows("supYeastsList", 2, "Lievito", rec.yeasts);
  buildRecipeRows("supOthersList", 5, "Coadiuvanti", rec.others);
}


function initApp() {
refreshBeerSelects();
const ts = document.getElementById("batchTank"); TANKS.forEach(t => { const o = el("option", "", t.name + " (" + t.cap + ")"); o.value = t.id; ts.appendChild(o); });
["finFormat", "ordFormat"].forEach(id => { const s = document.getElementById(id); FORMATS.forEach(f => { const o = el("option", "", f); o.value = f; s.appendChild(o); }); });
document.querySelectorAll(".tab-btn").forEach(b => { b.onclick = () => { switchTab(b.dataset.tab); if (b.dataset.tab === "ricette") renderRecipes(); }; });
document.querySelectorAll("[data-goto]").forEach(b => { b.onclick = () => switchTab(b.dataset.goto); });
document.querySelectorAll("[data-close]").forEach(b => { b.onclick = () => closeModal(b.dataset.close); });
document.getElementById("btnPrev7").onclick = () => { viewStartDate.setDate(viewStartDate.getDate() - 7); renderGantt(); };
document.getElementById("btnNext7").onclick = () => { viewStartDate.setDate(viewStartDate.getDate() + 7); renderGantt(); };
document.getElementById("btnToday").onclick = () => { viewStartDate = new Date(); viewStartDate.setDate(viewStartDate.getDate() - 4); renderGantt(); };
document.getElementById("btnNewBatch").onclick = () => openBatchModal();
document.getElementById("btnAddNewBeer").onclick = addNewBeerOption;
document.getElementById("btnSaveBatch").onclick = saveBatch;
document.getElementById("btnDeleteBatch").onclick = deleteBatch;
document.getElementById("btnConfirmPackaging").onclick = confirmPackaging;
document.getElementById("batchStart").onchange = updateBatchDayCounters;
document.getElementById("trBtChecked").onchange = updateBatchDayCounters;
document.getElementById("trBtDate").onchange = updateBatchDayCounters;
PACK_SPECS.forEach(p => { document.getElementById(p.check).onchange = updatePackagingLiters; document.getElementById(p.qty).oninput = updatePackagingLiters; });
document.getElementById("btnOpenFinished").onclick = () => openModal("finishedModal");
document.getElementById("btnSaveFinished").onclick = saveFinished;
document.getElementById("btnAdjustEmpty").onclick = adjustEmptyStock;
document.getElementById("btnAddKeg").onclick = addClientKeg;
document.getElementById("btnOpenRaw").onclick = () => openModal("rawModal");
document.addEventListener("click", function(e) {
  if (e.target && e.target.id === "btnOpenRaw") openModal("rawModal");
  if (e.target && e.target.id === "btnSaveRaw") saveRaw();
});
document.getElementById("btnOpenOrder").onclick = () => openModal("orderModal");
document.getElementById("btnDashNewOrder").onclick = () => openModal("orderModal");
document.getElementById("btnSaveOrder").onclick = saveOrder;
document.getElementById("btnBackup").onclick = exportBackup;
document.getElementById("recBeerSelect").onchange = renderRecipes;
document.getElementById("btnAddRecipe").onclick = addRecipeBeer;
document.getElementById("btnSaveRecipe").onclick = saveCurrentRecipe;
document.getElementById("supBeerSelect").onchange = e => loadRecipeIntoSupplierOrder(e.target.value);

loadFromCloud();
  setTimeout(renderRecipes, 300);
}
initApp();
