import { useState, useEffect, useRef } from "react";

// ── Storage ───────────────────────────────────────────────────
const load = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// ── Utils ─────────────────────────────────────────────────────
const FREIGHT = { air: 8.5, sea: 48, land: 25 };
const uid = () => Math.random().toString(36).substr(2, 9);
const cbm = (l, w, h) => l && w && h ? +((+l * +w * +h) / 1e6).toFixed(4) : 0;
const TYPE_ICON = { air: "✈️", sea: "🚢", land: "🚛" };
const STATUS = {
  Draft:    { color: "#F59E0B", bg: "rgba(245,158,11,0.12)",    dot: "#F59E0B" },
  Shipped:  { color: "#22D3EE", bg: "rgba(34,211,238,0.12)",   dot: "#22D3EE" },
  Received: { color: "#34D399", bg: "rgba(52,211,153,0.12)",   dot: "#34D399" },
};

// Design tokens
const C = {
  bg:       "#0B0F1A",
  surface:  "#111827",
  card:     "#151D2E",
  border:   "rgba(255,255,255,0.06)",
  borderHi: "rgba(255,255,255,0.12)",
  accent:   "#6366F1",   // indigo
  accentLo: "rgba(99,102,241,0.15)",
  cyan:     "#22D3EE",
  cyanLo:   "rgba(34,211,238,0.12)",
  green:    "#34D399",
  amber:    "#F59E0B",
  text:     "#F1F5F9",
  textSub:  "#64748B",
  textMid:  "#94A3B8",
};

function totals(ship, products) {
  let CV = 0, K = 0, cost = 0;
  (ship.items || []).forEach(it => {
    const p = products.find(x => x.id === it.productId); if (!p) return;
    const ctns = +it.cartons || 0, units = ctns * (+p.unitsPerCarton || 0);
    CV += cbm(p.l, p.w, p.h) * ctns;
    K  += (+p.cartonWeight || 0) * ctns;
    cost += units * (+p.unitCost || 0);
  });
  const freight = ship.type === "air" ? K * FREIGHT.air : ship.type === "sea" ? CV * FREIGHT.sea : CV * FREIGHT.land;
  return { cbm: CV.toFixed(3), kg: K.toFixed(1), goods: cost.toFixed(2), freight: freight.toFixed(2), total: (cost + freight).toFixed(2) };
}

