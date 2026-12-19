const SUPABASE_URL = "https://tpvmxnlkzndysvewebxk.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRwdm14bmxrem5keXN2ZXdlYnhrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NzcxNzEsImV4cCI6MjExMzI1MzE3MX0.I-y111Ss3RL2Bc1kUvR8rHaLKVAFvoOdscPv06uiJXc";
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const TANKS = [
  { id: "FV1", name: "FV 1", cap: "14 HL" },
  { id: "FV2", name: "FV 2", cap: "14 HL" },
  { id: "FV3", name: "FV 3", cap: "14 HL" },
  { id: "FV4", name: "FV 4", cap: "7 HL" },
  { id: "FV5", name: "FV 5", cap: "14 HL" },
  { id: "FV6", name: "FV 6", cap: "14 HL" },
  { id: "BT1", name: "BT", cap: "12,5 HL" }
];

const BEERS = [
  { line: "TSUNAMI", name: "MELLON", color: "#0284c7" },
  { line: "TSUNAMI", name: "SAXON", color: "#0369a1" },
  { line: "TSUNAMI", name: "MAGDA", color: "#0d9488" },
  { line: "TSUNAMI", name: "HOPPY FISH", color: "#059669" },
  { line: "TSUNAMI", name: "FUORIPISTA", color: "#2563eb" },
  { line: "TSUNAMI", name: "ZIPA", color: "#4f46e5" },
  { line: "TSUNAMI", name: "BELZIBU", color: "#7c3aed" },
  { line: "TSUNAMI", name: "AUREA", color: "#d97706" },
  { line: "TSUNAMI", name: "TOCCASANA", color: "#16a34a" },
  { line: "FLAME", name: "BINKY", color: "#dc2626" },
  { line: "FLAME", name: "BOKK", color: "#b91c1c" },
  { line: "FLAME", name: "DOLCEFARNIENTE", color: "#ea580c" },
  { line: "FLAME", name: "SPACCACUORI", color: "#e11d48" },
  { line: "FLAME", name: "STO RAZZO", color: "#c026d3" },
  { line: "FLAME", name: "GUAPITA", color: "#db2777" },
  { line: "FLAME", name: "MALEDUCATA", color: "#9333ea" }
];

const FORMATS = [
  "Bottiglie 33 cl (Cartone)",
  "Bottiglie 75 cl (Cartone)",
  "Lattine 33 cl (Vassoio)",
  "Fusto PET 20 L",
  "Fusto PET 24 L",
  "Fusto Acciaio 15 L",
  "Fusto Acciaio 20 L",
  "Fusto Acciaio 25 L",
  "Fusto Acciaio 30 L"
];

let appState = {
  batches: [],
  finished: [],
  emptyStock: {
    "Fusti Acciaio 30L": 20,
    "Fusti Acciaio 25L": 15,
    "Fusti Acciaio 20L": 25,
    "Fusti Acciaio 15L": 10,
    "Fusti PET 24L": 40,
    "Fusti PET 20L": 40
  },
  clientKegs: [],
  rawMaterials: [
    { id: "r1", cat: "Malto", name: "Malto Pilsner (kg)", qty: 500, min: 150 }
  ],
  orders: []
};

let viewStartDate = new Date();
viewStartDate.setDate(viewStartDate.getDate() - 4);

function el(tag, cls, txt) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (txt !== undefined) node.textContent = txt;
  return node;
}

function setBadge(text, state) {
  const badge = document.getElementById("syncStatus");
  badge.textContent = text;
  badge.className = "badge" + (state ? " " + state : "");
}

async function loadFromCloud() {
  try {
    const { data, error } = await sb
      .from("dati_birrificio")
      .select("contenuto")
      .eq("id", "tsunami_main")
      .maybeSingle();

    if (error) throw error;

    if (data && data.contenuto) {
      appState = { ...appState, ...data.contenuto };
      setBadge("● Cloud Sincronizzato", "ok");
    } else {
      appState.batches = [{
        id: "b1",
        beer: "TSUNAMI - MELLON",
        tank: "FV1",
        lot: "L01",
        start: new Date().toISOString().split("T")[0],
        days: 14,
        vol: 14,
        status: "Fermentazione",
        notes: ""
      }];
      await saveToCloud();
    }
  } catch (err) {
    setBadge("Errore DB", "err");
  }
  renderAll();
}

