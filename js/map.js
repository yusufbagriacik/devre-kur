/* Kablo haritası: kartlar üstten alta, entegreler yerinde, kablolar aşama rengiyle. Pine tıklayınca sinyal vurgulanır. */
(function () {
  const NS = "http://www.w3.org/2000/svg", COLW = 15, X0 = 34, BH = 236, GAP = 10, Y0 = 10;
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  let sel = null, maxStage = 9999, NODES = {}, wireEls = [], pinEls = {}, gL = null, built = null, needScroll = null;
  const colx = c => X0 + 12 + c * COLW, by = r => Y0 + r * (BH + GAP);
  const rails = r => { const y = by(r); return { pT: y + 10, gT: y + 22, gB: y + BH - 22, pB: y + BH - 10, mid: y + BH / 2 }; };
  const pinY = (r, half) => rails(r).mid + (half === "T" ? -28 : 28);
  function render() {
    const box = document.getElementById("v-harita"), A = window.APP;
    if (!A.P) { box.innerHTML = `<div class="card"><p>Önce Proje sekmesinden bir rapor ya da tablo yükleyin.</p></div>`; built = null; return; }
    const P = A.P, L = A.L, esc = A.esc, hasPanel = Object.keys(P.parts).length > 0;
    const rows = [hasPanel ? 0 : null].concat(Array.from({ length: L.nBoards }, (_, i) => i + 1)).filter(x => x !== null);
    const rowIdx = {}; rows.forEach((r, i) => rowIdx[r] = i);
    const W = X0 + L.NCOL * COLW + 36, H = Y0 + rows.length * (BH + GAP);
    box.innerHTML = `<div class="ctl"><label for="mq">Pin ya da sinyal <input id="mq" placeholder="U4-2 ya da P1" autocomplete="off"></label>
      <label for="mst">Göster <select id="mst"><option value="9999">Bütün aşamalar</option>${L.stages.filter(s => !s.final).map(s => `<option value="${s.n}">${esc(A.stageLabel(s))}'e kadar</option>`).join("")}</select></label>
      <button class="btn" id="mclr">Seçimi temizle</button></div>
      <div class="row muted" style="font-size:.85rem;gap:6px 14px">${L.stages.filter(s => s.n > 0 && !s.final).map(s => `<span><i style="display:inline-block;width:18px;height:4px;border-radius:2px;background:${A.stageColor(s.n)};vertical-align:middle;margin-right:5px"></i>${esc(A.stageLabel(s))}</span>`).join("")}<span>Kısa kırmızı/mavi çizgi: pinin +5 V / GND rayına sabit bağlantısı</span></div>
      <div class="mapgrid"><div class="mapbox" id="mapbox"><svg id="map" role="img" aria-label="Breadboard üzerinde entegreler ve kablolar"></svg></div><aside class="card info" id="minfo" aria-live="polite"></aside></div>`;
    const svg = document.getElementById("map"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
    const gB = el("g", {}, svg), gS = el("g", {}, svg), gW = el("g", { fill: "none" }, svg), gC = el("g", {}, svg), gP = el("g", {}, svg); gL = el("g", {}, svg);
    const BW = L.NCOL * COLW + 24;
    rows.forEach(r => { const i = rowIdx[r], y = by(i), R = rails(i);
      el("rect", { x: X0, y, width: BW, height: BH, rx: 8, fill: "var(--board)", stroke: "var(--boardline)", "stroke-width": 1.5 }, gB);
      el("rect", { x: X0 + 6, y: R.mid - 4, width: BW - 12, height: 8, rx: 3, fill: "var(--boardline)" }, gB);
      [[R.pT, "var(--rail5)", "+5 V"], [R.gT, "var(--railg)", "GND"], [R.gB, "var(--railg)", "GND"], [R.pB, "var(--rail5)", "+5 V"]].forEach(([yy, c, l]) => {
        el("line", { x1: X0 + 40, x2: X0 + BW - 8, y1: yy, y2: yy, stroke: c, "stroke-width": 2, opacity: .7 }, gB);
        const t = el("text", { x: X0 + 6, y: yy + 4, "font-size": 9, fill: c, "font-weight": 600 }, gB); t.textContent = l; });
      const t = el("text", { x: X0 + BW - 10, y: R.mid - 40, "text-anchor": "end", "font-size": 15, "font-weight": 700, fill: "var(--muted)", "font-family": "var(--sans)" }, gB); t.textContent = LAYOUT.boardName(r);
      const t2 = el("text", { x: X0 + BW - 10, y: R.mid - 24, "text-anchor": "end", "font-size": 10, fill: "var(--muted)" }, gB); t2.textContent = (i + 1) + ". sıra" + (i === 0 ? ", en üst" : i === rows.length - 1 ? ", en alt" : ""); });
    NODES = {};
    for (const id in L.nodes) { const n = L.nodes[id], i = rowIdx[n.row]; if (i === undefined) continue;
      const sig = n.part ? (n.seg ? P.parts[n.part].segs[n.seg] : P.parts[n.part].sig) : P.chips[n.chip].pins[n.pin] ? P.chips[n.chip].pins[n.pin].sig : "NC";
      NODES[id] = Object.assign({}, n, { x: colx(n.col), y: pinY(i, n.half), ri: i, sig }); }
    // entegreler
    for (const id in L.place) { const pl = L.place[id], k = pl.n / 2, i = rowIdx[pl.row], R = rails(i), x1 = colx(pl.col) - 10, x2 = colx(pl.col + k - 1) + 10, c = P.chips[id];
      const g = el("g", {}, gC); el("rect", { x: x1, y: R.mid - 20, width: x2 - x1, height: 40, rx: 3, fill: "var(--chip)" }, g);
      el("path", { d: `M${x1} ${R.mid - 6} a6 6 0 0 1 0 12 z`, fill: "var(--board)" }, g);
      const t = el("text", { x: (x1 + x2) / 2, y: R.mid + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 600, fill: "var(--chiptext)" }, g); t.textContent = id + " " + c.type;
      for (let p = 1; p <= pl.n; p++) { const n = NODES[id + "-" + p], ty = n.half === "T" ? R.mid - 11 : R.mid + 17;
        const tt = el("text", { x: n.x, y: ty, "text-anchor": "middle", "font-size": 7.5, fill: "var(--chiptext)", opacity: .75 }, g); tt.textContent = p;
        if (n.sig === "GND" || n.sig === "+5 V") { const ry = n.half === "T" ? (n.sig === "GND" ? R.gT : R.pT) : (n.sig === "GND" ? R.gB : R.pB), col = n.sig === "GND" ? "var(--railg)" : "var(--rail5)";
          el("line", { x1: n.x, y1: n.y, x2: n.x, y2: ry, stroke: col, "stroke-width": 2 }, gS); el("circle", { cx: n.x, cy: ry, r: 2.5, fill: col }, gS); } } }
    // panel parçaları
    if (hasPanel) { const R = rails(0), g = el("g", {}, gC), txt = (x, y, s, a) => { const t = el("text", Object.assign({ x, y, "text-anchor": "middle", "font-size": 9, fill: "var(--ink)" }, a || {}), g); t.textContent = s; };
      const res = (x, y1, y2) => { el("line", { x1: x, x2: x, y1, y2, stroke: "var(--muted)", "stroke-width": 1.5 }, g); const m = (y1 + y2) / 2; el("rect", { x: x - 4, y: m - 8, width: 8, height: 16, rx: 2, fill: "#d9b77a", stroke: "#8a6a2f" }, g); };
      for (const nm in L.parts) { const pt = P.parts[nm], pl = L.parts[nm];
        if (pt.kind === "button") { const xa = colx(pl.col), xb = colx(pl.col + 2);
          el("rect", { x: xa - 6, y: R.mid - 24, width: xb - xa + 12, height: 48, rx: 4, fill: "#9a9a96" }, g); el("circle", { cx: (xa + xb) / 2, cy: R.mid, r: 10, fill: "#3d3d3b" }, g);
          el("line", { x1: xa, x2: xa, y1: R.mid + 24, y2: pt.activeHigh ? R.pB : R.gB, stroke: pt.activeHigh ? "var(--rail5)" : "var(--railg)", "stroke-width": 2 }, g);
          res(xb, R.mid - 28, pt.activeHigh ? R.gT : R.pT); txt((xa + xb) / 2, R.mid + 38, nm, { "font-weight": 700 }); }
        if (pt.kind === "led") { const xa = colx(pl.col), xk = colx(pl.col + 1);
          el("circle", { cx: (xa + xk) / 2, cy: R.mid - 12, r: 6, fill: "#e5352b", stroke: "#0006" }, g); res(xa, R.mid - 20, pt.activeHigh ? R.mid - 28 : R.pT);
          txt((xa + xk) / 2, R.mid + 6, nm, { "font-size": 8, "font-weight": 700 }); }
        if (pt.kind === "switch") { const xl = colx(pl.col), xr = colx(pl.col + 2); el("rect", { x: xl - 6, y: R.mid + 8, width: xr - xl + 12, height: 12, rx: 3, fill: "#555" }, g);
          el("line", { x1: xl, x2: xl, y1: R.mid + 28, y2: R.pB, stroke: "var(--rail5)", "stroke-width": 2 }, g); el("line", { x1: xr, x2: xr, y1: R.mid + 28, y2: R.gB, stroke: "var(--railg)", "stroke-width": 2 }, g);
          txt((xl + xr) / 2, R.mid - 4, nm, { "font-weight": 700 }); }
        if (pt.kind === "display") { const d1 = colx(pl.col), d2 = colx(pl.col + 4); el("rect", { x: d1 - 9, y: R.mid - 22, width: d2 - d1 + 18, height: 44, rx: 3, fill: "#2a1414" }, g);
          txt((d1 + d2) / 2, R.mid + 5, "8.", { "font-size": 16, fill: "#ff4a3d", "font-weight": 700 }); txt((d1 + d2) / 2, R.mid + 62, nm, { "font-weight": 700 }); }
        if (pt.kind === "clock") { txt(colx(pl.col + 1), R.mid + 4, "SAAT " + nm, { "font-weight": 700 }); } } }
    // kablolar
    const pathOf = (a, b) => { if (a.ri === b.ri) { const dx = Math.abs(a.x - b.x);
        if (a.half === b.half) { const h = Math.min(78, 16 + dx * .2) * (a.half === "T" ? -1 : 1); return `M${a.x} ${a.y} C${a.x} ${a.y + h} ${b.x} ${b.y + h} ${b.x} ${b.y}`; }
        const m = (a.y + b.y) / 2; return `M${a.x} ${a.y} C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.y}`; }
      const s = b.y > a.y ? 1 : -1, k = Math.min(90, Math.abs(b.y - a.y) * .45); return `M${a.x} ${a.y} C${a.x} ${a.y + s * k} ${b.x} ${b.y - s * k} ${b.x} ${b.y}`; };
    wireEls = L.wires.filter(w => NODES[w[0]] && NODES[w[1]]).map(w => { const p = el("path", { d: pathOf(NODES[w[0]], NODES[w[1]]), stroke: A.stageColor(w[3]), "stroke-width": 2.2, "stroke-linecap": "round", opacity: .7 }, gW);
      p.dataset.sig = w[2]; p.dataset.stage = w[3]; const t = el("title", {}, p); t.textContent = `${w[0]} → ${w[1]} (${w[2]}, Aşama ${w[3]})`; return p; });
    pinEls = {};
    for (const id in NODES) { const n = NODES[id];
      const g = el("g", { class: "pin", tabindex: 0, role: "button", "aria-label": id }, gP); g.dataset.id = id;
      el("circle", { cx: n.x, cy: n.y, r: 4.5, fill: n.sig === "NC" ? "none" : "var(--pin)", stroke: "var(--chip)", "stroke-width": 1 }, g);
      const t = el("title", {}, g); t.textContent = id[0] === "@" ? LAYOUT.lbl(P, id) : `${id} · ${(P.chips[n.chip].pins[n.pin] || {}).fn || ""} · ${n.sig}`; pinEls[id] = g; }
    svg.addEventListener("click", e => { const g = e.target.closest(".pin"); if (g) select(g.dataset.id); });
    svg.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.closest(".pin")) { e.preventDefault(); select(e.target.closest(".pin").dataset.id); } });
    document.getElementById("mst").value = String(maxStage > 9000 ? 9999 : maxStage);
    document.getElementById("mst").addEventListener("change", e => { maxStage = +e.target.value; draw(); });
    document.getElementById("mclr").addEventListener("click", () => { sel = null; draw(); });
    document.getElementById("mq").addEventListener("keydown", e => { if (e.key !== "Enter") return; const v = e.target.value.trim(); const m = v.match(/^u(\d+)\s*-\s*(\d+)$/i);
      if (m) { const id = "U" + m[1] + "-" + m[2]; if (NODES[id]) { select(id); scrollToNode(NODES[id]); } return; }
      const id = Object.keys(NODES).find(k => NODES[k].sig.toLowerCase().replace(/’/g, "'") === v.toLowerCase().replace(/’/g, "'") && k[0] !== "@") || Object.keys(NODES).find(k => NODES[k].sig.toLowerCase() === v.toLowerCase());
      if (id) { select(id); scrollToNode(NODES[id]); } });
    document.getElementById("minfo").addEventListener("click", e => { const b = e.target.closest("button[data-go]"); if (b) { select(b.dataset.go); scrollToNode(NODES[b.dataset.go]); } });
    built = P; if (sel && !NODES[sel]) sel = null; draw();
  }
  function select(id) { if (!NODES[id]) return; sel = id; draw(); }
  function draw() {
    const A = window.APP, P = A.P, L = A.L, esc = A.esc; if (!built) return;
    wireEls.forEach(p => { const st = +p.dataset.stage; p.style.display = st <= maxStage ? "" : "none";
      const on = sel && p.dataset.sig === NODES[sel].sig; p.classList.toggle("dim", !!sel && !on); p.setAttribute("stroke-width", on ? 3.6 : 2.2); });
    while (gL.firstChild) gL.removeChild(gL.firstChild);
    const info = document.getElementById("minfo");
    if (!sel) { info.innerHTML = `<h2>Bir pine tıklayın</h2><p class="muted">O sinyalin bütün kabloları vurgulanır ve buraya o pinden çıkan kablolar ile hattaki bütün pinler listelenir. Pin adını ya da sinyal adını yukarıdaki kutuya yazıp Enter'a basabilirsiniz.</p>`; return; }
    const n = NODES[sel], same = Object.keys(NODES).filter(k => NODES[k].sig === n.sig && n.sig !== "NC" && n.sig !== "GND" && n.sig !== "+5 V");
    (same.length ? same : [sel]).forEach(id => { const m = NODES[id];
      el("circle", { cx: m.x, cy: m.y, r: 8, fill: "none", stroke: id === sel ? "var(--ink)" : "var(--ring)", "stroke-width": 2.4 }, gL);
      const t = el("text", { x: m.x, y: m.half === "T" ? m.y - 13 : m.y + 21, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--ink)", stroke: "var(--board)", "stroke-width": 3, "paint-order": "stroke" }, gL);
      t.textContent = id[0] === "@" ? id.slice(1) : id; });
    const own = L.wires.filter(w => w[0] === sel || w[1] === sel);
    let h = `<h2 class="mono">${esc(sel[0] === "@" ? sel.slice(1) : sel)}<span class="tag" style="background:${A.stageColor(n.stage)}">Aşama ${n.stage}</span></h2>`;
    if (sel[0] === "@") h += `<p class="muted">${esc(LAYOUT.lbl(P, sel))}</p>`;
    else { const c = P.chips[n.chip], lib = CHIPS[c.type], pin = c.pins[n.pin] || {}; h += `<p class="muted">${esc(n.chip)} · ${esc(c.type)} · ${LAYOUT.boardName(L.place[n.chip].row)} · pin işlevi ${esc(pin.fn || (lib ? lib.pins[n.pin] : ""))}${lib && lib.outs.includes(n.pin) ? " (çıkış)" : ""}</p>`; }
    h += `<p><b>Sinyal:</b> <span class="mono">${esc(n.sig)}</span></p>`;
    if (n.sig === "GND" || n.sig === "+5 V") h += `<p>Bu pin doğrudan ${esc(n.sig)} rayına bağlanır.</p>`;
    else if (n.sig === "NC") h += `<p>Bu pin boş kalır.</p>`;
    else { h += `<h3>Bu noktadan çıkan kablolar (${own.length})</h3><ul>${own.map(w => { const o = w[0] === sel ? w[1] : w[0]; return `<li><button data-go="${esc(o)}"><span>${esc(o[0] === "@" ? o.slice(1) : o)}</span><small>Aşama ${w[3]}</small></button></li>`; }).join("")}</ul>
      <h3>Hattaki bütün noktalar (${same.length})</h3><ul>${same.map(o => `<li><button data-go="${esc(o)}"><span>${esc(o[0] === "@" ? o.slice(1) : o)}</span><small>${o[0] === "@" ? "panel" : esc(P.chips[NODES[o].chip].type)}</small></button></li>`).join("")}</ul>
      <p class="muted" style="margin-top:10px">Hepsi aynı değeri göstermeli. Biri farklıysa ona giden kablo temas etmiyor.</p>`; }
    info.innerHTML = h;
  }
  function scrollToNode(n) { const box = document.getElementById("mapbox"); if (!box || !n) return; if (box.offsetParent === null) { needScroll = n; return; }
    box.scrollTo({ left: Math.max(0, n.x - box.clientWidth / 2), top: Math.max(0, n.y - box.clientHeight / 2), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  window.MAPVIEW = { render, select, show(id) { const A = window.APP; A.showTab("harita"); if (NODES[id]) { select(id); requestAnimationFrame(() => scrollToNode(NODES[id])); } },
    onShow() { if (needScroll) { const n = needScroll; needScroll = null; requestAnimationFrame(() => scrollToNode(n)); } } };
})();