// ── App ───────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab]           = useState(0);
  const [products, setProducts] = useState(() => load("fba_products", []));
  const [shipments, setShipments] = useState(() => load("fba_shipments", []));
  const [modal, setModal]       = useState(null);

  useEffect(() => save("fba_products",  products),  [products]);
  useEffect(() => save("fba_shipments", shipments), [shipments]);

  const closeModal = () => setModal(null);

  return (
    <div style={S.root}>
      {/* Background glow orbs */}
      <div style={S.orb1} />
      <div style={S.orb2} />

      {/* Sidebar */}
      <nav style={S.sidebar}>
        <div style={S.brand}>
          <div style={S.brandMark}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white" opacity="0.9">
              <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm13.5-9l1.96 2.5H17V9.5h2.5zm-1.5 9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
            </svg>
          </div>
          <div>
            <div style={S.brandName}>FBA Manager</div>
            <div style={S.brandSub}>Logistics Hub</div>
          </div>
        </div>

        <div style={S.navGroup}>
          {[["⊞","Dashboard",0],["◫","Products",1],["⟁","Shipments",2]].map(([ic,lb,i]) => (
            <button key={i} onClick={() => setTab(i)} style={{ ...S.navItem, ...(tab===i ? S.navActive : {}) }}>
              <span style={{ fontSize: 15, width: 20, textAlign: "center" }}>{ic}</span>
              <span>{lb}</span>
              {tab === i && <div style={S.activeLine} />}
            </button>
          ))}
        </div>

        <div style={{ marginTop: "auto" }}>
          <div style={S.ratePanel}>
            <div style={S.ratePanelTitle}>LIVE RATES</div>
            {[["✈️","Air",`$${FREIGHT.air}/kg`],[" 🚢","Sea",`$${FREIGHT.sea}/CBM`],["🚛","Land",`$${FREIGHT.land}/CBM`]].map(([ic,lb,v]) => (
              <div key={lb} style={S.rateRow}>
                <span style={{ color: C.textMid, fontSize: 12 }}>{ic} {lb}</span>
                <span style={{ color: C.cyan, fontWeight: 700, fontSize: 12 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </nav>

      {/* Main */}
      <main style={S.main}>
        {tab === 0 && <Dashboard products={products} shipments={shipments} onTab={setTab} />}
        {tab === 1 && <ProductsPage products={products} setProducts={setProducts} onModal={setModal} />}
        {tab === 2 && <ShipmentsPage shipments={shipments} setShipments={setShipments} products={products} onModal={setModal} />}
      </main>

      {modal?.type === "product"  && <ProductModal  product={modal.data}  onSave={p => { setProducts(prev  => modal.data ? prev.map(x  => x.id === p.id ? p : x) : [...prev,  { ...p, id: uid() }]); closeModal(); }} onClose={closeModal} />}
      {modal?.type === "shipment" && <ShipmentModal shipment={modal.data} products={products} onSave={s => { setShipments(prev => modal.data ? prev.map(x => x.id === s.id ? s : x) : [...prev, { ...s, id: uid() }]); closeModal(); }} onClose={closeModal} />}
      {modal?.type === "detail"   && <DetailModal   shipment={modal.data} products={products} onClose={closeModal} onEmail={() => setModal({ type: "email", data: modal.data })} />}
      {modal?.type === "email"    && <EmailModal    shipment={modal.data} products={products} onClose={closeModal} />}
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────
function Dashboard({ products, shipments, onTab }) {
  const allT   = shipments.map(s => totals(s, products));
  const spend  = allT.reduce((a, t) => a + +t.total, 0);
  const tCBM   = allT.reduce((a, t) => a + +t.cbm,   0);

  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div>
          <div style={S.pageTitle}>Dashboard</div>
          <div style={S.pageSub}>{new Date().toLocaleDateString("en-US", { weekday:"long", month:"long", day:"numeric", year:"numeric" })}</div>
        </div>
      </div>

      {/* Hero metrics */}
      <div style={S.heroRow}>
        <div style={{ ...S.heroCard, background: "linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)", boxShadow: "0 8px 32px rgba(79,70,229,0.35)" }}>
          <div style={S.heroEyebrow}>Total Spend</div>
          <div style={S.heroNum}>${spend.toLocaleString("en", { maximumFractionDigits: 0 })}</div>
          <div style={S.heroNote}>{shipments.length} shipments tracked</div>
        </div>
        <div style={{ ...S.heroCard, background: "linear-gradient(135deg, #0891B2 0%, #0E7490 100%)", boxShadow: "0 8px 32px rgba(8,145,178,0.35)" }}>
          <div style={S.heroEyebrow}>Total Volume</div>
          <div style={S.heroNum}>{tCBM.toFixed(2)} <span style={{ fontSize: 20, fontWeight: 400 }}>m³</span></div>
          <div style={S.heroNote}>cubic meters shipped</div>
        </div>
      </div>

      {/* Stat pills */}
      <div style={S.pillRow}>
        {[
          ["📦", "Products",   products.length,                                    "#6366F1", () => onTab(1)],
          ["🟡", "Draft",      shipments.filter(s=>s.status==="Draft").length,    "#F59E0B", () => onTab(2)],
          ["🔵", "In Transit", shipments.filter(s=>s.status==="Shipped").length,  "#22D3EE", () => onTab(2)],
          ["🟢", "Received",   shipments.filter(s=>s.status==="Received").length, "#34D399", () => onTab(2)],
        ].map(([ic, lb, val, color, fn]) => (
          <button key={lb} onClick={fn} style={S.pill}>
            <div style={{ ...S.pillDot, background: color }} />
            <div style={S.pillVal}>{val}</div>
            <div style={S.pillLabel}>{lb}</div>
          </button>
        ))}
      </div>

      {/* Recent */}
      {shipments.length > 0 && (
        <div style={S.glassCard}>
          <div style={S.cardHeader}>
            <div style={S.cardTitle}>Recent Shipments</div>
            <button style={S.linkBtn} onClick={() => onTab(2)}>See all →</button>
          </div>
          {shipments.slice(-5).reverse().map(s => {
            const t = totals(s, products);
            const st = STATUS[s.status] || STATUS.Draft;
            return (
              <div key={s.id} style={S.recentRow}>
                <div style={{ ...S.typeChip }}>{TYPE_ICON[s.type] || "📦"}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: C.text }}>{s.planId || "No ID"}</div>
                  <div style={{ fontSize: 12, color: C.textSub, marginTop: 2 }}>{s.date} · {s.destination}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 800, fontSize: 15, color: C.text }}>${t.total}</div>
                  <span style={{ ...S.badge, background: st.bg, color: st.color }}>{s.status}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {shipments.length === 0 && products.length === 0 && (
        <div style={S.emptyHero}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>⚓</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: C.text, marginBottom: 8 }}>Welcome to FBA Manager</div>
          <div style={{ color: C.textSub, marginBottom: 28 }}>Start by adding your first product</div>
          <button style={S.cta} onClick={() => onTab(1)}>+ Add First Product</button>
        </div>
      )}
    </div>
  );
}

// ── Products Page ─────────────────────────────────────────────
function ProductsPage({ products, setProducts, onModal }) {
  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div>
          <div style={S.pageTitle}>Products</div>
          <div style={S.pageSub}>{products.length} items in catalog</div>
        </div>
        <button style={S.addBtn} onClick={() => onModal({ type:"product", data:null })}>+ Add Product</button>
      </div>

      {products.length === 0
        ? <Empty icon="📦" text="No products yet" sub='Click "+ Add Product" to get started' />
        : <div style={S.cardGrid}>
          {products.map(p => {
            const c = cbm(p.l, p.w, p.h);
            return (
              <div key={p.id} style={S.productCard}>
                <div style={S.productHead}>
                  <div style={S.avatar}>{p.name?.[0]?.toUpperCase() || "P"}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={S.productName}>{p.name}</div>
                    <div style={S.mono}>ASIN: {p.asin || "—"}</div>
                    <div style={S.mono}>FNSKU: {p.fnsku || "—"}</div>
                  </div>
                </div>
                <div style={S.hairline} />
                <div style={S.statGrid4}>
                  {[["CBM",`${c} m³`],["Weight",`${p.cartonWeight||0} kg`],["Units/Ctn",p.unitsPerCarton||0],["$/Unit",`$${p.unitCost||0}`]].map(([l,v]) => (
                    <div key={l} style={S.miniStat}>
                      <div style={S.miniStatVal}>{v}</div>
                      <div style={S.miniStatLabel}>{l}</div>
                    </div>
                  ))}
                </div>
                <div style={S.rowActions}>
                  <button style={{ ...S.ghostBtn, flex: 1 }} onClick={() => onModal({ type:"product", data:p })}>Edit</button>
                  <button style={S.dangerBtn} onClick={() => setProducts(prev => prev.filter(x => x.id !== p.id))}>Delete</button>
                </div>
              </div>
            );
          })}
        </div>}
    </div>
  );
}

// ── Shipments Page ────────────────────────────────────────────
function ShipmentsPage({ shipments, setShipments, products, onModal }) {
  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div>
          <div style={S.pageTitle}>Shipments</div>
          <div style={S.pageSub}>{shipments.length} total shipments</div>
        </div>
        <button style={S.addBtn} onClick={() => onModal({ type:"shipment", data:null })}>+ New Shipment</button>
      </div>

      {shipments.length === 0
        ? <Empty icon="🚢" text="No shipments yet" sub='Click "+ New Shipment" to create one' />
        : <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {shipments.map(s => {
            const t  = totals(s, products);
            const st = STATUS[s.status] || STATUS.Draft;
            return (
              <div key={s.id} style={S.shipRow}>
                <div style={S.shipLeft}>
                  <div style={S.typeChip}>{TYPE_ICON[s.type] || "📦"}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: C.text }}>{s.planId || "No ID"}</div>
                    <div style={{ fontSize: 12, color: C.textSub, marginTop: 3 }}>{s.date} · {s.destination} · {(s.address||"").slice(0,30)}</div>
                    {s.labels?.length > 0 && <div style={{ fontSize: 11, color: C.cyan, marginTop: 4, fontWeight: 600 }}>📎 {s.labels.length} label{s.labels.length>1?"s":""}</div>}
                  </div>
                </div>
                <div style={S.shipMid}>
                  {[["CBM",`${t.cbm} m³`],["KG",t.kg],["Total",`$${t.total}`]].map(([l,v]) => (
                    <div key={l} style={{ textAlign:"center" }}>
                      <div style={{ fontWeight:800, color:C.text, fontSize:15 }}>{v}</div>
                      <div style={{ fontSize:11, color:C.textSub, marginTop:2 }}>{l}</div>
                    </div>
                  ))}
                </div>
                <div style={S.shipRight}>
                  <span style={{ ...S.badge, background:st.bg, color:st.color }}>{s.status}</span>
                  <button style={S.ghostBtn} onClick={() => onModal({ type:"detail",   data:s })}>Details</button>
                  <button style={S.ghostBtn} onClick={() => onModal({ type:"shipment", data:s })}>Edit</button>
                  <button style={S.dangerBtn} onClick={() => setShipments(prev => prev.filter(x => x.id !== s.id))}>Delete</button>
                </div>
              </div>
            );
          })}
        </div>}
    </div>
  );
}

// ── Detail Modal ──────────────────────────────────────────────
function DetailModal({ shipment, products, onClose, onEmail }) {
  const t = totals(shipment, products);
  return (
    <Overlay onClose={onClose}>
      <MHead title={`${TYPE_ICON[shipment.type]} ${shipment.planId || "Shipment"}`} onClose={onClose} />
      <div style={S.mbody}>
        <div style={S.detailGrid}>
          {[["Shipping Plan ID",shipment.planId],["Date",shipment.date],["Destination",shipment.destination],["Type",shipment.type],["Status",shipment.status],["Address",shipment.address]].filter(([,v])=>v).map(([l,v])=>(
            <div key={l} style={S.detailCell}><div style={S.detailLabel}>{l}</div><div style={S.detailVal}>{v}</div></div>
          ))}
        </div>

        <div style={S.sec}>📎 Labels</div>
        {shipment.labels?.length > 0
          ? <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:16 }}>
              {shipment.labels.map((lb,i) => <a key={i} href={lb.url} target="_blank" rel="noreferrer" style={S.labelChip}>📄 {lb.name}</a>)}
            </div>
          : <div style={{ color:C.textSub, fontSize:13, marginBottom:16 }}>No labels uploaded.</div>}

        <div style={S.sec}>Products</div>
        <div style={{ overflowX:"auto" }}>
          <table style={S.table}>
            <thead><tr>{["Product","Carton","KG/Ctn","Units/Ctn","Cartons","Units","Cost"].map(h=><th key={h} style={S.th}>{h}</th>)}</tr></thead>
            <tbody>
              {(shipment.items||[]).map((item,i)=>{
                const p=products.find(x=>x.id===item.productId); if(!p) return null;
                const ctns=+item.cartons||0, units=ctns*(+p.unitsPerCarton||0);
                return(
                  <tr key={i} style={S.trow}>
                    <td style={S.td}>{p.name}</td>
                    <td style={S.td}>{p.l}×{p.w}×{p.h}</td>
                    <td style={S.td}>{p.cartonWeight} kg</td>
                    <td style={S.td}>{p.unitsPerCarton}</td>
                    <td style={S.td}>{ctns}</td>
                    <td style={{ ...S.td, color:C.green, fontWeight:700 }}>{units}</td>
                    <td style={{ ...S.td, color:C.cyan,  fontWeight:700 }}>${(units*(+p.unitCost||0)).toFixed(0)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div style={S.sumBox}>
          {[["Total CBM",`${t.cbm} m³`],["Total Weight",`${t.kg} kg`],["Goods Cost",`$${t.goods}`],[`Freight (${TYPE_ICON[shipment.type]})`,`$${t.freight}`]].map(([l,v])=>(
            <div key={l} style={S.sumRow}><span style={{ color:C.textSub }}>{l}</span><span style={{ fontWeight:600, color:C.textMid }}>{v}</span></div>
          ))}
          <div style={{ ...S.sumRow, borderTop:`1px solid ${C.border}`, paddingTop:12, marginTop:4 }}>
            <span style={{ fontWeight:700, fontSize:16, color:C.text }}>💰 Total</span>
            <span style={{ fontWeight:800, fontSize:22, color:C.accent }}>$  {t.total}</span>
          </div>
        </div>

        <div style={S.mfooter}>
          <button style={S.cancelBtn} onClick={onClose}>Close</button>
          <button style={S.saveBtn}   onClick={onEmail}>✉️ Compose Email</button>
        </div>
      </div>
    </Overlay>
  );
}

// ── Email Modal ───────────────────────────────────────────────
function EmailModal({ shipment, products, onClose }) {
  const t = totals(shipment, products);
  const [type, setType] = useState("supplier");
  const [copied, setCopied] = useState(false);

  const lines = (shipment.items||[]).map(it => {
    const p = products.find(x=>x.id===it.productId); if(!p) return null;
    const ctns=+it.cartons||0, units=ctns*(+p.unitsPerCarton||0);
    return `  • ${p.name} (ASIN: ${p.asin||"—"}) — ${ctns} cartons / ${units} units`;
  }).filter(Boolean).join("\n");

  const totalCtns  = (shipment.items||[]).reduce((a,i)=>a+(+i.cartons||0),0);
  const totalUnits = (shipment.items||[]).reduce((a,it)=>{ const p=products.find(x=>x.id===it.productId); return a+(+it.cartons||0)*(+p?.unitsPerCarton||0); },0);

  const supplierBody = `Subject: Purchase Order — Shipping Plan ${shipment.planId||"—"}

Dear Supplier,

I hope this message finds you well. Please find below the details for our upcoming shipment.

SHIPMENT DETAILS
────────────────────────────────────────
Shipping Plan ID : ${shipment.planId||"—"}
Destination      : ${shipment.destination} — ${shipment.address||"—"}
Ship Date        : ${shipment.date||"—"}
Transport Type   : ${shipment.type?.toUpperCase()||"—"}

PRODUCTS
────────────────────────────────────────
${lines}

TOTALS
────────────────────────────────────────
Total Cartons    : ${totalCtns}
Total Units      : ${totalUnits}
Total CBM        : ${t.cbm} m³
Total Weight     : ${t.kg} kg
Goods Value      : $${t.goods}

Please prepare the goods and ensure each carton is labeled with the correct FNSKU barcode.
Kindly confirm receipt of this order and provide an estimated production completion date.

Best regards,
[Your Name]
[Your Company]`;

  const forwarderBody = `Subject: Booking Request — Shipping Plan ${shipment.planId||"—"}

Dear Freight Forwarder,

Please find below the shipment details for our upcoming booking.

SHIPMENT INFORMATION
────────────────────────────────────────
Shipping Plan ID : ${shipment.planId||"—"}
Origin           : [Supplier City, Country]
Destination      : ${shipment.destination} — ${shipment.address||"—"}
Ready to Ship    : ${shipment.date||"—"}
Transport Type   : ${shipment.type?.toUpperCase()||"—"}

CARGO DETAILS
────────────────────────────────────────
${lines}

Total Cartons    : ${totalCtns}
Total Units      : ${totalUnits}
Total CBM        : ${t.cbm} m³
Total Weight     : ${t.kg} kg

AMAZON REQUIREMENTS
────────────────────────────────────────
• All cartons must carry FBA shipment labels
• No mixed SKU cartons
• Pallet requirements per Amazon FBA guidelines

Please provide a quote and booking confirmation at your earliest convenience.

Best regards,
[Your Name]
[Your Company]
[Phone Number]`;

  const body = type === "supplier" ? supplierBody : forwarderBody;

  const copy = () => {
    navigator.clipboard.writeText(body).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  return (
    <Overlay onClose={onClose}>
      <MHead title="✉️ Compose Email" onClose={onClose} />
      <div style={S.mbody}>
        <div style={S.grouplabel}>Recipient</div>
        <div style={S.seg}>
          <button onClick={() => setType("supplier")}  style={{ ...S.segBtn, ...(type==="supplier"  ? S.segActive : {}) }}>🏭 Supplier</button>
          <button onClick={() => setType("forwarder")} style={{ ...S.segBtn, ...(type==="forwarder" ? S.segActive : {}) }}>🚢 Freight Forwarder</button>
        </div>
        <div style={S.grouplabel}>Preview</div>
        <div style={S.emailBox}>
          <pre style={S.emailPre}>{body}</pre>
        </div>
        <div style={S.mfooter}>
          <button style={S.cancelBtn} onClick={onClose}>Close</button>
          <button style={S.saveBtn}   onClick={copy}>{copied ? "✅ Copied!" : "📋 Copy to Clipboard"}</button>
        </div>
      </div>
    </Overlay>
  );
}

// ── Product Modal ─────────────────────────────────────────────
function ProductModal({ product, onSave, onClose }) {
  const [f, setF] = useState(product || { name:"",asin:"",fnsku:"",l:"",w:"",h:"",cartonWeight:"",unitsPerCarton:"",unitCost:"" });
  const set = (k,v) => setF(p=>({...p,[k]:v}));
  const c = cbm(f.l,f.w,f.h);
  return (
    <Overlay onClose={onClose}>
      <MHead title={product?"Edit Product":"New Product"} onClose={onClose}/>
      <div style={S.mbody}>
        <FL>Product Name</FL><FI value={f.name}  onChange={v=>set("name",v)}  ph="Product name" span />
        <div style={S.r2}>
          <div><FL>ASIN</FL><FI value={f.asin}  onChange={v=>set("asin",v)}  ph="B0XXXXXX"/></div>
          <div><FL>FNSKU</FL><FI value={f.fnsku} onChange={v=>set("fnsku",v)} ph="X00XXXXXX"/></div>
        </div>
        <div style={S.grouplabel}>📐 Master Carton Dimensions (cm)</div>
        <div style={S.r3}>
          <div><FL>Length</FL><FI value={f.l} onChange={v=>set("l",v)} type="number" ph="0"/></div>
          <div><FL>Width</FL><FI  value={f.w} onChange={v=>set("w",v)} type="number" ph="0"/></div>
          <div><FL>Height</FL><FI value={f.h} onChange={v=>set("h",v)} type="number" ph="0"/></div>
        </div>
        {c>0 && <div style={S.calcChip}>📦 CBM per carton: {c} m³</div>}
        <div style={S.grouplabel}>⚖️ Weight & Contents</div>
        <div style={S.r2}>
          <div><FL>Carton Weight (kg)</FL><FI value={f.cartonWeight}   onChange={v=>set("cartonWeight",v)}   type="number" ph="0"/></div>
          <div><FL>Units per Carton</FL><FI   value={f.unitsPerCarton} onChange={v=>set("unitsPerCarton",v)} type="number" ph="0"/></div>
        </div>
        <div style={S.grouplabel}>💵 Cost</div>
        <FL>Unit Cost ($)</FL><FI value={f.unitCost} onChange={v=>set("unitCost",v)} type="number" ph="0.00" span/>
        <div style={S.mfooter}>
          <button style={S.cancelBtn} onClick={onClose}>Cancel</button>
          <button style={S.saveBtn}   onClick={()=>onSave(f)}>Save Product</button>
        </div>
      </div>
    </Overlay>
  );
}

// ── Shipment Modal ────────────────────────────────────────────
function ShipmentModal({ shipment, products, onSave, onClose }) {
  const [f, setF] = useState(shipment || { planId:"",date:"",type:"sea",destination:"FBA",address:"",status:"Draft",items:[],labels:[] });
  const set = (k,v) => setF(p=>({...p,[k]:v}));
  const t = totals(f, products);
  const fileRef = useRef();

  const addItem  = () => products.length>0 && set("items",[...f.items,{productId:products[0].id,cartons:1}]);
  const updItem  = (i,k,v) => { const items=[...f.items]; items[i]={...items[i],[k]:v}; set("items",items); };
  const rmItem   = i => set("items",f.items.filter((_,idx)=>idx!==i));
  const onUpload = e => { const files=Array.from(e.target.files); set("labels",[...(f.labels||[]),...files.map(fl=>({name:fl.name,url:URL.createObjectURL(fl)}))]); };

  return (
    <Overlay onClose={onClose}>
      <MHead title={shipment?"Edit Shipment":"New Shipment"} onClose={onClose}/>
      <div style={S.mbody}>
        <FL>Shipping Plan ID</FL><FI value={f.planId} onChange={v=>set("planId",v)} ph="FBA..." span/>
        <div style={S.r2}>
          <div><FL>Ship Date</FL><FI value={f.date} onChange={v=>set("date",v)} type="date"/></div>
          <div><FL>Status</FL><FS value={f.status} onChange={v=>set("status",v)} opts={["Draft","Shipped","Received"]}/></div>
        </div>

        <div style={S.grouplabel}>🚚 Transport Type</div>
        <div style={S.seg}>
          {[["sea","🚢 Sea"],["air","✈️ Air"],["land","🚛 Land"]].map(([v,l])=>(
            <button key={v} onClick={()=>set("type",v)} style={{ ...S.segBtn, ...(f.type===v?S.segActive:{}) }}>{l}</button>
          ))}
        </div>

        <div style={S.r2}>
          <div><FL>Destination</FL><FS value={f.destination} onChange={v=>set("destination",v)} opts={["FBA","AWD"]}/></div>
          <div style={{ flex:2 }}><FL>Warehouse Address</FL><FI value={f.address} onChange={v=>set("address",v)} ph="351 Balmorhea Dr..."/></div>
        </div>

        <div style={S.grouplabel}>📎 Shipment Labels</div>
        <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg" multiple style={{ display:"none" }} onChange={onUpload}/>
        <button style={S.uploadBtn} onClick={()=>fileRef.current.click()}>⬆️ Upload Labels (PDF / Image)</button>
        {f.labels?.length>0 && (
          <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginTop:10 }}>
            {f.labels.map((lb,i)=>(
              <div key={i} style={S.labelPill}>
                <span>📄 {lb.name.length>22?lb.name.slice(0,22)+"…":lb.name}</span>
                <button style={S.labelX} onClick={()=>set("labels",f.labels.filter((_,j)=>j!==i))}>✕</button>
              </div>
            ))}
          </div>
        )}

        <div style={S.grouplabel}>📦 Products in Shipment</div>
        {f.items.map((item,i)=>{
          const p=products.find(x=>x.id===item.productId);
          const units=p?(+item.cartons||0)*(+p.unitsPerCarton||0):0;
          return(
            <div key={i} style={S.itemRow}>
              <select style={{ ...S.fselect,flex:2 }} value={item.productId} onChange={e=>updItem(i,"productId",e.target.value)}>
                {products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <div style={{ display:"flex",flexDirection:"column",gap:3 }}>
                <span style={{ fontSize:10,color:C.textSub }}>Cartons</span>
                <input style={S.finputSm} type="number" value={item.cartons} onChange={e=>updItem(i,"cartons",e.target.value)}/>
              </div>
              {p && <div style={S.unitsBadge}>{units} units</div>}
              <button style={S.rmBtn} onClick={()=>rmItem(i)}>✕</button>
            </div>
          );
        })}
        <button style={S.addItemBtn} onClick={addItem} disabled={products.length===0}>
          {products.length===0?"⚠️ Add products first":"+ Add Product"}
        </button>

        {f.items.length>0 && (
          <div style={S.sumBox}>
            {[["CBM",`${t.cbm} m³`],["Weight",`${t.kg} kg`],["Goods",`$${t.goods}`],["Freight",`$${t.freight}`]].map(([l,v])=>(
              <div key={l} style={S.sumRow}><span style={{ color:C.textSub }}>{l}</span><span style={{ fontWeight:600,color:C.textMid }}>{v}</span></div>
            ))}
            <div style={{ ...S.sumRow, borderTop:`1px solid ${C.border}`, paddingTop:12, marginTop:4 }}>
              <span style={{ fontWeight:700, color:C.text }}>💰 Total</span>
              <span style={{ fontWeight:800, fontSize:18, color:C.accent }}>${t.total}</span>
            </div>
          </div>
        )}

        <div style={S.mfooter}>
          <button style={S.cancelBtn} onClick={onClose}>Cancel</button>
          <button style={S.saveBtn}   onClick={()=>onSave(f)}>Save Shipment</button>
        </div>
      </div>
    </Overlay>
  );
}

// ── Shared micro-components ───────────────────────────────────
function Overlay({ children, onClose }) {
  return (
    <div style={S.overlay} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={S.modal}>{children}</div>
    </div>
  );
}
function MHead({ title, onClose }) {
  return (
    <div style={S.mhead}>
      <span style={{ fontSize:18, fontWeight:700, color:C.text }}>{title}</span>
      <button style={S.xBtn} onClick={onClose}>✕</button>
    </div>
  );
}
const FL = ({ children }) => <div style={S.flabel}>{children}</div>;
const FI = ({ value, onChange, type="text", ph, span }) => (
  <input style={{ ...S.finput, ...(span?{ width:"100%", boxSizing:"border-box" }:{}) }} type={type} value={value} placeholder={ph} onChange={e=>onChange(e.target.value)} />
);
const FS = ({ value, onChange, opts }) => (
  <select style={S.fselect} value={value} onChange={e=>onChange(e.target.value)}>
    {opts.map(o=><option key={o}>{o}</option>)}
  </select>
);
function Empty({ icon, text, sub }) {
  return (
    <div style={S.empty}>
      <div style={{ fontSize:52, marginBottom:14 }}>{icon}</div>
      <div style={{ fontSize:20, fontWeight:700, color:C.text, marginBottom:6 }}>{text}</div>
      <div style={{ color:C.textSub }}>{sub}</div>
    </div>
  );
}

// ── Design System ─────────────────────────────────────────────
const S = {
  // Root layout
  root: { display:"flex", minHeight:"100vh", background:C.bg, fontFamily:"-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif", color:C.text, position:"relative", overflow:"hidden" },
  orb1: { position:"fixed", top:-180, left:-120, width:500, height:500, borderRadius:"50%", background:"radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)", pointerEvents:"none", zIndex:0 },
  orb2: { position:"fixed", bottom:-200, right:-100, width:600, height:600, borderRadius:"50%", background:"radial-gradient(circle, rgba(34,211,238,0.10) 0%, transparent 70%)", pointerEvents:"none", zIndex:0 },

  // Sidebar
  sidebar: { width:230, background:"rgba(17,24,39,0.85)", backdropFilter:"blur(24px)", WebkitBackdropFilter:"blur(24px)", borderRight:`1px solid ${C.border}`, display:"flex", flexDirection:"column", padding:"24px 14px", gap:6, flexShrink:0, zIndex:10, position:"relative" },
  brand: { display:"flex", alignItems:"center", gap:10, padding:"0 8px 22px", borderBottom:`1px solid ${C.border}`, marginBottom:8 },
  brandMark: { width:36, height:36, background:"linear-gradient(135deg,#6366F1,#8B5CF6)", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 2px 12px rgba(99,102,241,0.45)", flexShrink:0 },
  brandName: { fontSize:14, fontWeight:700, color:C.text, letterSpacing:-0.2 },
  brandSub: { fontSize:10, color:C.textSub, marginTop:1, letterSpacing:0.3 },
  navGroup: { display:"flex", flexDirection:"column", gap:3 },
  navItem: { display:"flex", alignItems:"center", gap:10, padding:"9px 12px", borderRadius:10, border:"none", background:"transparent", cursor:"pointer", fontSize:13, fontWeight:500, color:C.textMid, textAlign:"left", position:"relative", transition:"all .15s" },
  navActive: { background:"rgba(99,102,241,0.12)", color:C.accent, fontWeight:700 },
  activeLine: { position:"absolute", right:0, top:"50%", transform:"translateY(-50%)", width:3, height:20, borderRadius:2, background:C.accent },
  ratePanel: { background:"rgba(255,255,255,0.03)", border:`1px solid ${C.border}`, borderRadius:14, padding:"14px 16px" },
  ratePanelTitle: { fontSize:9, fontWeight:800, color:C.textSub, letterSpacing:1.5, textTransform:"uppercase", marginBottom:10 },
  rateRow: { display:"flex", justifyContent:"space-between", padding:"4px 0" },

  // Main
  main: { flex:1, overflow:"auto", position:"relative", zIndex:5 },
  page: { padding:"36px 40px", maxWidth:980, margin:"0 auto" },
  pageHeader: { display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:28 },
  pageTitle: { fontSize:30, fontWeight:800, letterSpacing:-0.8, color:C.text },
  pageSub: { fontSize:13, color:C.textSub, marginTop:4 },

  // Dashboard
  heroRow: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14 },
  heroCard: { borderRadius:20, padding:"24px 26px", color:"white" },
  heroEyebrow: { fontSize:12, fontWeight:600, opacity:0.75, letterSpacing:0.3, marginBottom:10, textTransform:"uppercase" },
  heroNum: { fontSize:38, fontWeight:900, letterSpacing:-1.5, marginBottom:4 },
  heroNote: { fontSize:12, opacity:0.65 },
  pillRow: { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:24 },
  pill: { background:"rgba(255,255,255,0.03)", border:`1px solid ${C.border}`, borderRadius:16, padding:"16px 10px", cursor:"pointer", textAlign:"center", transition:"border-color .15s" },
  pillDot: { width:8, height:8, borderRadius:"50%", margin:"0 auto 8px" },
  pillVal: { fontSize:22, fontWeight:800, color:C.text, letterSpacing:-0.5 },
  pillLabel: { fontSize:11, color:C.textSub, marginTop:4 },

  // Glass card
  glassCard: { background:"rgba(255,255,255,0.03)", border:`1px solid ${C.border}`, borderRadius:20, padding:"22px 24px", backdropFilter:"blur(12px)" },
  cardHeader: { display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 },
  cardTitle: { fontSize:16, fontWeight:700, color:C.text },
  linkBtn: { fontSize:13, color:C.accent, background:"transparent", border:"none", cursor:"pointer", fontWeight:600 },
  recentRow: { display:"flex", alignItems:"center", gap:14, padding:"11px 0", borderBottom:`1px solid ${C.border}` },
  typeChip: { fontSize:22, width:40, height:40, background:"rgba(255,255,255,0.05)", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 },
  badge: { fontSize:11, fontWeight:700, padding:"3px 10px", borderRadius:20, display:"inline-block" },
  emptyHero: { display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:420, textAlign:"center" },
  cta: { background:"linear-gradient(135deg,#6366F1,#8B5CF6)", color:"white", border:"none", borderRadius:12, padding:"13px 28px", fontSize:15, fontWeight:700, cursor:"pointer", boxShadow:"0 4px 20px rgba(99,102,241,0.4)" },

  // Products
  addBtn: { background:"linear-gradient(135deg,#6366F1,#8B5CF6)", color:"white", border:"none", borderRadius:10, padding:"10px 20px", fontSize:13, fontWeight:700, cursor:"pointer", boxShadow:"0 2px 12px rgba(99,102,241,0.35)" },
  cardGrid: { display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(275px,1fr))", gap:14 },
  productCard: { background:"rgba(255,255,255,0.03)", border:`1px solid ${C.border}`, borderRadius:18, padding:20, display:"flex", flexDirection:"column", gap:14, backdropFilter:"blur(8px)", transition:"border-color .2s" },
  productHead: { display:"flex", gap:12, alignItems:"flex-start" },
  avatar: { width:44, height:44, background:"linear-gradient(135deg,#6366F1,#8B5CF6)", borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, fontWeight:800, color:"white", flexShrink:0, boxShadow:"0 2px 10px rgba(99,102,241,0.4)" },
  productName: { fontWeight:700, fontSize:15, color:C.text, marginBottom:3 },
  mono: { fontSize:11, color:C.textSub, fontFamily:"SF Mono,Menlo,monospace" },
  hairline: { height:1, background:C.border },
  statGrid4: { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8 },
  miniStat: { textAlign:"center", background:"rgba(255,255,255,0.03)", borderRadius:10, padding:"8px 4px", border:`1px solid ${C.border}` },
  miniStatVal: { fontSize:13, fontWeight:700, color:C.text },
  miniStatLabel: { fontSize:10, color:C.textSub, marginTop:2 },
  rowActions: { display:"flex", gap:8 },

  // Shipments
  shipRow: { background:"rgba(255,255,255,0.03)", border:`1px solid ${C.border}`, borderRadius:16, padding:"16px 20px", display:"flex", alignItems:"center", gap:18, backdropFilter:"blur(8px)" },
  shipLeft: { display:"flex", alignItems:"center", gap:14, flex:2 },
  shipMid: { display:"flex", gap:24, flex:2, justifyContent:"center" },
  shipRight: { display:"flex", alignItems:"center", gap:8 },

  // Buttons
  ghostBtn: { background:"rgba(255,255,255,0.06)", border:`1px solid ${C.borderHi}`, color:C.textMid, padding:"7px 14px", borderRadius:8, cursor:"pointer", fontSize:13, fontWeight:500 },
  dangerBtn: { background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.2)", color:"#F87171", padding:"7px 14px", borderRadius:8, cursor:"pointer", fontSize:13, fontWeight:500 },
  cancelBtn: { background:"rgba(255,255,255,0.06)", border:`1px solid ${C.borderHi}`, color:C.textMid, padding:"11px 22px", borderRadius:10, cursor:"pointer", fontSize:14, fontWeight:500 },
  saveBtn: { background:"linear-gradient(135deg,#6366F1,#8B5CF6)", border:"none", color:"white", padding:"11px 26px", borderRadius:10, cursor:"pointer", fontSize:14, fontWeight:700, boxShadow:"0 2px 12px rgba(99,102,241,0.4)" },

  // Overlay / modal
  overlay: { position:"fixed", inset:0, background:"rgba(0,0,0,0.65)", backdropFilter:"blur(16px)", WebkitBackdropFilter:"blur(16px)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:100, padding:20 },
  modal: { background:"#111827", border:`1px solid ${C.borderHi}`, borderRadius:22, width:"100%", maxWidth:620, maxHeight:"90vh", overflow:"auto", boxShadow:"0 24px 64px rgba(0,0,0,0.6)" },
  mhead: { display:"flex", justifyContent:"space-between", alignItems:"center", padding:"20px 26px", borderBottom:`1px solid ${C.border}`, position:"sticky", top:0, background:"#111827", zIndex:1 },
  mbody: { padding:"18px 26px 26px" },
  mfooter: { display:"flex", gap:10, justifyContent:"flex-end", marginTop:22, paddingTop:18, borderTop:`1px solid ${C.border}` },
  xBtn: { background:"rgba(255,255,255,0.08)", border:"none", color:C.textMid, width:30, height:30, borderRadius:"50%", cursor:"pointer", fontSize:14, fontWeight:700 },

  // Form
  flabel: { fontSize:12, fontWeight:600, color:C.textSub, marginBottom:6, marginTop:14, letterSpacing:0.2 },
  finput: { background:"rgba(255,255,255,0.05)", border:`1px solid ${C.border}`, borderRadius:10, color:C.text, padding:"10px 13px", fontSize:14, outline:"none", fontFamily:"inherit", transition:"border .15s" },
  finputSm: { background:"rgba(255,255,255,0.05)", border:`1px solid ${C.border}`, borderRadius:8, color:C.text, padding:"8px 10px", fontSize:13, outline:"none", fontFamily:"inherit", width:72 },
  fselect: { background:"#1E293B", border:`1px solid ${C.border}`, borderRadius:10, color:C.text, padding:"10px 13px", fontSize:14, outline:"none", fontFamily:"inherit", width:"100%" },
  r2: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 },
  r3: { display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 },
  grouplabel: { fontSize:11, fontWeight:700, color:C.textSub, letterSpacing:0.8, textTransform:"uppercase", marginTop:22, marginBottom:8, paddingTop:16, borderTop:`1px solid ${C.border}` },
  calcChip: { background:"rgba(52,211,153,0.12)", border:"1px solid rgba(52,211,153,0.25)", color:C.green, fontSize:13, fontWeight:700, padding:"7px 14px", borderRadius:10, marginTop:8, display:"inline-block" },
  seg: { display:"flex", background:"rgba(255,255,255,0.04)", borderRadius:12, padding:3, gap:3 },
  segBtn: { flex:1, background:"transparent", border:"none", padding:"9px 8px", borderRadius:9, cursor:"pointer", fontSize:13, fontWeight:500, color:C.textMid, transition:"all .15s" },
  segActive: { background:"rgba(99,102,241,0.2)", color:C.accent, fontWeight:700, boxShadow:"inset 0 0 0 1px rgba(99,102,241,0.3)" },
  uploadBtn: { background:"rgba(34,211,238,0.07)", border:`2px dashed rgba(34,211,238,0.35)`, color:C.cyan, padding:"12px 20px", borderRadius:12, cursor:"pointer", width:"100%", fontSize:14, fontWeight:600 },
  labelPill: { display:"flex", alignItems:"center", gap:8, background:"rgba(34,211,238,0.08)", border:"1px solid rgba(34,211,238,0.2)", borderRadius:20, padding:"5px 10px 5px 12px", fontSize:12, color:C.cyan, fontWeight:500 },
  labelX: { background:"transparent", border:"none", color:C.cyan, cursor:"pointer", fontSize:13, fontWeight:800, padding:0, lineHeight:1 },
  labelChip: { display:"inline-block", background:"rgba(34,211,238,0.08)", border:"1px solid rgba(34,211,238,0.2)", borderRadius:10, padding:"6px 14px", fontSize:13, color:C.cyan, fontWeight:500, textDecoration:"none" },
  itemRow: { display:"flex", gap:10, alignItems:"flex-end", marginBottom:10, background:"rgba(255,255,255,0.03)", borderRadius:12, padding:"10px 14px", border:`1px solid ${C.border}` },
  unitsBadge: { background:"rgba(52,211,153,0.12)", border:"1px solid rgba(52,211,153,0.25)", color:C.green, fontSize:12, fontWeight:700, padding:"6px 12px", borderRadius:8, whiteSpace:"nowrap" },
  rmBtn: { background:"rgba(239,68,68,0.1)", border:"none", color:"#F87171", width:30, height:30, borderRadius:8, cursor:"pointer", fontSize:14, fontWeight:800, flexShrink:0 },
  addItemBtn: { background:"rgba(99,102,241,0.06)", border:`2px dashed rgba(99,102,241,0.4)`, color:C.accent, padding:12, borderRadius:12, cursor:"pointer", width:"100%", fontSize:14, fontWeight:600, marginTop:4 },
  sumBox: { background:"rgba(255,255,255,0.03)", border:`1px solid ${C.border}`, borderRadius:14, padding:"16px 20px", marginTop:18 },
  sumRow: { display:"flex", justifyContent:"space-between", fontSize:14, padding:"5px 0" },

  // Detail
  detailGrid: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:18 },
  detailCell: { background:"rgba(255,255,255,0.04)", borderRadius:12, padding:"10px 14px", border:`1px solid ${C.border}` },
  detailLabel: { fontSize:11, color:C.textSub, fontWeight:600, marginBottom:4 },
  detailVal: { fontSize:14, color:C.text, fontWeight:500 },
  sec: { fontSize:13, fontWeight:700, color:C.textMid, marginBottom:12, marginTop:18, letterSpacing:0.2 },
  table: { width:"100%", borderCollapse:"collapse" },
  th: { background:"rgba(255,255,255,0.04)", padding:"9px 12px", fontSize:11, color:C.textSub, fontWeight:700, textAlign:"left", borderBottom:`1px solid ${C.border}` },
  td: { padding:"9px 12px", fontSize:13, color:C.textMid, borderBottom:`1px solid rgba(255,255,255,0.03)` },
  trow: {},

  // Email
  emailBox: { background:"rgba(0,0,0,0.3)", border:`1px solid ${C.border}`, borderRadius:14, padding:16, maxHeight:360, overflowY:"auto" },
  emailPre: { margin:0, fontSize:12, lineHeight:1.8, fontFamily:"SF Mono,Menlo,'Courier New',monospace", color:C.textMid, whiteSpace:"pre-wrap", wordBreak:"break-word" },

  // Empty
  empty: { display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:380, textAlign:"center" },
};