async function saveToCloud() {
  setBadge("Salvataggio...", "");
  try {
    const { error } = await sb
      .from("dati_birrificio")
      .upsert({ id: "tsunami_main", contenuto: appState });
    if (error) throw error;
    setBadge("● Cloud Sincronizzato", "ok");
  } catch (err) {
    setBadge("Errore Salvataggio", "err");
  }
}

function switchTab(tab) {
  document.querySelectorAll(".tab-section").forEach(s => s.classList.add("hidden"));
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("sec-" + tab).classList.remove("hidden");
  document.querySelector('[data-tab="' + tab + '"]').classList.add("active");
}

function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModal(id) { document.getElementById(id).classList.add("hidden"); }

function renderAll() {
  renderDashboard();
  renderGantt();
  renderFinished();
  renderEmpties();
  renderRaw();
  renderOrders();
}

function renderDashboard() {
  const kpiBox = document.getElementById("kpiGrid");
  kpiBox.innerHTML = "";

  const totalHL = appState.batches.reduce((sum, b) => sum + Number(b.vol || 0), 0);
  const pendingOrders = appState.orders.filter(o => !o.done).length;
  const outKegs = appState.clientKegs.reduce((sum, k) => sum + Number(k.qty || 0), 0);
  const lowRaw = appState.rawMaterials.filter(r => r.qty <= r.min).length;

  const kpis = [
    { title: "Birra in Cantina", val: totalHL + " HL", sub: appState.batches.length + " cotte attive" },
    { title: "Ordini in Corso", val: pendingOrders, sub: "Da consegnare" },
    { title: "Fusti Acciaio Fuori", val: outKegs + " pz", sub: "Presso clienti" },
    { title: "Allarmi Scorta", val: lowRaw, sub: "Materie prime sotto soglia" }
  ];

  kpis.forEach(k => {
    const card = el("div", "kpi-card");
    card.append(el("div", "kpi-title", k.title), el("div", "kpi-val", k.val), el("div", "kpi-sub", k.sub));
    kpiBox.appendChild(card);
  });

  const tanksBox = document.getElementById("dashTanks");
  tanksBox.innerHTML = "";
  TANKS.forEach(t => {
    const b = appState.batches.find(x => x.tank === t.id);
    const row = el("div", "row-item");
    const left = el("div", "");
    left.append(el("strong", "", t.name + " "), el("span", "muted", "(" + t.cap + ")"));
    const right = el("span", b ? "" : "muted", b ? b.beer + " • " + b.status : "Libero");
    if (b) right.style.fontWeight = "700";
    row.append(left, right);
    tanksBox.appendChild(row);
  });

  const ordBox = document.getElementById("dashOrders");
  ordBox.innerHTML = "";
  const openOrders = appState.orders.filter(o => !o.done).slice(0, 5);
  if (!openOrders.length) {
    ordBox.appendChild(el("p", "muted", "Nessun ordine in sospeso."));
  } else {
    openOrders.forEach(o => {
      const row = el("div", "row-item");
      row.append(el("strong", "", o.client), el("span", "", o.qty + "x " + o.beer + " (" + o.format + ")"));
      ordBox.appendChild(row);
    });
  }
}

function renderGantt() {
  const container = document.getElementById("ganttContainer");
  container.innerHTML = "";

  const dates = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(viewStartDate);
    d.setDate(d.getDate() + i);
    return d;
  });
  const todayIso = new Date().toISOString().split("T")[0];

  const head = el("div", "gantt g-head");
  head.appendChild(el("div", "g-tank", "Serbatoio"));
  dates.forEach(d => {
    const iso = d.toISOString().split("T")[0];
    head.appendChild(el("div", "g-cell" + (iso === todayIso ? " g-today" : ""), d.getDate() + "/" + (d.getMonth() + 1)));
  });
  container.appendChild(head);

  TANKS.forEach(t => {
    const row = el("div", "gantt g-row");
    const tankCell = el("div", "g-tank", t.name);
    tankCell.appendChild(el("small", "", t.cap));
    row.appendChild(tankCell);

    dates.forEach(d => {
      const iso = d.toISOString().split("T")[0];
      const slot = el("div", "g-slot");
      slot.onclick = () => openBatchModal(null, t.id, iso);
      row.appendChild(slot);
    });

    appState.batches.filter(b => b.tank === t.id).forEach(b => {
      const bStart = new Date(b.start + "T00:00:00");
      const vStart = new Date(dates[0].toISOString().split("T")[0] + "T00:00:00");
      const diff = Math.round((bStart - vStart) / 86400000);
      const startCol = Math.max(0, diff);
      const endCol = Math.min(28, diff + Number(b.days));

      if (endCol > 0 && startCol < 28) {
        const beerInfo = BEERS.find(x => (x.line + " - " + x.name) === b.beer) || { color: "#0284c7" };
        const bar = el("div", "g-bar", b.beer + " (" + b.vol + " HL)");
        bar.style.left = "calc(125px + (100% - 125px) * " + (startCol / 28) + ")";
        bar.style.width = "calc((100% - 125px) * " + ((endCol - startCol) / 28) + ")";
        bar.style.background = beerInfo.color;
        bar.onclick = ev => { ev.stopPropagation(); openBatchModal(b.id); };
        row.appendChild(bar);
      }
    });

    container.appendChild(row);
  });

  const cardsBox = document.getElementById("batchCards");
  cardsBox.innerHTML = "";
  appState.batches.forEach(b => {
    const card = el("div", "batch-card");
    card.onclick = () => openBatchModal(b.id);
    const top = el("div", "card-head");
    top.style.marginBottom = "4px";
    top.append(el("strong", "", b.beer), el("span", "badge ok", b.tank));
    const sub = el("div", "muted", "Dal " + b.start + " (" + b.days + " gg) • " + b.vol + " HL • " + b.status);
    card.append(top, sub);
    cardsBox.appendChild(card);
  });
}

