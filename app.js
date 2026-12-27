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
const RAW_MAIN_CATS = ["Malto", "Luppolo", "Lievito", "Coadiuvanti"];
const MALT_SUBCAT_ORDER = ["Pilsner", "Pale", "Munich", "Vienna", "Caramello / Crystal", "Fiocchi / Cereali", "Tostati", "Altro"];
const SUBSTITUTABLE_MALT_SUBCATS = ["Pilsner", "Pale", "Munich", "Vienna"];

let appState = { beers:[...DEFAULT_BEERS], recipes:{}, supplierOrders: new Array(), purchaseCart: { id:"cart_main", status:"draft", locked:false, createdAt:"", receivedAt:"", sourceOrderIds:[], substitutions:[], items:[] }, batches:[], finished:[], emptyStock:{"Fusti Acciaio 30L":20,"Fusti Acciaio 25L":15,"Fusti Acciaio 20L":25,"Fusti Acciaio 15L":10,"Fusti PET 24L":40,"Fusti PET 20L":40}, clientKegs:[], clients:[], packagingStock:{"Bottiglie 33 cl":0,"Bottiglie 75 cl":0,"Lattina 33 cl":0,"Fusti PET 20 L":0,"Fusti PET 24 L":0,"Tappi":0,"Etichette":0}, rawMaterials:[{id:"r1",cat:"Malto",subcat:"Pilsner",name:"Malto Pilsner (kg)",qty:500}], orders:[] };
let selectedSupOrderIds = new Array();
let viewStartDate = new Date(); viewStartDate.setDate(viewStartDate.getDate() - 4);
let supBaseRecipeSnapshot = null;
let openCartSubstituteRowIdx = null;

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
  if (t === "materie") renderRaw();
  if (t === "ricette") renderRecipes();
  if (t === "ordini-fornitori") renderSupplierOrders();
  if (t === "carrello") renderCartSection();
  if (t === "dashboard" || t === "panoramica") renderDashboard();
}

function inferMaltSubcat(name) {
  const n = String(name || "").toLowerCase();
  if (n.includes("fiocc") || n.includes("avena") || n.includes("oat") || n.includes("segale") || n.includes("riso") || n.includes("orzo")) {
    return "Fiocchi / Cereali";
  }
  if (n.includes("pils")) return "Pilsner";
  if (n.includes("pale") || n.includes("maris") || n.includes("golden")) return "Pale";
  if (n.includes("munich")) return "Munich";
  if (n.includes("vienna")) return "Vienna";
  if (n.includes("cara") || n.includes("crystal")) return "Caramello / Crystal";
  if (n.includes("roast") || n.includes("black") || n.includes("chocolate") || n.includes("cioccolato")) return "Tostati";
  return "Altro";
}

function normalizeRawMaterials() {
  if (!Array.isArray(appState.rawMaterials)) appState.rawMaterials = [];
  appState.rawMaterials.forEach((r, idx) => {
    if (!r.id) r.id = "r_migr_" + idx + "_" + Date.now();
    const sub = r.subcat && String(r.subcat).trim();
    if (r.cat === "Malto") {
      if (!sub || sub.toLowerCase() === "frumento") {
        r.subcat = inferMaltSubcat(r.name);
      } else {
        r.subcat = sub;
      }
    } else {
      r.subcat = sub || "";
    }
  });
}

function normalizePurchaseCart() {
  if (!appState.purchaseCart || typeof appState.purchaseCart !== "object") {
    appState.purchaseCart = { id: "cart_main", status: "draft", locked: false, createdAt: "", receivedAt: "", sourceOrderIds: [], substitutions: [], items: [] };
  }
  if (!Array.isArray(appState.purchaseCart.items)) appState.purchaseCart.items = [];
  if (!Array.isArray(appState.purchaseCart.sourceOrderIds)) appState.purchaseCart.sourceOrderIds = [];
  if (!Array.isArray(appState.purchaseCart.substitutions)) appState.purchaseCart.substitutions = [];
}