function openBatchModal(id = null, tank = "FV1", dateStr = null) {
  openModal("batchModal");
  const delBtn = document.getElementById("btnDeleteBatch");
  if (id) {
    const b = appState.batches.find(x => x.id === id);
    document.getElementById("batchModalTitle").textContent = "Modifica Cotta";
    document.getElementById("batchId").value = b.id;
    document.getElementById("batchBeer").value = b.beer;
    document.getElementById("batchTank").value = b.tank;
    document.getElementById("batchLot").value = b.lot || "";
    document.getElementById("batchStart").value = b.start;
    document.getElementById("batchDays").value = b.days;
    document.getElementById("batchVol").value = b.vol;
    document.getElementById("batchStatus").value = b.status;
    document.getElementById("batchNotes").value = b.notes || "";
    delBtn.classList.remove("hidden");
  } else {
    document.getElementById("batchModalTitle").textContent = "Nuova Cotta";
    document.getElementById("batchId").value = "";
    document.getElementById("batchTank").value = tank;
    document.getElementById("batchStart").value = dateStr || new Date().toISOString().split("T")[0];
    document.getElementById("batchDays").value = 14;
    document.getElementById("batchVol").value = tank === "FV4" ? 7 : 14;
    document.getElementById("batchLot").value = "";
    document.getElementById("batchNotes").value = "";
    delBtn.classList.add("hidden");
  }
}

async function saveBatch() {
  const id = document.getElementById("batchId").value;
  const item = {
    id: id || "b" + Date.now(),
    beer: document.getElementById("batchBeer").value,
    tank: document.getElementById("batchTank").value,
    lot: document.getElementById("batchLot").value,
    start: document.getElementById("batchStart").value,
    days: Number(document.getElementById("batchDays").value),
    vol: Number(document.getElementById("batchVol").value),
    status: document.getElementById("batchStatus").value,
    notes: document.getElementById("batchNotes").value
  };
  if (id) {
    const idx = appState.batches.findIndex(x => x.id === id);
    appState.batches[idx] = item;
  } else {
    appState.batches.push(item);
  }
  closeModal("batchModal");
  renderAll();
  await saveToCloud();
}

async function deleteBatch() {
  const id = document.getElementById("batchId").value;
  appState.batches = appState.batches.filter(x => x.id !== id);
  closeModal("batchModal");
  renderAll();
  await saveToCloud();
}

function renderFinished() {
  const box = document.getElementById("finishedList");
  box.innerHTML = "";
  if (!appState.finished.length) {
    box.appendChild(el("p", "muted", "Nessun prodotto finito a magazzino."));
    return;
  }
  appState.finished.forEach((item, i) => {
    const row = el("div", "row-item");
    const left = el("div", "");
    left.append(el("strong", "", item.beer), el("span", "muted", " — " + item.format));
    const right = el("div", "btn-group");
    const bMinus = el("button", "btn btn-light btn-sm", "-1");
    bMinus.onclick = () => updateFinished(i, -1);
    const bPlus = el("button", "btn btn-light btn-sm", "+1");
    bPlus.onclick = () => updateFinished(i, 1);
    right.append(el("strong", "", item.qty + " pz"), bMinus, bPlus);
    row.append(left, right);
    box.appendChild(row);
  });
}