async function loadFromCloud() {
  try {
    const { data, error } = await sb.from("dati_birrificio").select("contenuto").eq("id", "tsunami_main").maybeSingle();
    if (error) throw error;
    if (data && data.contenuto) {
      appState = { ...appState, ...data.contenuto };
      if (!appState.beers || !appState.beers.length) appState.beers = [...DEFAULT_BEERS];
      if (!appState.recipes) appState.recipes = {};
      if (!Array.isArray(appState.supplierOrders)) appState.supplierOrders = [];
      selectedSupOrderIds = [];
      if (!Array.isArray(appState.clients)) appState.clients = [];
      if (!Array.isArray(appState.clientKegs)) appState.clientKegs = [];
      normalizeRawMaterials();
      normalizePurchaseCart();
      setBadge("● Cloud Sincronizzato", "ok");
    } else {
      appState.batches = [{id:"b1",beer:"TSUNAMI - MELLON",tank:"FV1",lot:"L01",start:new Date().toISOString().split("T")[0],vol:1400,status:"Fermentazione",notes:""}];
      normalizeRawMaterials();
      normalizePurchaseCart();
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

function renderAll() { renderDashboard(); renderGantt(); renderFinished(); renderEmpties(); renderRaw(); renderRecipes(); renderSupplierOrders(); renderCartSection(); renderOrders(); }

function getSupplierOrderStatusInfo() {
  const orders = Array.isArray(appState.supplierOrders) ? appState.supplierOrders : [];
  const activeOrders = orders.filter(o => !o.archived && !o.produced);

  // Stato di default quando non ci sono ordini attivi o tutte le cotte sono completate
  if (!activeOrders.length) {
    return { text: "IN ATTESA DI NUOVO ORDINE", color: "#dc2626", sub: orders.length ? "Tutte le cotte completate" : "Nessun ordine attivo" };
  }

  const hasSent = activeOrders.some(o => o.sent && !o.received);
  const hasReceived = activeOrders.some(o => o.received);
  const hasPrepared = activeOrders.some(o => !o.sent && !o.received);

  if (hasPrepared) {
    return { text: "ORDINE PREPARATO", color: "#eab308", sub: "Da inviare al fornitore" };
  }
  if (hasSent) {
    return { text: "ORDINE INVIATO", color: "#2563eb", sub: "In attesa di consegna" };
  }
  if (hasReceived) {
    return { text: "ORDINE RICEVUTO", color: "#16a34a", sub: "Pronto per la produzione" };
  }
  return { text: "IN ATTESA DI NUOVO ORDINE", color: "#dc2626", sub: "Nessun ordine attivo" };
}

function getDefaultPackagingStock() {
  return {
    "Bottiglie 33 cl": 0,
    "Bottiglie 75 cl": 0,
    "Lattina 33 cl": 0,
    "Fusti PET 20 L": 0,
    "Fusti PET 24 L": 0,
    "Tappi": 0,
    "Etichette": 0
  };
}

function ensurePackagingStock() {
  if (!appState.packagingStock || typeof appState.packagingStock !== "object") {
    appState.packagingStock = getDefaultPackagingStock();
  }
  const defaults = getDefaultPackagingStock();
  Object.keys(defaults).forEach(k => {
    if (appState.packagingStock[k] === undefined || appState.packagingStock[k] === null) {
      appState.packagingStock[k] = 0;
    }
  });
}

const TSUNAMI_LOGO_URL = "./logo%20Tsunami%20-%20compresso.png";

function replaceHeaderBeerIconWithLogo() {
  const hdr = document.querySelector("header") || document.querySelector(".topbar") || document.body;
  if (!hdr) return;
  const targets = hdr.querySelectorAll("img, svg, span, div");
  for (const node of targets) {
    if (node.id === "tsunamiHeaderLogo") return;
    const txt = (node.textContent || "").trim();
    if (node.children.length === 0 && (txt === "🍺" || txt.includes("🍺"))) {
      const img = document.createElement("img");
      img.id = "tsunamiHeaderLogo";
      img.src = TSUNAMI_LOGO_URL;
      img.alt = "Logo Birrificio Tsunami";
      img.style.width = "44px";
      img.style.height = "44px";
      img.style.objectFit = "contain";
      img.style.borderRadius = "8px";
      img.style.flexShrink = "0";
      img.onerror = () => {
        if (img.dataset.fallbackApplied) return;
        img.dataset.fallbackApplied = "1";
        img.src = "logo Tsunami - compresso.png";
      };
      node.replaceWith(img);
      return;
    }
  }
}

function renameCantinaTabLabel() {
  const tabBtn = document.querySelector('.tab-btn[data-tab="cantina"]');
  if (tabBtn) tabBtn.textContent = "Cantina";
  // Eventuali altri elementi/titoli con "Cantina & Tini"
  document.querySelectorAll("button, h1, h2, h3, a, span").forEach(node => {
    if (node.children.length === 0 && node.textContent.trim() === "Cantina & Tini") {
      node.textContent = "Cantina";
    }
  });
}

function renderDashboard() {
  replaceHeaderBeerIconWithLogo();
  renameCantinaTabLabel();
  ensurePackagingStock();

  const kpiBox = document.getElementById("kpiGrid");
  if (!kpiBox) return;
  kpiBox.innerHTML = "";

  // Calcola la data del più vecchio ordine inserito e non ancora evaso
  const openOrders = (appState.orders || []).filter(o => !o.done);
  const datedOpen = openOrders
    .map(o => o.date)
    .filter(d => Boolean(d))
    .sort((a, b) => a.localeCompare(b));
  const oldestOpenDate = datedOpen.length ? datedOpen[0] : "";
  const ordSub = openOrders.length
    ? (oldestOpenDate ? "Da consegnare • Più vecchio: " + oldestOpenDate : "Da consegnare")
    : "Nessun ordine in sospeso";

  // Stato ordine fornitore materie prime
  const supStatus = getSupplierOrderStatusInfo();

  const kpis = [
    {
      t: "Birra in Cantina",
      v: appState.batches.reduce((s, b) => s + Number(b.vol || 0), 0) + " L",
      s: appState.batches.length + " cotte attive"
    },
    {
      t: "Ordini in Corso",
      v: openOrders.length,
      s: ordSub
    },
    {
      t: "Fusti Acciaio Fuori",
      v: appState.clientKegs.reduce((s, k) => s + Number(k.qty || 0), 0) + " pz",
      s: "Presso clienti"
    },
    {
      t: "Ordine Materie Prime",
      v: supStatus.text,
      s: supStatus.sub,
      dotColor: supStatus.color
    }
  ];

  kpis.forEach(k => {
    const c = el("div", "kpi-card");
    c.appendChild(el("div", "kpi-title", k.t));
    if (k.dotColor) {
      const valWrap = el("div", "kpi-val");
      valWrap.style.display = "flex";
      valWrap.style.alignItems = "center";
      valWrap.style.gap = "8px";
      valWrap.style.fontSize = "15px";
      const dot = document.createElement("span");
      dot.style.display = "inline-block";
      dot.style.width = "12px";
      dot.style.height = "12px";
      dot.style.borderRadius = "50%";
      dot.style.background = k.dotColor;
      dot.style.flexShrink = "0";
      valWrap.append(dot, el("span", "", k.v));
      c.appendChild(valWrap);
    } else {
      c.appendChild(el("div", "kpi-val", k.v));
    }
    c.appendChild(el("div", "kpi-sub", k.s));
    kpiBox.appendChild(c);
  });

  // Specchietto riepilogativo Cantina e fermentatori
  const tanksBox = document.getElementById("dashTanks");
  if (tanksBox) {
    tanksBox.innerHTML = "";
    TANKS.forEach(t => {
      const b = appState.batches.find(x => x.tank === t.id), r = el("div", "row-item"), l = el("div", "");
      l.append(el("strong", "", t.name + " "), el("span", "muted", "(" + t.cap + ")"));
      const rt = el("span", b ? "" : "muted", b ? b.beer + " (" + b.status + " • " + calcDaysSince(b.start) + " gg)" : "Libero");
      if (b) rt.style.fontWeight = "700"; r.append(l, rt); tanksBox.appendChild(r);
    });
  }

  // Specchietto ordini da consegnare (destra)
  const ordBox = document.getElementById("dashOrders");
  if (ordBox) {
    ordBox.innerHTML = "";
    const open = openOrders.slice(0, 5);
    if (!open.length) ordBox.appendChild(el("p", "muted", "Nessun ordine in sospeso."));
    else open.forEach(o => {
      const r = el("div", "row-item");
      r.append(el("strong", "", o.client + (o.date ? " (" + o.date + ")" : "")), el("span", "", o.qty + "x " + o.beer + " (" + o.format + ")"));
      ordBox.appendChild(r);
    });
  }

  // Nuova sezione in basso nella Panoramica: "Confezionamento"
  const secDash = document.getElementById("sec-dashboard") || (kpiBox && kpiBox.parentElement);
  if (secDash) {
    let packCard = document.getElementById("dashPackagingCard");
    if (!packCard) {
      packCard = el("div", "card mt-3");
      packCard.id = "dashPackagingCard";
      secDash.appendChild(packCard);
    }
    packCard.innerHTML = "";
    const head = el("div", "card-head");
    head.append(
      el("h3", "", "Confezionamento"),
      el("span", "badge ok", "Giacenze materiali")
    );
    packCard.appendChild(head);

    const grid = el("div", "");
    grid.style.display = "grid";
    grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(220px, 1fr))";
    grid.style.gap = "10px";

    const packItems = [
      "Bottiglie 33 cl",
      "Bottiglie 75 cl",
      "Lattina 33 cl",
      "Fusti PET 20 L",
      "Fusti PET 24 L",
      "Tappi",
      "Etichette"
    ];

    packItems.forEach(itemName => {
      const row = el("div", "row-item");
      row.style.margin = "0";
      const lbl = el("div", "");
      lbl.appendChild(el("strong", "", itemName));
      if (itemName === "Etichette") {
        const note = el("div", "muted", "Associazione bobina/FV in arrivo");
        note.style.fontSize = "11px";
        lbl.appendChild(note);
      }

      const inp = el("input", "raw-kg-input");
      inp.type = "number";
      inp.min = "0";
      inp.step = "1";
      inp.style.width = "90px";
      inp.value = Number(appState.packagingStock[itemName] || 0);
      inp.onchange = async () => {
        const v = parseInt(inp.value, 10);
        appState.packagingStock[itemName] = isNaN(v) ? 0 : Math.max(0, v);
        inp.value = appState.packagingStock[itemName];
        await saveToCloud();
      };

      const rt = el("div", "btn-group");
      rt.append(inp, el("span", "muted", "pz"));
      row.append(lbl, rt);
      grid.appendChild(row);
    });

    packCard.appendChild(grid);
  }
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
function deductPackagingStockForKey(packKey, qty) {
  ensurePackagingStock();
  const n = Math.max(0, Number(qty || 0));
  if (!n) return;
  const mapKeyToStock = {
    b33: "Bottiglie 33 cl",
    b75: "Bottiglie 75 cl",
    can: "Lattina 33 cl",
    k20: "Fusti PET 20 L",
    k30: "Fusti PET 24 L"
  };
  const stockName = mapKeyToStock[packKey];
  if (stockName) {
    appState.packagingStock[stockName] = Math.max(0, Number(appState.packagingStock[stockName] || 0) - n);
  }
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
        deductPackagingStockForKey(p.key, e.qty);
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

function buildRawRowElement(r) {
  const row = el("div", "row-item");
  const l = el("div", "");
  l.append(el("strong", "", r.name));

  const rt = el("div", "btn-group");
  const inp = el("input", "raw-kg-input");
  inp.type = "number"; inp.step = "0.01"; inp.min = "0";
  inp.value = Number(r.qty || 0).toFixed(2);
  inp.onchange = async () => {
    const target = appState.rawMaterials.find(x => x.id === r.id);
    if (!target) return;
    const v = parseFloat(String(inp.value).replace(",", "."));
    target.qty = isNaN(v) ? 0 : Math.max(0, v);
    inp.value = target.qty.toFixed(2);
    await saveToCloud();
  };

  const bEdit = el("button", "btn btn-amber btn-sm", "Modifica Elemento");
  bEdit.onclick = () => editRawItem(r.id);
  const bDel = el("button", "btn btn-danger btn-sm", "Cancella elemento");
  bDel.onclick = () => deleteRawItem(r.id);

  rt.append(inp, bEdit, bDel);
  row.append(l, rt);
  return row;
}

function renderRaw() {
  const box = document.getElementById("rawList");
  if (!box) return;
  normalizeRawMaterials();
  box.innerHTML = "";
  if (!appState.rawMaterials.length) { box.appendChild(el("p", "muted", "Nessuna materia prima registrata.")); return; }

  const extraCats = [...new Set(appState.rawMaterials.map(r => r.cat).filter(c => !RAW_MAIN_CATS.includes(c)))]
    .sort((a, b) => a.localeCompare(b, "it", { sensitivity: "base" }));

  [...RAW_MAIN_CATS, ...extraCats].forEach(cat => {
    const items = appState.rawMaterials
      .filter(r => r.cat === cat)
      .sort((a, b) => a.name.localeCompare(b.name, "it", { sensitivity: "base" }));

    const sec = el("div", "card mt-3");
    const head = el("div", "card-head");
    head.append(el("h3", "", cat), el("span", "badge ok", items.length + " voci"));
    sec.appendChild(head);

    if (!items.length) {
      sec.appendChild(el("p", "muted", "Nessuna voce in questa area."));
      box.appendChild(sec);
      return;
    }

    if (cat === "Malto") {
      const grouped = new Map();
      items.forEach(it => {
        const sub = it.subcat || "Altro";
        if (!grouped.has(sub)) grouped.set(sub, []);
        grouped.get(sub).push(it);
      });
      const orderedSubcats = [...grouped.keys()].sort((a, b) => {
        const ia = MALT_SUBCAT_ORDER.indexOf(a);
        const ib = MALT_SUBCAT_ORDER.indexOf(b);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.localeCompare(b, "it", { sensitivity: "base" });
      });
      orderedSubcats.forEach(sub => {
        const subItems = grouped.get(sub);
        const subBox = el("div", "sub-box");
        subBox.style.marginTop = "14px";
        const titleRow = el("div", "box-title");
        titleRow.style.display = "flex";
        titleRow.style.justifyContent = "space-between";
        titleRow.style.alignItems = "center";
        titleRow.append(el("span", "", sub.toUpperCase()), el("span", "muted", subItems.length + " voci"));
        subBox.appendChild(titleRow);
        subItems.forEach(it => subBox.appendChild(buildRawRowElement(it)));
        sec.appendChild(subBox);
      });
    } else {
      items.forEach(it => sec.appendChild(buildRawRowElement(it)));
    }
    box.appendChild(sec);
  });
}

async function saveRaw() {
  const nEl = document.getElementById("rawName"), cEl = document.getElementById("rawCat"), sEl = document.getElementById("rawSubcat"), qEl = document.getElementById("rawQty");
  const n = nEl ? nEl.value.trim() : "";
  if (!n) return;
  const cat = cEl ? cEl.value : "Malto";
  const rawSub = sEl ? sEl.value.trim() : "";
  const subcat = cat === "Malto" ? (rawSub || inferMaltSubcat(n)) : rawSub;
  const q = parseFloat(String(qEl ? qEl.value : "0").replace(",", "."));
  appState.rawMaterials.push({ id: "r" + Date.now(), cat, subcat, name: n, qty: isNaN(q) ? 0 : Math.max(0, q) });
  if (nEl) nEl.value = ""; if (sEl) sEl.value = ""; if (qEl) qEl.value = "0.00";
  closeModal("rawModal"); renderAll(); await saveToCloud();
}

async function editRawItem(id) {
  const it = appState.rawMaterials.find(x => x.id === id);
  if (!it) return;
  const nn = prompt("Modifica nome materia prima:", it.name); if (nn === null || !nn.trim()) return;
  const nc = prompt("Categoria (Malto, Luppolo, Lievito, Coadiuvanti, Imballaggi):", it.cat); if (nc !== null && nc.trim()) it.cat = nc.trim();
  const ns = prompt("Sottocategoria (es. Pilsner, Pale, Munich, Vienna...):", it.subcat || ""); if (ns !== null) it.subcat = ns.trim();
  it.name = nn.trim();
  if (it.cat === "Malto" && !it.subcat) it.subcat = inferMaltSubcat(it.name);
  renderAll(); await saveToCloud();
}

async function deleteRawItem(id) {
  const it = appState.rawMaterials.find(x => x.id === id);
  if (!it) return;
  if (!confirm('Vuoi cancellare definitivamente "' + it.name + '" dalle Materie Prime?')) return;
  appState.rawMaterials = appState.rawMaterials.filter(x => x.id !== id);
  renderAll(); await saveToCloud();
}

const formatRawOptionLabel = (m) => {
  const q = Number(m.qty || 0);
  return `${m.name} — (${q.toFixed(2)} kg disp.)`;
};

function buildRecipeRows(containerId, count, categoryName, savedItems) {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.innerHTML = "";

  const list = Array.isArray(savedItems) ? savedItems : new Array();
  const options = appState.rawMaterials
    .filter(r => r.cat === categoryName)
    .sort((a, b) => a.name.localeCompare(b.name, "it", { sensitivity: "base" }));

  for (let i = 0; i < count; i++) {
    const row = el("div", "rec-row");
    const num = el("span", "rec-num", String(i + 1));
    const sel = el("select", "rec-ing-sel");

    const defOpt = el("option", "", "-- Seleziona " + categoryName + " --");
    defOpt.value = "";
    sel.appendChild(defOpt);

    if (categoryName === "Malto") {
      const grouped = new Map();
      options.forEach(m => {
        const sub = m.subcat || "Altro";
        if (!grouped.has(sub)) grouped.set(sub, []);
        grouped.get(sub).push(m);
      });

      const orderedSubcats = [...grouped.keys()].sort((a, b) => {
        const ia = MALT_SUBCAT_ORDER.indexOf(a);
        const ib = MALT_SUBCAT_ORDER.indexOf(b);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.localeCompare(b, "it", { sensitivity: "base" });
      });

      orderedSubcats.forEach(sub => {
        const og = document.createElement("optgroup");
        og.label = sub.toUpperCase();
        grouped.get(sub).forEach(m => {
          const opt = el("option", "", formatRawOptionLabel(m));
          opt.value = m.name;
          og.appendChild(opt);
        });
        sel.appendChild(og);
      });
    } else {
      options.forEach(m => {
        const opt = el("option", "", formatRawOptionLabel(m));
        opt.value = m.name;
        sel.appendChild(opt);
      });
    }

    const saved = (list.length > i && list[i]) ? list[i] : { name: "", qty: "" };
    if (saved.name && !options.some(m => m.name === saved.name)) {
      const ex = el("option", "", saved.name);
      ex.value = saved.name;
      sel.appendChild(ex);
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

function getSelectedBatchMultiplier() {
  const checked = document.querySelector('input[name="modalitaCotta"]:checked');
  return checked && Number(checked.value) === 2 ? 2 : 1;
}

function setSelectedBatchMultiplier(multiplier) {
  const val = Number(multiplier) === 2 ? "2" : "1";
  const radio = document.querySelector(`input[name="modalitaCotta"][value="${val}"]`);
  if (radio) radio.checked = true;
}

function cloneRecipeIngredients(rec) {
  const src = rec || {};
  const mapList = arr => (Array.isArray(arr) ? arr : []).map(it => ({
    name: it?.name || "",
    qty: it?.qty === "" || it?.qty === undefined || it?.qty === null ? "" : Number(it.qty)
  }));
  return {
    malts: mapList(src.malts),
    hops: mapList(src.hops),
    yeasts: mapList(src.yeasts),
    others: mapList(src.others)
  };
}

function applyMultiplierToSnapshot(snapshot, multiplier) {
  const mult = Number(multiplier) === 2 ? 2 : 1;
  const scaleList = arr => (Array.isArray(arr) ? arr : []).map(it => {
    if (!it || !it.name || it.qty === "" || Number.isNaN(Number(it.qty))) {
      return { name: it?.name || "", qty: it?.qty ?? "" };
    }
    return { name: it.name, qty: Number((Number(it.qty) * mult).toFixed(3)) };
  });
  buildRecipeRows("supMaltsList", 12, "Malto", scaleList(snapshot.malts));
  buildRecipeRows("supHopsList", 10, "Luppolo", scaleList(snapshot.hops));
  buildRecipeRows("supYeastsList", 2, "Lievito", scaleList(snapshot.yeasts));
  buildRecipeRows("supOthersList", 5, "Coadiuvanti", scaleList(snapshot.others));
}

function loadRecipeIntoSupplierOrder(beerKey) {
  const rec = (appState.recipes && appState.recipes[beerKey]) || { malts: [], hops: [], yeasts: [], others: [] };
  supBaseRecipeSnapshot = cloneRecipeIngredients(rec);
  applyMultiplierToSnapshot(supBaseRecipeSnapshot, getSelectedBatchMultiplier());
}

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
  if (!editIdEl || !editIdEl.value) loadRecipeIntoSupplierOrder(sel.value);
  renderSupplierHistory();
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
  const src = ord.items || ord;
  pushCat(src.malts, "Malto");
  pushCat(src.hops, "Luppolo");
  pushCat(src.yeasts, "Lievito");
  pushCat(src.others, "Coadiuvanti");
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
    return { name: entry.name, cat: stockItem ? stockItem.cat : entry.cat, needed: entry.needed, available, missing };
  });
}

function applyOrderStockDelta(itemsList, direction, orderRecord = null) {
  if (!Array.isArray(itemsList)) return {};
  const unappliedByName = {};
  const isDeduct = Number(direction) < 0;

  itemsList.forEach(it => {
    const stockItem = appState.rawMaterials.find(r => r.name === it.name);
    if (!stockItem) return;
    const qty = Number(it.qty || 0);
    if (qty <= 0) return;

    const current = Number(stockItem.qty || 0);
    if (isDeduct) {
      const rawNext = current - qty;
      if (rawNext < 0) {
        const shortfall = Number(Math.abs(rawNext).toFixed(3));
        stockItem.qty = 0;
        unappliedByName[it.name] = Number(((unappliedByName[it.name] || 0) + shortfall).toFixed(3));
      } else {
        stockItem.qty = Number(rawNext.toFixed(3));
      }
    } else {
      const savedShortfall = orderRecord && orderRecord.unappliedShortage
        ? Number(orderRecord.unappliedShortage[it.name] || 0)
        : 0;
      const restoreQty = Math.max(0, Number((qty - savedShortfall).toFixed(3)));
      stockItem.qty = Number((current + restoreQty).toFixed(3));
    }
  });

  return unappliedByName;
}

async function saveSupplierOrder() {
  const beerKey = document.getElementById("supBeerSelect")?.value;
  if (!beerKey) return;
  const lotEl = document.getElementById("supLot");
  const editEl = document.getElementById("supEditOrderId");
  const lotVal = lotEl ? lotEl.value.trim() : "";
  const editId = editEl ? editEl.value : "";
  const multiplier = getSelectedBatchMultiplier();
  const batchType = multiplier === 2 ? "Cotta Doppia" : "Cotta Singola";
  if (!Array.isArray(appState.supplierOrders)) appState.supplierOrders = new Array();

  const malts = readRecipeRows("supMaltsList");
  const hops = readRecipeRows("supHopsList");
  const yeasts = readRecipeRows("supYeastsList");
  const others = readRecipeRows("supOthersList");

  const record = {
    id: editId || "so_" + Date.now(),
    date: new Date().toISOString().split("T")[0],
    beer: beerKey,
    lot: lotVal || "-",
    multiplier,
    batchType,
    status: "saved",
    sent: false,
    sentAt: "",
    received: false,
    receivedAt: "",
    produced: false,
    producedBatchId: "",
    archived: false,
    stockDeducted: false,
    productionDeducted: false,
    unappliedShortage: {},
    orderedItems: [],
    malts, hops, yeasts, others,
    items: { malts, hops, yeasts, others }
  };

  const newItems = getOrderIngredientsList(record);

  if (editId) {
    const idx = appState.supplierOrders.findIndex(x => x.id === editId);
    if (idx >= 0) {
      const oldRec = appState.supplierOrders[idx];
      if (oldRec.archived || oldRec.produced) {
        alert("Ordine già messo in produzione / archiviato: non modificabile.");
        return;
      }
      if (oldRec.stockDeducted) {
        applyOrderStockDelta(getOrderIngredientsList(oldRec), +1, oldRec);
      }
      record.date = oldRec.date;
      record.sent = !!oldRec.sent;
      record.sentAt = oldRec.sentAt || "";
      record.received = !!oldRec.received;
      record.receivedAt = oldRec.receivedAt || "";
      record.orderedItems = Array.isArray(oldRec.orderedItems) ? oldRec.orderedItems : [];
      record.status = oldRec.status || "saved";
      record.archived = false;
      record.stockDeducted = true;
      record.unappliedShortage = applyOrderStockDelta(newItems, -1, record);
      appState.supplierOrders[idx] = record;
    }
  } else {
    record.stockDeducted = true;
    record.unappliedShortage = applyOrderStockDelta(newItems, -1, record);
    appState.supplierOrders.unshift(record);
  }

  renderRaw();
  renderRecipes();
  renderSupplierHistory();
  renderDashboard();
  await saveToCloud();

  const shortages = checkShortagesForItems(newItems).filter(x => x.missing > 0);
  if (shortages.length > 0) {
    const lines = shortages.map(s => "• " + s.name + " (" + s.cat + "): richiesti " + s.needed.toFixed(2) + " kg, disponibili " + s.available.toFixed(2) + " kg -> MANCANO " + s.missing.toFixed(2) + " kg");
    alert("⚠️ ATTENZIONE GIACENZE INSUFFICIENTI PER " + beerKey + ":\n\n" + lines.join("\n"));
  }
  resetSupplierEditor();
}

function resetSupplierEditor() {
  const editEl = document.getElementById("supEditOrderId"); if (editEl) editEl.value = "";
  const lotEl = document.getElementById("supLot"); if (lotEl) lotEl.value = "";
  const btnCancel = document.getElementById("btnCancelSupEdit"); if (btnCancel) btnCancel.classList.add("hidden");
  const btnSave = document.getElementById("btnSaveSupOrder"); if (btnSave) btnSave.textContent = "Salva ricetta per Ordine";
  setSelectedBatchMultiplier(1);
  const sel = document.getElementById("supBeerSelect"); if (sel) loadRecipeIntoSupplierOrder(sel.value);
}

function getOrderRowState(ord) {
  if (ord.archived || ord.produced) return "produced";
  if (ord.received) return "received";
  if (ord.sent) return "sent";
  return "saved";
}

async function receiveSupplierOrderRow(orderId) {
  const ord = (appState.supplierOrders || []).find(x => x.id === orderId);
  if (!ord || ord.archived || ord.produced) return;
  if (!confirm("Confermi la ricezione fisica della merce per " + ord.beer + " [" + (ord.lot || "-") + "]? Le quantità ordinate verranno caricate in Materie Prime.")) return;

  const toLoad = Array.isArray(ord.orderedItems) && ord.orderedItems.length
    ? ord.orderedItems
    : getOrderIngredientsList(ord);

  toLoad.forEach(it => {
    const qty = Number(it.qty || 0);
    if (qty <= 0) return;
    const stockItem = appState.rawMaterials.find(r => r.name === it.name);
    if (stockItem) {
      stockItem.qty = Number((Number(stockItem.qty || 0) + qty).toFixed(3));
    }
  });

  ord.received = true;
  ord.receivedAt = new Date().toISOString().split("T")[0];
  ord.status = "received";

  renderRaw();
  renderRecipes();
  renderSupplierHistory();
  renderDashboard();
  await saveToCloud();
}

function ensureSupplierProductionModal() {
  let modal = document.getElementById("supProdModal");
  if (modal) return modal;

  modal = document.createElement("div");
  modal.id = "supProdModal";
  modal.className = "modal hidden";
  modal.innerHTML = `
    <div class="modal-card" style="max-width:460px;">
      <div class="card-head">
        <h3 id="supProdTitle">Produzione Birra</h3>
        <button type="button" class="btn btn-light btn-sm" id="btnCloseSupProd">✕</button>
      </div>
      <div class="grid-form mt-2">
        <input type="hidden" id="supProdOrderId">
        <label>Birra
          <input type="text" id="supProdBeer" disabled>
        </label>
        <label>Lotto di produzione
          <input type="text" id="supProdLot" placeholder="Es. L01/27">
        </label>
        <label>Fermentatore (FV)
          <select id="supProdTank"></select>
        </label>
        <label>Data di produzione
          <input type="date" id="supProdDate">
        </label>
        <label>Volume (Litri)
          <input type="number" id="supProdVol" step="1" min="0">
        </label>
      </div>
      <div class="btn-group mt-3" style="justify-content:flex-end;">
        <button type="button" class="btn btn-light" id="btnCancelSupProd">Annulla</button>
        <button type="button" class="btn" id="btnConfirmSupProd" style="background:#ea580c;color:#fff;border:none;">Avvia Produzione</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById("btnCloseSupProd").onclick = () => closeModal("supProdModal");
  document.getElementById("btnCancelSupProd").onclick = () => closeModal("supProdModal");
  document.getElementById("btnConfirmSupProd").onclick = confirmSupplierProduction;
  return modal;
}

function openSupplierProductionModal(orderId) {
  const ord = (appState.supplierOrders || []).find(x => x.id === orderId);
  if (!ord || !ord.received || ord.archived || ord.produced) return;

  const modal = ensureSupplierProductionModal();
  const tankSel = document.getElementById("supProdTank");
  tankSel.innerHTML = "";
  TANKS.forEach(t => {
    const opt = el("option", "", t.name + " (" + t.cap + ")");
    opt.value = t.id;
    tankSel.appendChild(opt);
  });

  const defaultTank = Number(ord.multiplier) === 2 ? "FV1" : "FV4";
  document.getElementById("supProdOrderId").value = ord.id;
  document.getElementById("supProdTitle").textContent = "Produzione Birra — " + ord.beer;
  document.getElementById("supProdBeer").value = ord.beer;
  document.getElementById("supProdLot").value = ord.lot && ord.lot !== "-" ? ord.lot : "";
  tankSel.value = defaultTank;
  document.getElementById("supProdDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("supProdVol").value = defaultTank === "FV4" ? 700 : 1400;

  openModal("supProdModal");
}

async function confirmSupplierProduction() {
  const orderId = document.getElementById("supProdOrderId")?.value;
  const ord = (appState.supplierOrders || []).find(x => x.id === orderId);
  if (!ord || ord.archived || ord.produced) return;

  const tank = document.getElementById("supProdTank")?.value || "FV1";
  const lot = (document.getElementById("supProdLot")?.value || "").trim() || ord.lot || "-";
  const start = document.getElementById("supProdDate")?.value || new Date().toISOString().split("T")[0];
  const vol = Number(document.getElementById("supProdVol")?.value || 0);

  const batchId = "b" + Date.now();
  const batchRecord = {
    id: batchId,
    beer: ord.beer,
    tank,
    lot,
    start,
    vol,
    status: "Fermentazione",
    notes: "Creata da Storico Ordini (" + ord.id + ")",
    packaging: {}
  };

  appState.batches.push(batchRecord);

  // Decurta dalla disponibilità reale le materie prime non ancora scalate per la produzione
  if (!ord.productionDeducted && !ord.stockDeducted) {
    applyOrderStockDelta(getOrderIngredientsList(ord), -1, ord);
    ord.productionDeducted = true;
  }

  ord.lot = lot;
  ord.produced = true;
  ord.producedBatchId = batchId;
  ord.archived = true;
  ord.status = "produced";

  selectedSupOrderIds = selectedSupOrderIds.filter(id => id !== ord.id);
  closeModal("supProdModal");
  renderAll();
  await saveToCloud();
  switchTab("cantina");
}

function renderSupplierHistory() {
  const box = document.getElementById("supHistoryList"); if (!box) return; box.innerHTML = "";
  if (!Array.isArray(appState.supplierOrders)) appState.supplierOrders = new Array();
  if (!Array.isArray(selectedSupOrderIds)) selectedSupOrderIds = new Array();
  selectedSupOrderIds = selectedSupOrderIds.filter(id => appState.supplierOrders.some(x => x.id === id));

  const btnCart = document.getElementById("btnOpenSupCart");
  const btnEdit = document.getElementById("btnEditSupHistory");
  const btnDel = document.getElementById("btnDelSupHistory");
  const selectedOrders = appState.supplierOrders.filter(x => selectedSupOrderIds.includes(x.id));
  const hasLockedSelected = selectedOrders.some(o => o.archived || o.produced);

  if (btnCart) {
    btnCart.disabled = selectedSupOrderIds.length === 0 || hasLockedSelected;
    btnCart.textContent = "🛒 Carrello (" + selectedSupOrderIds.length + ")";
  }
  if (btnEdit) btnEdit.disabled = selectedSupOrderIds.length !== 1 || hasLockedSelected;
  if (btnDel) btnDel.disabled = selectedSupOrderIds.length === 0 || hasLockedSelected;

  if (!appState.supplierOrders.length) { box.appendChild(el("p", "muted", "Nessun ordine salvato nello storico.")); return; }

  const head = el("div", "sup-hist-head");
  head.append(el("span", "", "Data"), el("span", "", "Birra"), el("span", "", "Lotto / Azioni"));
  box.appendChild(head);

  appState.supplierOrders.forEach(ord => {
    const state = getOrderRowState(ord);
    const isSel = selectedSupOrderIds.includes(ord.id);
    const row = el("div", "sup-hist-row" + (isSel ? " selected" : ""));

    if (state === "produced") {
      row.style.background = "#e5e7eb";
      row.style.color = "#4b5563";
      row.style.opacity = "0.85";
    } else if (state === "sent") {
      row.style.background = "#e0f2fe";
      row.style.borderLeft = "4px solid #0284c7";
    } else if (state === "received") {
      row.style.background = "#ecfdf5";
      row.style.borderLeft = "4px solid #16a34a";
    }

    row.onclick = () => {
      if (state === "produced") return;
      if (selectedSupOrderIds.includes(ord.id)) selectedSupOrderIds = selectedSupOrderIds.filter(x => x !== ord.id);
      else selectedSupOrderIds.push(ord.id);
      renderSupplierHistory();
    };

    const beerCell = el("div", "");
    beerCell.append(el("strong", "", ord.beer));
    const mult = Number(ord.multiplier) === 2 ? 2 : 1;
    const modeTag = el("span", "badge ok", mult === 2 ? "Cotta Doppia (×2)" : "Cotta Singola (×1)");
    modeTag.style.marginLeft = "8px";
    beerCell.appendChild(modeTag);

    if (state === "sent") {
      const tag = el("span", "badge", "Ordine Inviato" + (ord.sentAt ? " (" + ord.sentAt + ")" : ""));
      tag.style.marginLeft = "6px";
      tag.style.background = "#0284c7";
      tag.style.color = "#ffffff";
      beerCell.appendChild(tag);
    } else if (state === "received") {
      const tag = el("span", "badge ok", "✓ Merce Ricevuta" + (ord.receivedAt ? " (" + ord.receivedAt + ")" : ""));
      tag.style.marginLeft = "6px";
      beerCell.appendChild(tag);
    } else if (state === "produced") {
      const tag = el("span", "badge", "In Produzione (Storico)");
      tag.style.marginLeft = "6px";
      tag.style.background = "#6b7280";
      tag.style.color = "#ffffff";
      beerCell.appendChild(tag);
    }

    const actionsCell = el("div", "btn-group");
    actionsCell.appendChild(el("span", "", ord.lot || "-"));

    if (state === "sent") {
      const btnRec = el("button", "btn btn-green btn-sm", "Ricezione Ordine");
      btnRec.onclick = ev => { ev.stopPropagation(); receiveSupplierOrderRow(ord.id); };
      actionsCell.appendChild(btnRec);
    } else if (state === "received") {
      const btnProd = el("button", "btn btn-sm", "Produzione Birra");
      btnProd.style.background = "#ea580c";
      btnProd.style.color = "#ffffff";
      btnProd.style.border = "none";
      btnProd.onclick = ev => { ev.stopPropagation(); openSupplierProductionModal(ord.id); };
      actionsCell.appendChild(btnProd);
    }

    row.append(el("span", "", ord.date), beerCell, actionsCell);
    box.appendChild(row);
  });
}

function editSelectedSupplierOrder() {
  if (selectedSupOrderIds.length !== 1) return;
  const ord = appState.supplierOrders.find(x => x.id === selectedSupOrderIds[0]);
  if (!ord) return;
  if (ord.archived) {
    alert("Ordine già archiviato: non modificabile.");
    return;
  }
  const src = ord.items || ord;
  document.getElementById("supEditOrderId").value = ord.id;
  document.getElementById("supBeerSelect").value = ord.beer;
  document.getElementById("supLot").value = ord.lot === "-" ? "" : ord.lot;
  setSelectedBatchMultiplier(ord.multiplier);
  supBaseRecipeSnapshot = cloneRecipeIngredients(src);
  buildRecipeRows("supMaltsList", 12, "Malto", src.malts);
  buildRecipeRows("supHopsList", 10, "Luppolo", src.hops);
  buildRecipeRows("supYeastsList", 2, "Lievito", src.yeasts);
  buildRecipeRows("supOthersList", 5, "Coadiuvanti", src.others);
  document.getElementById("btnCancelSupEdit").classList.remove("hidden");
  document.getElementById("btnSaveSupOrder").textContent = "Aggiorna Ordine";
  document.getElementById("sec-ordini-fornitori").scrollIntoView({ behavior: "smooth" });
}

async function deleteSelectedSupplierOrder() {
  if (!selectedSupOrderIds.length) return;

  const selectedOrders = appState.supplierOrders.filter(x => selectedSupOrderIds.includes(x.id));
  if (selectedOrders.some(o => o.archived)) {
    alert("Gli ordini archiviati fanno parte dello storico di produzione e non possono essere eliminati.");
    return;
  }

  if (!confirm("Vuoi eliminare definitivamente " + selectedSupOrderIds.length + " riga/righe selezionate dallo Storico Ordini? Le materie prime già scalate verranno ripristinate in magazzino.")) return;
  const editingId = document.getElementById("supEditOrderId")?.value;
  if (editingId && selectedSupOrderIds.includes(editingId)) resetSupplierEditor();

  selectedOrders.forEach(ord => {
    if (ord.stockDeducted) {
      applyOrderStockDelta(getOrderIngredientsList(ord), +1, ord);
      ord.stockDeducted = false;
      ord.unappliedShortage = {};
    }
  });

  appState.supplierOrders = appState.supplierOrders.filter(x => !selectedSupOrderIds.includes(x.id));
  selectedSupOrderIds = new Array();
  renderRaw();
  renderRecipes();
  renderSupplierHistory();
  renderDashboard();
  await saveToCloud();
}

function findMaltSubstitutes(itemName) {
  normalizeRawMaterials();
  const base = appState.rawMaterials.find(r => r.name === itemName);
  if (!base || base.cat !== "Malto") return [];
  const subcat = base.subcat || inferMaltSubcat(base.name);
  if (!SUBSTITUTABLE_MALT_SUBCATS.includes(subcat)) return [];
  return appState.rawMaterials
    .filter(r => r.cat === "Malto" && r.name !== base.name && (r.subcat || inferMaltSubcat(r.name)) === subcat && Number(r.qty || 0) > 0)
    .sort((a, b) => Number(b.qty || 0) - Number(a.qty || 0));
}

async function applyCartSubstitution(rowIdx, targetName, kgToUse) {
  normalizePurchaseCart();
  const cart = appState.purchaseCart;
  if (cart.locked || cart.status === "received") return;
  const srcItem = cart.items[rowIdx];
  if (!srcItem) return;

  const qty = parseFloat(String(kgToUse || "0").replace(",", "."));
  if (isNaN(qty) || qty <= 0) return;

  const stockTarget = appState.rawMaterials.find(r => r.name === targetName);
  if (!stockTarget) return;

  const maxAvail = Number(stockTarget.qty || 0);
  const currentSrcQty = Number(srcItem.qty || 0);
  const applied = Number(Math.min(qty, maxAvail, currentSrcQty).toFixed(3));
  if (applied <= 0) return;

  stockTarget.qty = Math.max(0, Number((maxAvail - applied).toFixed(3)));

  if (!Array.isArray(cart.substitutions)) cart.substitutions = [];
  cart.substitutions.push({ name: targetName, qty: applied });

  srcItem.qty = Math.max(0, Number((currentSrcQty - applied).toFixed(3)));
  if (!Array.isArray(srcItem.substitutionsApplied)) srcItem.substitutionsApplied = [];
  srcItem.substitutionsApplied.push({ name: targetName, qty: applied });

  openCartSubstituteRowIdx = null;
  renderRaw();
  renderRecipes();
  renderCartSection();
  renderDashboard();
  await saveToCloud();
}

function buildCartItemsFromOrders(ordersList) {
  const combinedItems = [];
  const alreadyDeductedByName = {};
  const unappliedShortageByName = {};

  ordersList.forEach(ord => {
    const items = getOrderIngredientsList(ord);
    items.forEach(it => combinedItems.push(it));
    if (ord.stockDeducted) {
      items.forEach(it => {
        alreadyDeductedByName[it.name] = Number(((alreadyDeductedByName[it.name] || 0) + it.qty).toFixed(3));
      });
      if (ord.unappliedShortage && typeof ord.unappliedShortage === "object") {
        Object.entries(ord.unappliedShortage).forEach(([name, q]) => {
          unappliedShortageByName[name] = Number(((unappliedShortageByName[name] || 0) + Number(q || 0)).toFixed(3));
        });
      }
    }
  });

  const totalsByName = {};
  combinedItems.forEach(it => {
    if (!totalsByName[it.name]) totalsByName[it.name] = { name: it.name, cat: it.cat, needed: 0 };
    totalsByName[it.name].needed = Number((totalsByName[it.name].needed + it.qty).toFixed(3));
  });

  return Object.values(totalsByName).map(entry => {
    const stockItem = appState.rawMaterials.find(r => r.name === entry.name);
    const currentAvail = stockItem ? Number(stockItem.qty || 0) : 0;
    const deductedForSelected = Number((alreadyDeductedByName[entry.name] || 0).toFixed(3));
    const unappliedForSelected = Number((unappliedShortageByName[entry.name] || 0).toFixed(3));

    // Giacenza reale prima dello scarico degli ordini selezionati = residuo attuale + quanto effettivamente scalato
    const actuallyDeducted = Math.max(0, Number((deductedForSelected - unappliedForSelected).toFixed(3)));
    const effectiveAvail = Number((currentAvail + actuallyDeducted).toFixed(3));
    const missing = Math.max(0, Number((entry.needed - effectiveAvail).toFixed(3)));

    return {
      name: entry.name,
      cat: stockItem ? stockItem.cat : entry.cat,
      needed: entry.needed,
      available: currentAvail,
      effectiveAvail,
      qty: missing
    };
  });
}

function populateCartRawSelect() {
  const sel = document.getElementById("cartAddRawSelect");
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = "";
  const defOpt = el("option", "", "-- Seleziona materia prima --");
  defOpt.value = "";
  sel.appendChild(defOpt);
  const sorted = [...appState.rawMaterials].sort((a, b) => a.name.localeCompare(b.name, "it", { sensitivity: "base" }));
  sorted.forEach(m => {
    const opt = el("option", "", formatRawOptionLabel(m));
    opt.value = m.name;
    sel.appendChild(opt);
  });
  if (prev) sel.value = prev;
}

function ensureSendOrderButton() {
  let btnSend = document.getElementById("btnCartSendOrder");
  if (!btnSend) {
    const btnPrint = document.getElementById("btnCartPrintPdf");
    if (btnPrint && btnPrint.parentElement) {
      btnSend = el("button", "btn btn-sm", "Invia Ordine");
      btnSend.id = "btnCartSendOrder";
      btnSend.style.background = "#2563eb";
      btnSend.style.color = "#ffffff";
      btnSend.style.border = "none";
      btnSend.onclick = printCartPdf;
      btnPrint.parentElement.insertBefore(btnSend, btnPrint);
    }
  }
  return btnSend;
}

function getPackagingCutsForItem(item, stockItem) {
  const cat = String(stockItem?.cat || item?.cat || "").trim();
  const subcat = String(stockItem?.subcat || "").toLowerCase();
  const name = String(item?.name || "").toLowerCase();

  if (cat === "Malto") {
    const isSpecial =
      subcat.includes("caramello") ||
      subcat.includes("crystal") ||
      subcat.includes("tostat") ||
      subcat.includes("torrefatt") ||
      name.includes("cara") ||
      name.includes("crystal") ||
      name.includes("roast") ||
      name.includes("black") ||
      name.includes("chocolate") ||
      name.includes("cioccolato");

    return {
      unit: "kg",
      cuts: isSpecial ? [25, 5, 1, 0.5, 0.1] : [25, 5, 1],
      label: isSpecial ? "Malto speciale (P.A.B. / Mr. Malt)" : "Malto base (P.A.B. / Mr. Malt)"
    };
  }

  if (cat === "Luppolo") {
    return {
      unit: "kg",
      cuts: [5, 1, 0.5, 0.25, 0.1],
      label: "Luppolo (P.A.B. / Mr. Malt)"
    };
  }

  return null;
}

function decomposeIntoCuts(targetQty, cuts) {
  let rem = Number(targetQty || 0);
  const parts = [];
  for (const cut of cuts) {
    if (rem <= 1e-6) break;
    const count = Math.floor((rem + 1e-6) / cut);
    if (count > 0) {
      parts.push({ cut, count });
      rem = Math.max(0, Number((rem - count * cut).toFixed(3)));
    }
  }
  if (rem > 1e-6) {
    const smallest = cuts[cuts.length - 1];
    const existing = parts.find(p => p.cut === smallest);
    if (existing) existing.count += 1;
    else parts.push({ cut: smallest, count: 1 });
  }
  const total = Number(parts.reduce((s, p) => s + p.cut * p.count, 0).toFixed(3));
  const summary = parts.map(p => p.count + "×" + (p.cut < 1 ? (p.cut * 1000) + "g" : p.cut + "kg")).join(" + ");
  return { parts, total, summary };
}

function buildPackagingSuggestions(neededQty, item, stockItem) {
  const cfg = getPackagingCutsForItem(item, stockItem);
  const target = Math.max(0, Number(neededQty || 0));
  if (!cfg || target <= 0) return [];

  const exact = decomposeIntoCuts(target, cfg.cuts);
  const options = [];

  if (exact.total > 0) {
    const surplus = Number(Math.max(0, exact.total - target).toFixed(3));
    options.push({
      id: "exact",
      title: "Combinazione tagli",
      qty: exact.total,
      desc: exact.summary + (surplus > 0 ? " (avanzo +" + surplus.toFixed(2) + " kg)" : " (precisa)")
    });
  }

  const bulkCut = cfg.cuts.find(c => c >= target);
  if (bulkCut && Math.abs(bulkCut - exact.total) > 1e-6) {
    const surplus = Number(Math.max(0, bulkCut - target).toFixed(3));
    options.push({
      id: "bulk",
      title: "Confezione unica",
      qty: bulkCut,
      desc: "1×" + bulkCut + " kg (avanzo +" + surplus.toFixed(2) + " kg)"
    });
  }

  return options;
}

function ensureCartConfirmButton() {
  let btnConfirm = document.getElementById("btnCartConfirmOrder");
  if (!btnConfirm) {
    const btnSend = ensureSendOrderButton();
    if (btnSend && btnSend.parentElement) {
      btnConfirm = el("button", "btn btn-green btn-sm", "Conferma Carrello");
      btnConfirm.id = "btnCartConfirmOrder";
      btnConfirm.onclick = confirmPurchaseCart;
      btnSend.parentElement.insertBefore(btnConfirm, btnSend);
    }
  }
  return btnConfirm;
}

async function confirmPurchaseCart() {
  normalizePurchaseCart();
  const cart = appState.purchaseCart;
  if (cart.locked || cart.status === "received" || cart.status === "sent") return;
  if (!cart.items.length) {
    alert("Nessuna voce nel carrello da confermare.");
    return;
  }

  cart.items.forEach(it => {
    const qty = Math.max(0, Number(it.qty || 0));
    it.qty = qty;
    it.confirmedQty = qty;
  });
  cart.confirmed = true;
  cart.confirmedAt = new Date().toISOString().split("T")[0];
  cart.status = "confirmed";

  renderCartSection();
  renderDashboard();
  await saveToCloud();
}

function renderCartSection() {
  normalizePurchaseCart();
  const cart = appState.purchaseCart;
  const isLocked = !!cart.locked || cart.status === "received" || cart.status === "sent";
  const isConfirmed = !!cart.confirmed || cart.status === "confirmed";

  const sub = document.getElementById("cartSectionSubtitle");
  const meta = document.getElementById("cartDraftMeta");
  const listBox = document.getElementById("cartItemsList");
  const btnReceive = document.getElementById("btnCartReceiveOrder");
  const btnDelete = document.getElementById("btnCartDeleteDraft");
  const btnAdd = document.getElementById("btnCartAddItem");
  const btnConfirm = ensureCartConfirmButton();
  const btnSend = ensureSendOrderButton();
  const addSel = document.getElementById("cartAddRawSelect");
  const addQty = document.getElementById("cartAddRawQty");

  if (btnReceive && btnReceive.parentNode) {
    btnReceive.parentNode.removeChild(btnReceive);
  }
  if (btnConfirm) {
    btnConfirm.disabled = isLocked || !cart.items.length;
    btnConfirm.textContent = isConfirmed ? "✓ Carrello Confermato" : "Conferma Carrello";
  }
  if (btnSend) {
    btnSend.disabled = isLocked || !cart.items.length || !isConfirmed;
    btnSend.style.background = "#2563eb";
    btnSend.style.color = "#ffffff";
    btnSend.title = !isConfirmed ? "Conferma prima il carrello per generare il PDF" : "";
  }
  if (btnDelete) btnDelete.disabled = isLocked || (!cart.items.length && !cart.sourceOrderIds.length);
  if (btnAdd) btnAdd.disabled = isLocked;
  if (addSel) addSel.disabled = isLocked;
  if (addQty) addQty.disabled = isLocked;

  if (sub) {
    if (cart.status === "sent") {
      sub.textContent = "Ordine inviato al fornitore (" + (cart.sentAt || "-") + "). La ricezione merce si gestisce dalla relativa riga in Ordini.";
    } else if (cart.locked || cart.status === "received") {
      sub.textContent = "Ordine chiuso e ricevuto in birrificio (" + (cart.receivedAt || "-") + "). Record non più editabile dal carrello.";
    } else if (isConfirmed) {
      sub.textContent = "Carrello confermato (" + (cart.confirmedAt || "-") + "): ora puoi cliccare Invia Ordine per generare il PDF con i tagli reali.";
    } else if (cart.items.length) {
      sub.textContent = "Fabbisogno in standby: scegli i tagli reali (Malti/Luppoli P.A.B. / Mr. Malt) o modifica i kg, poi clicca Conferma Carrello prima di generare il PDF.";
    } else {
      sub.textContent = "Elenco modificabile in standby fino alla conferma e all'invio ordine.";
    }
  }

  if (meta) {
    meta.innerHTML = "";
    const statusLabel = cart.status === "sent"
      ? "Inviato"
      : (cart.locked || cart.status === "received"
        ? "Ricevuto / Chiuso"
        : (isConfirmed ? "Confermato" : (cart.items.length ? "Da confermare" : "Vuoto")));
    const badge = el("span", "badge " + (isLocked || isConfirmed ? "ok" : ""), statusLabel);
    const srcOrders = (appState.supplierOrders || []).filter(o => cart.sourceOrderIds.includes(o.id));
    const info = el("span", "muted", "Cotte collegate: " + (srcOrders.length ? srcOrders.map(o => o.beer + " [" + o.lot + "]").join(", ") : "Nessuna"));
    info.style.marginLeft = "10px";
    meta.append(badge, info);
  }

  populateCartRawSelect();
  if (!listBox) return;
  listBox.innerHTML = "";

  if (!cart.items.length) {
    listBox.appendChild(el("p", "muted", "Nessuna voce nel carrello. Seleziona uno o più ordini in Ordini e clicca Carrello, oppure aggiungi una voce qui sotto."));
    return;
  }

  const head = el("div", "cart-table-head");
  head.append(el("span", "", "Materia Prima"), el("span", "num-right", "Magazzino (KG)"), el("span", "num-right", "Da Ordinare (KG)"), el("span", "", "Azioni"));
  listBox.appendChild(head);

  cart.items.forEach((it, idx) => {
    const stockItem = appState.rawMaterials.find(r => r.name === it.name);
    const avail = stockItem ? Number(stockItem.qty || 0) : Number(it.available || 0);
    const curQty = Number(it.qty || 0);
    const subsApplied = Array.isArray(it.substitutionsApplied) ? it.substitutionsApplied : [];
    const availableSubs = (!isLocked && curQty > 0) ? findMaltSubstitutes(it.name) : [];

    const rDiv = el("div", "cart-table-row" + (curQty > 0 ? " row-shortage" : ""));
    if (curQty === 0) {
      rDiv.style.background = "#ffffff";
    }

    const nameCol = el("div", "");
    const titleRow = el("div", "");
    titleRow.append(el("strong", "", it.name), el("span", "muted", " (" + (stockItem?.cat || it.cat || "") + ")"));
    if (curQty === 0 && subsApplied.length > 0) {
      const okBadge = el("span", "badge ok", "✓ Coperto con sostituto (non va in ordine)");
      okBadge.style.marginLeft = "8px";
      titleRow.appendChild(okBadge);
    }
    nameCol.appendChild(titleRow);

    if (subsApplied.length > 0) {
      const appliedInfo = el("div", "muted");
      appliedInfo.style.marginTop = "4px";
      appliedInfo.style.fontSize = "12px";
      appliedInfo.style.color = "#15803d";
      appliedInfo.textContent = "Sostituzioni applicate: " + subsApplied.map(s => Number(s.qty).toFixed(2) + " kg di " + s.name).join(" + ");
      nameCol.appendChild(appliedInfo);
    }

    if (availableSubs.length > 0) {
      const subWrap = el("div", "");
      subWrap.style.marginTop = "6px";
      subWrap.style.padding = "6px 8px";
      subWrap.style.border = "1px solid #f59e0b";
      subWrap.style.background = "#fffbeb";
      subWrap.style.borderRadius = "6px";
      subWrap.style.display = "flex";
      subWrap.style.flexWrap = "wrap";
      subWrap.style.gap = "6px";
      subWrap.style.alignItems = "center";

      const subLabel = el("span", "", "Alternativa stessa sottocategoria:");
      subLabel.style.fontSize = "12px";
      subLabel.style.fontWeight = "600";
      subLabel.style.color = "#92400e";
      subWrap.appendChild(subLabel);

      availableSubs.forEach(alt => {
        const altQty = Number(alt.qty || 0);
        const usable = Number(Math.min(curQty, altQty).toFixed(3));
        const residual = Number(Math.max(0, altQty - usable).toFixed(3));
        const btnSub = el(
          "button",
          "btn btn-amber btn-sm",
          "Usa " + usable.toFixed(2) + " kg di " + alt.name + " (disp. " + altQty.toFixed(2) + " kg → residuo " + residual.toFixed(2) + " kg)"
        );
        btnSub.onclick = async () => {
          cart.confirmed = false;
          if (cart.status === "confirmed") cart.status = "standby";
          await applyCartSubstitution(idx, alt.name, usable);
        };
        subWrap.appendChild(btnSub);
      });

      nameCol.appendChild(subWrap);
    }

    const suggestions = (!isLocked && curQty > 0) ? buildPackagingSuggestions(curQty, it, stockItem) : [];
    if (suggestions.length) {
      const sugWrap = el("div", "muted");
      sugWrap.style.marginTop = "6px";
      sugWrap.style.display = "flex";
      sugWrap.style.flexWrap = "wrap";
      sugWrap.style.gap = "6px";
      sugWrap.style.alignItems = "center";
      sugWrap.appendChild(el("span", "", "Suggerimenti tagli:"));
      suggestions.forEach(opt => {
        const chip = el("button", "btn btn-light btn-sm", opt.title + ": " + opt.desc);
        chip.onclick = async () => {
          cart.items[idx].qty = opt.qty;
          cart.items[idx].packagingNote = opt.desc;
          cart.confirmed = false;
          if (cart.status === "confirmed") cart.status = "standby";
          renderCartSection();
          await saveToCloud();
        };
        sugWrap.appendChild(chip);
      });
      nameCol.appendChild(sugWrap);
    }

    const qtyInp = el("input", "raw-kg-input");
    qtyInp.type = "number";
    qtyInp.step = "0.01";
    qtyInp.min = "0";
    qtyInp.disabled = isLocked;
    qtyInp.value = curQty.toFixed(2);
    qtyInp.onchange = async () => {
      const v = parseFloat(String(qtyInp.value).replace(",", "."));
      cart.items[idx].qty = isNaN(v) ? 0 : Math.max(0, v);
      cart.items[idx].confirmedQty = cart.items[idx].qty;
      cart.confirmed = false;
      if (cart.status === "confirmed") cart.status = "standby";
      qtyInp.value = cart.items[idx].qty.toFixed(2);
      renderCartSection();
      await saveToCloud();
    };

    const actCol = el("div", "btn-group");
    const btnDel = el("button", "btn btn-danger btn-sm", "Rimuovi");
    btnDel.disabled = isLocked;
    btnDel.onclick = async () => {
      cart.items.splice(idx, 1);
      cart.confirmed = false;
      if (cart.status === "confirmed") cart.status = "standby";
      renderCartSection();
      await saveToCloud();
    };
    actCol.appendChild(btnDel);

    rDiv.append(nameCol, el("span", "num-right", avail.toFixed(2)), qtyInp, actCol);
    listBox.appendChild(rDiv);
  });
}

async function addCartManualItem() {
  normalizePurchaseCart();
  if (appState.purchaseCart.locked || appState.purchaseCart.status === "received") return;
  const sel = document.getElementById("cartAddRawSelect");
  const qtyEl = document.getElementById("cartAddRawQty");
  const name = sel?.value || "";
  const qty = parseFloat(String(qtyEl?.value || "0").replace(",", "."));
  if (!name || isNaN(qty) || qty <= 0) return;

  const stockItem = appState.rawMaterials.find(r => r.name === name);
  const existing = appState.purchaseCart.items.find(x => x.name === name);
  if (existing) {
    existing.qty = Number((Number(existing.qty || 0) + qty).toFixed(3));
  } else {
    appState.purchaseCart.items.push({
      name,
      cat: stockItem?.cat || "",
      needed: qty,
      available: stockItem ? Number(stockItem.qty || 0) : 0,
      qty
    });
  }
  if (qtyEl) qtyEl.value = "";
  appState.purchaseCart.confirmed = false;
  if (appState.purchaseCart.status === "confirmed") appState.purchaseCart.status = "standby";
  renderCartSection();
  renderDashboard();
  await saveToCloud();
}

async function deleteCartDraft() {
  normalizePurchaseCart();
  const cart = appState.purchaseCart;
  if (cart.locked || cart.status === "received") {
    alert("Il carrello è già stato ricevuto e chiuso.");
    return;
  }
  if (!confirm("Vuoi cancellare il carrello corrente? Tutte le materie prime scalate dagli ordini collegati e dalle sostituzioni verranno ripristinate in magazzino.")) return;

  if (Array.isArray(cart.substitutions)) {
    cart.substitutions.forEach(sub => {
      const stockItem = appState.rawMaterials.find(r => r.name === sub.name);
      if (stockItem) {
        stockItem.qty = Number((Number(stockItem.qty || 0) + Number(sub.qty || 0)).toFixed(3));
      }
    });
  }

  if (Array.isArray(cart.sourceOrderIds) && cart.sourceOrderIds.length) {
    appState.supplierOrders.forEach(ord => {
      if (cart.sourceOrderIds.includes(ord.id) && ord.stockDeducted && !ord.archived) {
        applyOrderStockDelta(getOrderIngredientsList(ord), +1, ord);
        ord.stockDeducted = false;
        ord.unappliedShortage = {};
      }
    });
  }

  appState.purchaseCart = {
    id: "cart_main",
    status: "draft",
    locked: false,
    createdAt: "",
    receivedAt: "",
    sourceOrderIds: [],
    substitutions: [],
    items: []
  };

  renderRaw();
  renderRecipes();
  renderSupplierHistory();
  renderCartSection();
  renderDashboard();
  await saveToCloud();
}

async function printCartPdf() {
  normalizePurchaseCart();
  const cart = appState.purchaseCart;
  if (!cart.confirmed && cart.status !== "confirmed") {
    alert("Conferma prima il carrello (pulsante Conferma Carrello) per generare il PDF con i tagli reali.");
    return;
  }
  const rows = cart.items.filter(x => Number(x.confirmedQty ?? x.qty ?? 0) > 0);
  if (!rows.length) {
    alert("Nessuna quantità da ordinare nel carrello.");
    return;
  }
  const todayStr = new Date().toLocaleDateString("it-IT");
  const isoToday = new Date().toISOString().split("T")[0];
  const rowsHtml = rows.map(s => {
    const stockItem = appState.rawMaterials.find(r => r.name === s.name);
    const avail = stockItem ? Number(stockItem.qty || 0) : Number(s.available || 0);
    return "<tr><td style='padding:8px;border:1px solid #cbd5e1;'>" + (stockItem?.cat || s.cat || "") + "</td>" +
      "<td style='padding:8px;border:1px solid #cbd5e1;font-weight:bold;'>" + s.name + "</td>" +
      "<td style='padding:8px;border:1px solid #cbd5e1;text-align:right;'>" + avail.toFixed(2) + " kg</td>" +
      "<td style='padding:8px;border:1px solid #cbd5e1;text-align:right;font-weight:bold;color:#b91c1c;'>" + Number(s.confirmedQty ?? s.qty ?? 0).toFixed(2) + " kg</td></tr>";
  }).join("");
  const win = window.open("", "_blank");
  if (win) {
    win.document.write(
      "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>Ordine Fornitore</title></head>" +
      "<body style='font-family:sans-serif;padding:24px;'>" +
      "<h2>BIRRIFICIO TSUNAMI - Ordine Materie Prime</h2>" +
      "<p><strong>Data:</strong> " + todayStr + "</p>" +
      "<table style='width:100%;border-collapse:collapse;margin-top:16px;'>" +
      "<thead><tr style='background:#f1f5f9;'>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:left;'>Categoria</th>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:left;'>Materia Prima</th>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:right;'>In Magazzino</th>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:right;'>Da Ordinare</th>" +
      "</tr></thead><tbody>" + rowsHtml + "</tbody></table></body></html>"
    );
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  }

  const linkedIds = Array.isArray(cart.sourceOrderIds) ? cart.sourceOrderIds : [];
  const orderedSnapshot = rows.map(r => ({ name: r.name, cat: r.cat || "", qty: Number(r.confirmedQty ?? r.qty ?? 0) }));
  appState.supplierOrders.forEach(ord => {
    if (linkedIds.includes(ord.id) && !ord.archived && !ord.produced) {
      ord.sent = true;
      ord.sentAt = isoToday;
      ord.status = "sent";
      ord.orderedItems = orderedSnapshot;
    }
  });

  cart.status = "sent";
  cart.sentAt = isoToday;
  renderSupplierHistory();
  renderCartSection();
  renderDashboard();
  await saveToCloud();
}

async function receiveCartOrder() {
  normalizePurchaseCart();
  const cart = appState.purchaseCart;
  if (cart.locked || cart.status === "received") return;
  if (!confirm("Confermi la ricezione fisica della merce in birrificio? Le quantità verranno caricate su Materie Prime e il carrello verrà chiuso.")) return;

  cart.items.forEach(it => {
    const qty = Number(it.qty || 0);
    if (qty <= 0) return;
    const stockItem = appState.rawMaterials.find(r => r.name === it.name);
    if (stockItem) {
      stockItem.qty = Number((Number(stockItem.qty || 0) + qty).toFixed(3));
    }
  });

  appState.supplierOrders.forEach(ord => {
    if (cart.sourceOrderIds.includes(ord.id)) ord.archived = true;
  });

  openCartSubstituteRowIdx = null;
  cart.status = "received";
  cart.locked = true;
  cart.receivedAt = new Date().toISOString().split("T")[0];

  renderRaw();
  renderRecipes();
  renderSupplierHistory();
  renderCartSection();
  renderDashboard();
  await saveToCloud();
}

function openSupplierCartModal() {
  if (!selectedSupOrderIds.length) return;
  normalizePurchaseCart();
  if (appState.purchaseCart.locked || appState.purchaseCart.status === "received") {
    if (!confirm("Il carrello precedente è già stato ricevuto. Vuoi aprirne uno nuovo in standby con le cotte selezionate?")) {
      switchTab("carrello");
      return;
    }
  }
  openCartSubstituteRowIdx = null;
  const selectedOrders = appState.supplierOrders.filter(x => selectedSupOrderIds.includes(x.id));
  appState.purchaseCart = {
    id: "cart_" + Date.now(),
    status: "standby",
    locked: false,
    createdAt: new Date().toISOString().split("T")[0],
    receivedAt: "",
    sourceOrderIds: [...selectedSupOrderIds],
    substitutions: [],
    items: buildCartItemsFromOrders(selectedOrders)
  };
  selectedSupOrderIds = [];
  renderSupplierHistory();
  switchTab("carrello");
  saveToCloud();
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
      win.document.close(); win.focus();
      setTimeout(() => win.print(), 250);
    }
  }
  appState.supplierOrders.forEach(ord => { if (selectedSupOrderIds.includes(ord.id)) ord.archived = true; });
  selectedSupOrderIds = new Array();
  closeModal("supCartModal");
  renderSupplierHistory();
  await saveToCloud();
}

function normalizeClients() {
  if (!Array.isArray(appState.clients)) appState.clients = [];
  const normalized = [];
  const seenNames = new Set();

  appState.clients.forEach((c, idx) => {
    const obj = typeof c === "string"
      ? { id: "cli_str_" + idx, name: c }
      : { ...c };
    const cleanName = String(obj.name || "").trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    if (seenNames.has(key)) return;
    seenNames.add(key);
    normalized.push({
      id: obj.id || ("cli_" + Date.now() + "_" + idx),
      name: cleanName,
      company: obj.company || "",
      address: obj.address || "",
      city: obj.city || "",
      closingDay: obj.closingDay || "",
      workHours: obj.workHours || "",
      contactName: obj.contactName || "",
      phone: obj.phone || "",
      createdAt: obj.createdAt || new Date().toISOString().split("T")[0]
    });
  });

  // Assicura che eventuali clienti presenti solo in ordini o fusti entrino in anagrafica
  (appState.orders || []).forEach((o, idx) => {
    const cleanName = String(o.client || "").trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    if (!seenNames.has(key)) {
      seenNames.add(key);
      normalized.push({
        id: "cli_ord_" + Date.now() + "_" + idx,
        name: cleanName,
        company: "",
        address: "",
        city: "",
        closingDay: "",
        workHours: "",
        contactName: "",
        phone: "",
        createdAt: o.date || new Date().toISOString().split("T")[0]
      });
    }
  });
  (appState.clientKegs || []).forEach((k, idx) => {
    const cleanName = String(k.client || "").trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    if (!seenNames.has(key)) {
      seenNames.add(key);
      normalized.push({
        id: "cli_keg_" + Date.now() + "_" + idx,
        name: cleanName,
        company: "",
        address: "",
        city: "",
        closingDay: "",
        workHours: "",
        contactName: "",
        phone: "",
        createdAt: k.date || new Date().toISOString().split("T")[0]
      });
    }
  });

  appState.clients = normalized.sort((a, b) => a.name.localeCompare(b.name, "it", { sensitivity: "base" }));
}

function getAllKnownClients() {
  normalizeClients();
  return appState.clients.map(c => c.name);
}

function registerClientName(name) {
  const clean = String(name || "").trim();
  if (!clean) return "";
  normalizeClients();
  const exists = appState.clients.some(c => c.name.toLowerCase() === clean.toLowerCase());
  if (!exists) {
    appState.clients.push({
      id: "cli_" + Date.now(),
      name: clean,
      company: "",
      address: "",
      city: "",
      closingDay: "",
      workHours: "",
      contactName: "",
      phone: "",
      createdAt: new Date().toISOString().split("T")[0]
    });
  }
  return clean;
}

function createOrderLineRow(beerVal = "", formatVal = "", qtyVal = 1) {
  const row = el("div", "ord-item-row");
  row.style.display = "grid";
  row.style.gridTemplateColumns = "1.3fr 1.3fr 0.6fr auto";
  row.style.gap = "8px";
  row.style.alignItems = "center";
  row.style.marginBottom = "8px";
  row.style.padding = "8px";
  row.style.border = "1px solid #e2e8f0";
  row.style.borderRadius = "8px";
  row.style.background = "#f8fafc";

  const beerSel = el("select", "ord-item-beer");
  appState.beers.forEach(b => {
    const opt = el("option", "", "[" + b.line + "] " + b.name);
    opt.value = b.line + " - " + b.name;
    beerSel.appendChild(opt);
  });
  if (beerVal) beerSel.value = beerVal;

  const fmtSel = el("select", "ord-item-format");
  FORMATS.forEach(f => {
    const opt = el("option", "", f);
    opt.value = f;
    fmtSel.appendChild(opt);
  });
  if (formatVal) fmtSel.value = formatVal;

  const qtyInp = el("input", "ord-item-qty");
  qtyInp.type = "number";
  qtyInp.min = "1";
  qtyInp.step = "1";
  qtyInp.placeholder = "Pezzi / Cartoni";
  qtyInp.value = qtyVal || 1;

  const btnRem = el("button", "btn btn-danger btn-sm", "✕");
  btnRem.type = "button";
  btnRem.title = "Rimuovi riga";
  btnRem.onclick = () => {
    const container = row.parentElement;
    if (container && container.querySelectorAll(".ord-item-row").length > 1) {
      row.remove();
    }
  };

  row.append(beerSel, fmtSel, qtyInp, btnRem);
  return row;
}

function enhanceOrderModalUI() {
  const modal = document.getElementById("orderModal");
  if (!modal) return;

  let editIdxInp = document.getElementById("ordEditIndex");
  if (!editIdxInp) {
    editIdxInp = el("input", "");
    editIdxInp.type = "hidden";
    editIdxInp.id = "ordEditIndex";
    modal.appendChild(editIdxInp);
  }

  const clientInp = document.getElementById("ordClient");
  if (clientInp) {
    let clientSel = document.getElementById("ordClientSelect");
    if (!clientSel) {
      clientSel = el("select", "");
      clientSel.id = "ordClientSelect";
      clientSel.style.marginBottom = "6px";
      clientSel.onchange = () => {
        if (clientSel.value) clientInp.value = clientSel.value;
      };
      clientInp.parentElement.insertBefore(clientSel, clientInp);
    }
    clientSel.innerHTML = "";
    const defOpt = el("option", "", "-- Seleziona cliente registrato --");
    defOpt.value = "";
    clientSel.appendChild(defOpt);
    getAllKnownClients().forEach(name => {
      const o = el("option", "", name);
      o.value = name;
      clientSel.appendChild(o);
    });
    clientSel.value = "";
    clientInp.placeholder = "Oppure scrivi nuova insegna cliente per registrarlo...";
  }

  // Nasconde i vecchi campi singoli se presenti nell'HTML e crea la lista multi-voce
  const oldBeer = document.getElementById("ordBeer");
  const oldFmt = document.getElementById("ordFormat");
  const oldQty = document.getElementById("ordQty");
  [oldBeer, oldFmt, oldQty].forEach(node => {
    if (node && node.parentElement && node.parentElement.tagName === "LABEL") {
      node.parentElement.style.display = "none";
    }
  });

  let multiWrap = document.getElementById("ordMultiItemsWrap");
  if (!multiWrap) {
    multiWrap = el("div", "");
    multiWrap.id = "ordMultiItemsWrap";
    multiWrap.style.gridColumn = "1 / -1";
    multiWrap.style.marginTop = "6px";

    const label = el("div", "", "Referenze Ordine (Birra • Formato • Quantità)");
    label.style.fontWeight = "600";
    label.style.marginBottom = "6px";

    const rowsBox = el("div", "");
    rowsBox.id = "ordItemsRows";

    const btnAddRow = el("button", "btn btn-green btn-sm", "+ Aggiungi");
    btnAddRow.id = "btnAddOrdItemRow";
    btnAddRow.type = "button";
    btnAddRow.onclick = () => {
      rowsBox.appendChild(createOrderLineRow());
    };

    multiWrap.append(label, rowsBox, btnAddRow);

    const notesEl = document.getElementById("ordNotes");
    if (notesEl && notesEl.parentElement && notesEl.parentElement.parentElement) {
      notesEl.parentElement.parentElement.insertBefore(multiWrap, notesEl.parentElement);
    } else if (clientInp && clientInp.parentElement && clientInp.parentElement.parentElement) {
      clientInp.parentElement.parentElement.appendChild(multiWrap);
    }
  }

  const rowsBox = document.getElementById("ordItemsRows");
  if (rowsBox) {
    rowsBox.innerHTML = "";
    rowsBox.appendChild(createOrderLineRow());
  }
}

function openNewOrderModal() {
  enhanceOrderModalUI();
  const editIdxInp = document.getElementById("ordEditIndex");
  if (editIdxInp) editIdxInp.value = "";
  const titleEl = document.querySelector("#orderModal h3, #orderModal .card-head h2, #orderModal .card-head h3");
  if (titleEl) titleEl.textContent = "Nuovo Ordine";
  const saveBtn = document.getElementById("btnSaveOrder");
  if (saveBtn) saveBtn.textContent = "Salva Ordine";
  const c = document.getElementById("ordClient"); if (c) c.value = "";
  const s = document.getElementById("ordClientSelect"); if (s) s.value = "";
  const n = document.getElementById("ordNotes"); if (n) n.value = "";
  openModal("orderModal");
}

function openEditOrderModal(orderIndex) {
  const o = appState.orders[orderIndex];
  if (!o) return;
  enhanceOrderModalUI();
  const editIdxInp = document.getElementById("ordEditIndex");
  if (editIdxInp) editIdxInp.value = String(orderIndex);

  const titleEl = document.querySelector("#orderModal h3, #orderModal .card-head h2, #orderModal .card-head h3");
  if (titleEl) titleEl.textContent = "Modifica Ordine — " + o.client;
  const saveBtn = document.getElementById("btnSaveOrder");
  if (saveBtn) saveBtn.textContent = "Salva Modifiche";

  const c = document.getElementById("ordClient"); if (c) c.value = o.client || "";
  const s = document.getElementById("ordClientSelect"); if (s) s.value = o.client || "";
  const n = document.getElementById("ordNotes"); if (n) n.value = o.notes || "";

  const rowsBox = document.getElementById("ordItemsRows");
  if (rowsBox) {
    rowsBox.innerHTML = "";
    const itemsList = Array.isArray(o.items) && o.items.length
      ? o.items
      : [{ beer: o.beer, format: o.format, qty: o.qty }];
    itemsList.forEach(it => {
      rowsBox.appendChild(createOrderLineRow(it.beer, it.format, it.qty));
    });
  }
  openModal("orderModal");
}

function extractSteelKegSize(formatStr) {
  const f = String(formatStr || "");
  if (!f.includes("Fusto Acciaio")) return null;
  if (f.includes("15")) return "15L";
  if (f.includes("20")) return "20L";
  if (f.includes("25")) return "25L";
  if (f.includes("30")) return "30L";
  return f.replace("Fusto ", "").replace(" L", "L");
}

function syncOrderKegs(orderId, date, clientName, items) {
  if (!Array.isArray(appState.clientKegs)) appState.clientKegs = [];
  if (orderId) {
    appState.clientKegs = appState.clientKegs.filter(k => k.orderId !== orderId);
  }
  items.forEach(it => {
    const kegSize = extractSteelKegSize(it.format);
    if (kegSize) {
      appState.clientKegs.push({
        orderId: orderId || "",
        date,
        client: clientName,
        format: kegSize,
        qty: Number(it.qty || 0)
      });
    }
  });
}

function ensureClientModal() {
  let modal = document.getElementById("clientModal");
  if (modal) return modal;

  modal = document.createElement("div");
  modal.id = "clientModal";
  modal.className = "modal hidden";
  modal.innerHTML = `
    <div class="modal-card" style="max-width:680px;width:95%;">
      <div class="card-head">
        <h3 id="clientModalTitle">Nuovo Cliente</h3>
        <button type="button" class="btn btn-light btn-sm" id="btnCloseClientModal">✕</button>
      </div>
      <input type="hidden" id="cliId">
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <label style="display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:13px;">
            Nome cliente (insegna Locale)
            <input type="text" id="cliName" placeholder="Es. Pub La Vela" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:400;">
          </label>
          <label style="display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:13px;">
            Società
            <input type="text" id="cliCompany" placeholder="Es. La Vela S.r.l." style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:400;">
          </label>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <label style="display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:13px;">
            Indirizzo
            <input type="text" id="cliAddress" placeholder="Es. Via Roma 15" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:400;">
          </label>
          <label style="display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:13px;">
            Città
            <input type="text" id="cliCity" placeholder="Es. Roma" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:400;">
          </label>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <label style="display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:13px;">
            Giorno chiusura
            <input type="text" id="cliClosingDay" placeholder="Es. Lunedì" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:400;">
          </label>
          <label style="display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:13px;">
            Orario di lavoro
            <input type="text" id="cliWorkHours" placeholder="Es. 18:00 - 02:00" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:400;">
          </label>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <label style="display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:13px;">
            Nome referente
            <input type="text" id="cliContactName" placeholder="Es. Mario Rossi" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:400;">
          </label>
          <label style="display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:13px;">
            Contatto telefonico
            <input type="text" id="cliPhone" placeholder="Es. 333 1234567" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:400;">
          </label>
        </div>
      </div>
      <div class="btn-group mt-3" style="justify-content:flex-end;">
        <button type="button" class="btn btn-light" id="btnCancelClientModal">Annulla</button>
        <button type="button" class="btn btn-green" id="btnSaveClientModal">Salva Cliente</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById("btnCloseClientModal").onclick = () => closeModal("clientModal");
  document.getElementById("btnCancelClientModal").onclick = () => closeModal("clientModal");
  document.getElementById("btnSaveClientModal").onclick = saveClientFromModal;
  return modal;
}

function openClientModal(clientId = null) {
  ensureClientModal();
  const titleEl = document.getElementById("clientModalTitle");
  const idEl = document.getElementById("cliId");
  const fields = {
    name: document.getElementById("cliName"),
    company: document.getElementById("cliCompany"),
    address: document.getElementById("cliAddress"),
    city: document.getElementById("cliCity"),
    closingDay: document.getElementById("cliClosingDay"),
    workHours: document.getElementById("cliWorkHours"),
    contactName: document.getElementById("cliContactName"),
    phone: document.getElementById("cliPhone")
  };

  if (clientId) {
    normalizeClients();
    const cli = appState.clients.find(c => c.id === clientId);
    if (!cli) return;
    titleEl.textContent = "Modifica Anagrafica — " + cli.name;
    idEl.value = cli.id;
    Object.keys(fields).forEach(k => { fields[k].value = cli[k] || ""; });
  } else {
    titleEl.textContent = "Nuovo Cliente";
    idEl.value = "";
    Object.keys(fields).forEach(k => { fields[k].value = ""; });
  }
  openModal("clientModal");
}

async function saveClientFromModal() {
  normalizeClients();
  const id = document.getElementById("cliId").value.trim();
  const name = document.getElementById("cliName").value.trim();
  if (!name) {
    alert("Inserisci il Nome cliente (insegna Locale).");
    return;
  }

  const data = {
    name,
    company: document.getElementById("cliCompany").value.trim(),
    address: document.getElementById("cliAddress").value.trim(),
    city: document.getElementById("cliCity").value.trim(),
    closingDay: document.getElementById("cliClosingDay").value.trim(),
    workHours: document.getElementById("cliWorkHours").value.trim(),
    contactName: document.getElementById("cliContactName").value.trim(),
    phone: document.getElementById("cliPhone").value.trim()
  };

  if (id) {
    const idx = appState.clients.findIndex(c => c.id === id);
    if (idx >= 0) {
      const oldName = appState.clients[idx].name;
      appState.clients[idx] = { ...appState.clients[idx], ...data };
      // Aggiorna eventuali ordini e fusti vuoti collegati al vecchio nome
      if (oldName && oldName !== name) {
        (appState.orders || []).forEach(o => {
          if (o.client === oldName) o.client = name;
        });
        (appState.clientKegs || []).forEach(k => {
          if (k.client === oldName) k.client = name;
        });
      }
    }
  } else {
    const dup = appState.clients.some(c => c.name.toLowerCase() === name.toLowerCase());
    if (dup) {
      alert("Esiste già un cliente registrato con questa insegna.");
      return;
    }
    appState.clients.push({
      id: "cli_" + Date.now(),
      ...data,
      createdAt: new Date().toISOString().split("T")[0]
    });
  }

  closeModal("clientModal");
  renderAll();
  await saveToCloud();
}

async function deleteClient(clientId) {
  normalizeClients();
  const cli = appState.clients.find(c => c.id === clientId);
  if (!cli) return;
  if (!confirm('Vuoi eliminare definitivamente il cliente "' + cli.name + '"?')) return;
  appState.clients = appState.clients.filter(c => c.id !== clientId);
  renderAll();
  await saveToCloud();
}

function printClientOrdersHistory(clientName, ordersList) {
  const todayStr = new Date().toLocaleDateString("it-IT");
  const cli = (appState.clients || []).find(c => c.name === clientName) || {};
  const anagHtml = [
    cli.company ? "<strong>Società:</strong> " + cli.company : "",
    (cli.address || cli.city) ? "<strong>Indirizzo:</strong> " + [cli.address, cli.city].filter(Boolean).join(", ") : "",
    (cli.closingDay || cli.workHours) ? "<strong>Chiusura / Orario:</strong> " + [cli.closingDay, cli.workHours].filter(Boolean).join(" • ") : "",
    (cli.contactName || cli.phone) ? "<strong>Referente:</strong> " + [cli.contactName, cli.phone].filter(Boolean).join(" — ") : ""
  ].filter(Boolean).join("<br>");

  const rowsHtml = ordersList.length
    ? ordersList.map(o => {
        const items = Array.isArray(o.items) && o.items.length ? o.items : [{ beer: o.beer, format: o.format, qty: o.qty }];
        const desc = items.map(it => it.qty + "x " + it.beer + " (" + it.format + ")").join("<br>");
        return "<tr>" +
          "<td style='padding:8px;border:1px solid #cbd5e1;'>" + (o.date || "-") + "</td>" +
          "<td style='padding:8px;border:1px solid #cbd5e1;'>" + desc + "</td>" +
          "<td style='padding:8px;border:1px solid #cbd5e1;'>" + (o.notes || "-") + "</td>" +
          "<td style='padding:8px;border:1px solid #cbd5e1;text-align:center;'>" + (o.done ? "Consegnato" : "In corso") + "</td>" +
          "</tr>";
      }).join("")
    : "<tr><td colspan='4' style='padding:8px;border:1px solid #cbd5e1;text-align:center;'>Nessun ordine registrato.</td></tr>";

  const win = window.open("", "_blank");
  if (win) {
    win.document.write(
      "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>Storico Ordini — " + clientName + "</title></head>" +
      "<body style='font-family:sans-serif;padding:24px;'>" +
      "<h2>Storico Ordini — " + clientName + "</h2>" +
      "<p><strong>Data stampa:</strong> " + todayStr + "<br>" + anagHtml + "</p>" +
      "<table style='width:100%;border-collapse:collapse;margin-top:16px;'>" +
      "<thead><tr style='background:#f1f5f9;'>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:left;'>Data</th>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:left;'>Dettaglio Ordine</th>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:left;'>Note</th>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:center;'>Stato</th>" +
      "</tr></thead><tbody>" + rowsHtml + "</tbody></table></body></html>"
    );
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  }
}

function printSingleOrder(o) {
  const todayStr = new Date().toLocaleDateString("it-IT");
  const items = Array.isArray(o.items) && o.items.length ? o.items : [{ beer: o.beer, format: o.format, qty: o.qty }];
  const rowsHtml = items.map(it =>
    "<tr><td style='padding:8px;border:1px solid #cbd5e1;'>" + it.beer + "</td>" +
    "<td style='padding:8px;border:1px solid #cbd5e1;'>" + it.format + "</td>" +
    "<td style='padding:8px;border:1px solid #cbd5e1;text-align:right;font-weight:bold;'>" + it.qty + "</td></tr>"
  ).join("");
  const win = window.open("", "_blank");
  if (win) {
    win.document.write(
      "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>Ordine — " + o.client + "</title></head>" +
      "<body style='font-family:sans-serif;padding:24px;'>" +
      "<h2>Ordine Cliente — " + o.client + "</h2>" +
      "<p><strong>Data ordine:</strong> " + (o.date || "-") + " • <strong>Data stampa:</strong> " + todayStr +
      "<br><strong>Stato:</strong> " + (o.done ? "Consegnato" : "In corso") +
      (o.notes ? "<br><strong>Note:</strong> " + o.notes : "") + "</p>" +
      "<table style='width:100%;border-collapse:collapse;margin-top:16px;'>" +
      "<thead><tr style='background:#f1f5f9;'>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:left;'>Birra</th>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:left;'>Formato</th>" +
      "<th style='padding:8px;border:1px solid #cbd5e1;text-align:right;'>Quantità</th>" +
      "</tr></thead><tbody>" + rowsHtml + "</tbody></table></body></html>"
    );
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  }
}

function renderClientsDirectorySection() {
  const ordersBox = document.getElementById("ordersList");
  if (!ordersBox || !ordersBox.parentElement) return;
  const sec = ordersBox.parentElement;
  const host = sec.parentElement || sec;

  normalizeClients();

  let dirCard = document.getElementById("clientsDirectoryCard");
  if (!dirCard) {
    dirCard = el("div", "card mt-3");
    dirCard.id = "clientsDirectoryCard";
    const kegCard = document.getElementById("clientEmptyKegsCard");
    if (kegCard && kegCard.parentElement === host) {
      host.insertBefore(dirCard, kegCard);
    } else {
      host.appendChild(dirCard);
    }
  }
  dirCard.innerHTML = "";

  const head = el("div", "card-head");
  const titleWrap = el("div", "");
  titleWrap.style.display = "flex";
  titleWrap.style.alignItems = "center";
  titleWrap.style.gap = "10px";
  titleWrap.append(
    el("h3", "", "Elenco Clienti"),
    el("span", "badge ok", appState.clients.length + " clienti")
  );
  const btnNewCli = el("button", "btn btn-green btn-sm", "+ Nuovo Cliente");
  btnNewCli.onclick = () => openClientModal(null);
  head.append(titleWrap, btnNewCli);
  dirCard.appendChild(head);

  if (!appState.clients.length) {
    dirCard.appendChild(el("p", "muted", "Nessun cliente in anagrafica. Clicca '+ Nuovo Cliente' o inserisci un ordine per registrarlo."));
    return;
  }

  appState.clients.forEach(cli => {
    const cliOrders = (appState.orders || [])
      .map((ord, idx) => ({ ord, idx }))
      .filter(x => x.ord.client && x.ord.client.toLowerCase() === cli.name.toLowerCase());

    const card = el("div", "sub-box");
    card.style.marginTop = "12px";
    card.style.padding = "12px";
    card.style.border = "1px solid #cbd5e1";
    card.style.borderRadius = "8px";
    card.style.background = "#ffffff";

    const topRow = el("div", "card-head");
    topRow.style.marginBottom = "8px";
    const leftTitle = el("div", "");
    leftTitle.append(
      el("strong", "", cli.name),
      cli.company ? el("span", "muted", " — " + cli.company) : el("span", "", "")
    );

    const actions = el("div", "btn-group");
    const btnEdit = el("button", "btn btn-green btn-sm", "Modifica");
    btnEdit.onclick = () => openClientModal(cli.id);
    const btnPrintAll = el("button", "btn btn-light btn-sm", "Stampa Storico");
    btnPrintAll.onclick = () => printClientOrdersHistory(cli.name, cliOrders.map(x => x.ord));
    const btnDel = el("button", "btn btn-danger btn-sm", "Elimina");
    btnDel.onclick = () => deleteClient(cli.id);
    actions.append(btnEdit, btnPrintAll, btnDel);
    topRow.append(leftTitle, actions);
    card.appendChild(topRow);

    // Griglia anagrafica accoppiata (2 colonne per riga)
    const infoGrid = el("div", "");
    infoGrid.style.display = "grid";
    infoGrid.style.gridTemplateColumns = "1fr 1fr";
    infoGrid.style.gap = "6px 16px";
    infoGrid.style.fontSize = "13px";
    infoGrid.style.padding = "8px";
    infoGrid.style.background = "#f8fafc";
    infoGrid.style.borderRadius = "6px";
    infoGrid.style.marginBottom = "10px";

    const mkField = (lbl, val) => {
      const d = el("div", "");
      d.innerHTML = "<span style='color:#64748b;font-weight:600;'>" + lbl + ":</span> " + (val || "-");
      return d;
    };

    infoGrid.append(
      mkField("Nome cliente (insegna)", cli.name),
      mkField("Società", cli.company),
      mkField("Indirizzo", cli.address),
      mkField("Città", cli.city),
      mkField("Giorno chiusura", cli.closingDay),
      mkField("Orario di lavoro", cli.workHours),
      mkField("Nome referente", cli.contactName),
      mkField("Contatto telefonico", cli.phone)
    );
    card.appendChild(infoGrid);

    // Storico ordini del cliente
    const histWrap = el("div", "");
    const histTitle = el("div", "", "Storico Ordini (" + cliOrders.length + ")");
    histTitle.style.fontSize = "13px";
    histTitle.style.fontWeight = "700";
    histTitle.style.marginBottom = "6px";
    histWrap.appendChild(histTitle);

    if (!cliOrders.length) {
      histWrap.appendChild(el("p", "muted", "Nessun ordine registrato per questo cliente."));
    } else {
      cliOrders.forEach(({ ord, idx }) => {
        const orow = el("div", "row-item");
        orow.style.padding = "6px 8px";
        orow.style.fontSize = "13px";
        if (ord.done) orow.style.opacity = "0.75";
        const itemsList = Array.isArray(ord.items) && ord.items.length
          ? ord.items
          : [{ beer: ord.beer, format: ord.format, qty: ord.qty }];
        const desc = itemsList.map(it => it.qty + "x " + it.beer + " (" + it.format + ")").join(" | ");
        const l = el("div", "");
        l.append(
          el("strong", "", (ord.date || "-") + " — "),
          el("span", "", desc),
          ord.done ? el("span", "badge ok", " ✓ Consegnato") : el("span", "", "")
        );
        const rt = el("div", "btn-group");
        const bPr = el("button", "btn btn-light btn-sm", "Stampa");
        bPr.onclick = () => printSingleOrder(ord);
        const bEd = el("button", "btn btn-green btn-sm", "Modifica");
        bEd.onclick = () => openEditOrderModal(idx);
        const bDl = el("button", "btn btn-danger btn-sm", "Elimina");
        bDl.onclick = () => deleteOrder(idx);
        rt.append(bPr, bEd, bDl);
        orow.append(l, rt);
        histWrap.appendChild(orow);
      });
    }
    card.appendChild(histWrap);
    dirCard.appendChild(card);
  });
}

function renderClientEmptyKegsSection() {
  const ordersBox = document.getElementById("ordersList");
  if (!ordersBox || !ordersBox.parentElement) return;
  const sec = ordersBox.parentElement;

  let kegCard = document.getElementById("clientEmptyKegsCard");
  if (!kegCard) {
    kegCard = el("div", "card mt-3");
    kegCard.id = "clientEmptyKegsCard";
    sec.parentElement ? sec.parentElement.appendChild(kegCard) : sec.appendChild(kegCard);
  }
  kegCard.innerHTML = "";

  const head = el("div", "card-head");
  const totalOut = (appState.clientKegs || []).reduce((s, k) => s + Number(k.qty || 0), 0);
  head.append(el("h3", "", "Fusti vuoti"), el("span", "badge ok", totalOut + " fusti presso clienti"));
  kegCard.appendChild(head);

  if (!Array.isArray(appState.clientKegs) || !appState.clientKegs.length) {
    kegCard.appendChild(el("p", "muted", "Nessun fusto in acciaio attualmente presso clienti."));
    return;
  }

  const tblHead = el("div", "row-item");
  tblHead.style.fontWeight = "700";
  tblHead.style.background = "#f1f5f9";
  tblHead.append(
    el("span", "", "Data • Cliente • Tipologia Fusto Acciaio • Quantità"),
    el("span", "", "Azione")
  );
  kegCard.appendChild(tblHead);

  appState.clientKegs.forEach((k, idx) => {
    const row = el("div", "row-item row-amber");
    const info = el("div", "");
    const dt = k.date || "-";
    info.append(
      el("strong", "", k.client),
      el("span", "muted", " — " + dt + " • Fusto Acciaio " + k.format + " • " + Number(k.qty || 0) + " pz")
    );
    const btnRet = el("button", "btn btn-sm", "Resi in Birrificio");
    btnRet.style.background = "#ea580c";
    btnRet.style.color = "#ffffff";
    btnRet.style.border = "none";
    btnRet.onclick = async () => {
      await returnClientSteelKegRow(idx);
    };
    row.append(info, btnRet);
    kegCard.appendChild(row);
  });
}

async function returnClientSteelKegRow(idx) {
  const k = (appState.clientKegs || [])[idx];
  if (!k) return;
  if (!confirm("Confermi il rientro di " + k.qty + " fusti acciaio " + k.format + " dal cliente " + k.client + "?")) return;
  const stockKey = "Fusti Acciaio " + String(k.format || "").replace("Acciaio ", "").trim();
  appState.emptyStock[stockKey] = (appState.emptyStock[stockKey] || 0) + Number(k.qty || 0);
  appState.clientKegs.splice(idx, 1);
  renderAll();
  await saveToCloud();
}

function renderOrders() {
  const box = document.getElementById("ordersList"); if (!box) return; box.innerHTML = "";
  if (!appState.orders.length) {
    box.appendChild(el("p", "muted", "Nessun ordine registrato."));
    renderClientsDirectorySection();
    renderClientEmptyKegsSection();
    return;
  }
  appState.orders.forEach((o, i) => {
    const row = el("div", "row-item"); if (o.done) row.style.opacity = "0.55";
    const l = el("div", "");
    const itemsList = Array.isArray(o.items) && o.items.length
      ? o.items
      : [{ beer: o.beer, format: o.format, qty: o.qty }];
    const desc = itemsList.map(it => it.qty + "x " + it.beer + " — " + it.format).join(" | ");
    l.append(el("strong", "", o.client + (o.date ? " (" + o.date + ")" : "")), el("div", "muted", desc));
    const rt = el("div", "btn-group");
    if (!o.done) {
      const b = el("button", "btn btn-green btn-sm", "Consegnato");
      b.onclick = () => completeOrder(i);
      rt.appendChild(b);
    } else {
      rt.appendChild(el("span", "badge ok", "✓ Consegnato"));
    }
    const bEd = el("button", "btn btn-light btn-sm", "Modifica");
    bEd.onclick = () => openEditOrderModal(i);
    rt.appendChild(bEd);
    const bPr = el("button", "btn btn-light btn-sm", "Stampa");
    bPr.onclick = () => printSingleOrder(o);
    rt.appendChild(bPr);
    const del = el("button", "btn btn-danger btn-sm", "Elimina");
    del.onclick = () => deleteOrder(i);
    rt.appendChild(del);
    row.append(l, rt);
    box.appendChild(row);
  });
  renderClientsDirectorySection();
  renderClientEmptyKegsSection();
}

async function saveOrder() {
  const editIdxVal = document.getElementById("ordEditIndex")?.value;
  const isEditing = editIdxVal !== undefined && editIdxVal !== "";
  const editIdx = isEditing ? Number(editIdxVal) : -1;

  const selVal = document.getElementById("ordClientSelect")?.value.trim() || "";
  const inpVal = document.getElementById("ordClient")?.value.trim() || "";
  const clientName = registerClientName(inpVal || selVal);
  if (!clientName) {
    alert("Seleziona o inserisci il nome del cliente.");
    return;
  }

  const rows = Array.from(document.querySelectorAll("#ordItemsRows .ord-item-row"));
  const items = [];
  if (rows.length) {
    rows.forEach(r => {
      const beer = r.querySelector(".ord-item-beer")?.value || "";
      const format = r.querySelector(".ord-item-format")?.value || "";
      const qty = Number(r.querySelector(".ord-item-qty")?.value || 0);
      if (beer && format && qty > 0) items.push({ beer, format, qty });
    });
  } else {
    const beer = document.getElementById("ordBeer")?.value || "";
    const format = document.getElementById("ordFormat")?.value || "";
    const qty = Number(document.getElementById("ordQty")?.value || 0);
    if (beer && format && qty > 0) items.push({ beer, format, qty });
  }

  if (!items.length) {
    alert("Inserisci almeno una referenza valida nell'ordine.");
    return;
  }

  const today = new Date().toISOString().split("T")[0];
  const notes = document.getElementById("ordNotes")?.value || "";

  if (isEditing && editIdx >= 0 && appState.orders[editIdx]) {
    const oldOrd = appState.orders[editIdx];
    const orderId = oldOrd.id || ("ord_" + Date.now());
    const ordDate = oldOrd.date || today;
    appState.orders[editIdx] = {
      ...oldOrd,
      id: orderId,
      date: ordDate,
      client: clientName,
      beer: items[0].beer,
      format: items[0].format,
      qty: items[0].qty,
      items,
      notes
    };
    syncOrderKegs(orderId, ordDate, clientName, items);
  } else {
    const orderId = "ord_" + Date.now();
    appState.orders.unshift({
      id: orderId,
      date: today,
      client: clientName,
      beer: items[0].beer,
      format: items[0].format,
      qty: items[0].qty,
      items,
      notes,
      done: false
    });
    syncOrderKegs(orderId, today, clientName, items);
  }

  const editIdxInp = document.getElementById("ordEditIndex");
  if (editIdxInp) editIdxInp.value = "";
  closeModal("orderModal");
  renderAll();
  await saveToCloud();
}

async function completeOrder(i) {
  const o = appState.orders[i];
  if (!o) return;
  o.done = true;
  const itemsList = Array.isArray(o.items) && o.items.length
    ? o.items
    : [{ beer: o.beer, format: o.format, qty: o.qty }];
  itemsList.forEach(it => {
    const fin = appState.finished.find(x => x.beer === it.beer && x.format.includes(String(it.format || "").split(" (")[0]));
    if (fin) fin.qty = Math.max(0, fin.qty - Number(it.qty || 0));
  });
  renderAll();
  await saveToCloud();
}

async function deleteOrder(i) {
  const o = appState.orders[i];
  if (!o) return;
  if (!confirm('Vuoi eliminare questo ordine per "' + o.client + '"?')) return;
  if (o.id && Array.isArray(appState.clientKegs)) {
    appState.clientKegs = appState.clientKegs.filter(k => k.orderId !== o.id);
  }
  appState.orders.splice(i, 1);
  renderAll();
  await saveToCloud();
}
function exportBackup() { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(appState, null, 2)], { type: "application/json" })); a.download = "backup-birrificio-tsunami.json"; a.click(); }

function initApp() {
  replaceHeaderBeerIconWithLogo();
  renameCantinaTabLabel();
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
  bind("btnOpenOrder", "onclick", openNewOrderModal);
  bind("btnDashNewOrder", "onclick", openNewOrderModal);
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
  bind("btnCartPrintPdf", "onclick", printCartPdf);
  bind("btnCartSendOrder", "onclick", printCartPdf);
  const oldBtnCartReceive = document.getElementById("btnCartReceiveOrder");
  if (oldBtnCartReceive && oldBtnCartReceive.parentNode) oldBtnCartReceive.parentNode.removeChild(oldBtnCartReceive);
  bind("btnCartDeleteDraft", "onclick", deleteCartDraft);
  bind("btnCartAddItem", "onclick", addCartManualItem);

  const rawCatSel = document.getElementById("rawCat");
  const rawSubWrap = document.getElementById("rawSubcatWrap");
  const syncRawSubcat = () => {
    if (rawSubWrap && rawCatSel) rawSubWrap.style.display = rawCatSel.value === "Malto" ? "" : "none";
  };
  if (rawCatSel) {
    rawCatSel.addEventListener("change", syncRawSubcat);
    syncRawSubcat();
  }

  document.querySelectorAll('input[name="modalitaCotta"]').forEach(r => {
    r.addEventListener("change", () => {
      if (!supBaseRecipeSnapshot) {
        const key = document.getElementById("supBeerSelect")?.value;
        const rec = (appState.recipes && appState.recipes[key]) || { malts: [], hops: [], yeasts: [], others: [] };
        supBaseRecipeSnapshot = cloneRecipeIngredients(rec);
      }
      applyMultiplierToSnapshot(supBaseRecipeSnapshot, getSelectedBatchMultiplier());
    });
  });

  loadFromCloud();
  setTimeout(() => { renderRecipes(); renderSupplierOrders(); renderCartSection(); }, 350);
}
initApp();