async function saveFinished() {
  const beer = document.getElementById("finBeer").value;
  const format = document.getElementById("finFormat").value;
  const qty = Number(document.getElementById("finQty").value);
  const existing = appState.finished.find(x => x.beer === beer && x.format === format);
  if (existing) existing.qty += qty;
  else appState.finished.push({ beer, format, qty });
  closeModal("finishedModal");
  renderFinished();
  await saveToCloud();
}

async function updateFinished(i, delta) {
  appState.finished[i].qty = Math.max(0, appState.finished[i].qty + delta);
  if (appState.finished[i].qty === 0) appState.finished.splice(i, 1);
  renderFinished();
  await saveToCloud();
}

function renderEmpties() {
  const emptyBox = document.getElementById("emptyStockList");
  emptyBox.innerHTML = "";
  Object.entries(appState.emptyStock).forEach(([k, v]) => {
    const row = el("div", "row-item");
    row.append(el("span", "", k), el("strong", "", v + " pz"));
    emptyBox.appendChild(row);
  });

  const clientBox = document.getElementById("clientKegsList");
  clientBox.innerHTML = "";
  if (!appState.clientKegs.length) {
    clientBox.appendChild(el("p", "muted", "Nessun fusto acciaio presso clienti."));
    return;
  }
  appState.clientKegs.forEach((k, i) => {
    const row = el("div", "row-item row-amber");
    const btn = el("button", "btn btn-green btn-sm", "Rientrato");
    btn.onclick = () => returnClientKeg(i);
    row.append(el("span", "", k.client + " — " + k.format + " (" + k.qty + " fusti)"), btn);
    clientBox.appendChild(row);
  });
}

async function adjustEmptyStock() {
  const type = document.getElementById("newEmptyType").value;
  const qty = Number(document.getElementById("newEmptyQty").value);
  if (!qty) return;
  appState.emptyStock[type] = Math.max(0, (appState.emptyStock[type] || 0) + qty);
  document.getElementById("newEmptyQty").value = "";
  renderEmpties();
  await saveToCloud();
}

async function addClientKeg() {
  const client = document.getElementById("kegClientName").value.trim();
  const format = document.getElementById("kegClientFormat").value;
  const qty = Number(document.getElementById("kegClientQty").value);
  if (!client || !qty) return;
  appState.clientKegs.push({ client, format, qty });
  document.getElementById("kegClientName").value = "";
  document.getElementById("kegClientQty").value = "";
  renderAll();
  await saveToCloud();
}

async function returnClientKeg(i) {
  const k = appState.clientKegs[i];
  const key = "Fusti " + k.format;
  appState.emptyStock[key] = (appState.emptyStock[key] || 0) + k.qty;
  appState.clientKegs.splice(i, 1);
  renderAll();
  await saveToCloud();
}

function renderRaw() {
  const box = document.getElementById("rawList");
  box.innerHTML = "";
  appState.rawMaterials.forEach((r, i) => {
    const low = r.qty <= r.min;
    const row = el("div", "row-item" + (low ? " row-low" : ""));
    const left = el("div", "");
    left.append(el("strong", "", r.name), el("span", "muted", " (" + r.cat + ")"));
    const right = el("div", "btn-group");
    const bMinus = el("button", "btn btn-light btn-sm", "-1");
    bMinus.onclick = () => adjustRaw(i, -1);
    const bPlus = el("button", "btn btn-light btn-sm", "+1");
    bPlus.onclick = () => adjustRaw(i, 1);
    right.append(el("strong", "", String(r.qty)), bMinus, bPlus);
    row.append(left, right);
    box.appendChild(row);
  });
}

async function saveRaw() {
  const name = document.getElementById("rawName").value.trim();
  if (!name) return;
  appState.rawMaterials.push({
    id: "r" + Date.now(),
    cat: document.getElementById("rawCat").value,
    name,
    qty: Number(document.getElementById("rawQty").value),
    min: Number(document.getElementById("rawMin").value)
  });
  closeModal("rawModal");
  renderAll();
  await saveToCloud();
}

async function adjustRaw(i, delta) {
  appState.rawMaterials[i].qty = Math.max(0, appState.rawMaterials[i].qty + delta);
  renderAll();
  await saveToCloud();
}

function renderOrders() {
  const box = document.getElementById("ordersList");
  box.innerHTML = "";
  if (!appState.orders.length) {
    box.appendChild(el("p", "muted", "Nessun ordine registrato."));
    return;
  }
  appState.orders.forEach((o, i) => {
    const row = el("div", "row-item");
    if (o.done) row.style.opacity = "0.55";
    const left = el("div", "");
    left.append(el("strong", "", o.client), el("div", "muted", o.qty + "x " + o.beer + " — " + o.format));
    const right = el("div", "btn-group");
    if (!o.done) {
      const doneBtn = el("button", "btn btn-green btn-sm", "Consegnato");
      doneBtn.onclick = () => completeOrder(i);
      right.appendChild(doneBtn);
    } else {
      right.appendChild(el("span", "badge ok", "✓ Consegnato"));
    }
    const delBtn = el("button", "btn btn-danger btn-sm", "Elimina");
    delBtn.onclick = () => deleteOrder(i);
    right.appendChild(delBtn);
    row.append(left, right);
    box.appendChild(row);
  });
}

async function saveOrder() {
  const client = document.getElementById("ordClient").value.trim();
  if (!client) return;
  appState.orders.unshift({
    client,
    beer: document.getElementById("ordBeer").value,
    format: document.getElementById("ordFormat").value,
    qty: Number(document.getElementById("ordQty").value),
    notes: document.getElementById("ordNotes").value,
    done: false
  });
  closeModal("orderModal");
  renderAll();
  await saveToCloud();
}

async function completeOrder(i) {
  const o = appState.orders[i];
  o.done = true;
  const fin = appState.finished.find(x => x.beer === o.beer && x.format === o.format);
  if (fin) fin.qty = Math.max(0, fin.qty - o.qty);
  if (o.format.includes("Fusto Acciaio")) {
    appState.clientKegs.push({
      client: o.client,
      format: o.format.replace("Fusto ", "").replace(" L", "L"),
      qty: o.qty
    });
  }
  renderAll();
  await saveToCloud();
}

async function deleteOrder(i) {
  appState.orders.splice(i, 1);
  renderAll();
  await saveToCloud();
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "backup-birrificio-tsunami.json";
  a.click();
}

function initApp() {
  ["batchBeer", "finBeer", "ordBeer"].forEach(id => {
    const sel = document.getElementById(id);
    BEERS.forEach(b => {
      const opt = el("option", "", "[" + b.line + "] " + b.name);
      opt.value = b.line + " - " + b.name;
      sel.appendChild(opt);
    });
  });

  const tankSel = document.getElementById("batchTank");
  TANKS.forEach(t => {
    const opt = el("option", "", t.name + " (" + t.cap + ")");
    opt.value = t.id;
    tankSel.appendChild(opt);
  });

  ["finFormat", "ordFormat"].forEach(id => {
    const sel = document.getElementById(id);
    FORMATS.forEach(f => {
      const opt = el("option", "", f);
      opt.value = f;
      sel.appendChild(opt);
    });
  });

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });
  document.querySelectorAll("[data-goto]").forEach(btn => {
    btn.onclick = () => switchTab(btn.dataset.goto);
  });
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.onclick = () => closeModal(btn.dataset.close);
  });

  document.getElementById("btnPrev7").onclick = () => { viewStartDate.setDate(viewStartDate.getDate() - 7); renderGantt(); };
  document.getElementById("btnNext7").onclick = () => { viewStartDate.setDate(viewStartDate.getDate() + 7); renderGantt(); };
  document.getElementById("btnToday").onclick = () => { viewStartDate = new Date(); viewStartDate.setDate(viewStartDate.getDate() - 4); renderGantt(); };

  document.getElementById("btnNewBatch").onclick = () => openBatchModal();
  document.getElementById("btnSaveBatch").onclick = saveBatch;
  document.getElementById("btnDeleteBatch").onclick = deleteBatch;

  document.getElementById("btnOpenFinished").onclick = () => openModal("finishedModal");
  document.getElementById("btnSaveFinished").onclick = saveFinished;

  document.getElementById("btnAdjustEmpty").onclick = adjustEmptyStock;
  document.getElementById("btnAddKeg").onclick = addClientKeg;

  document.getElementById("btnOpenRaw").onclick = () => openModal("rawModal");
  document.getElementById("btnSaveRaw").onclick = saveRaw;

  document.getElementById("btnOpenOrder").onclick = () => openModal("orderModal");
  document.getElementById("btnDashNewOrder").onclick = () => openModal("orderModal");
  document.getElementById("btnSaveOrder").onclick = saveOrder;

  document.getElementById("btnBackup").onclick = exportBackup;

  loadFromCloud();
}

initApp();

