/* Simülatör: panel parçalarıyla devreyi canlı çalıştır. */
(function () {
  let S = null, M = null, timer = null, key = "";
  const A = () => window.APP;
  function seg7(on, color) {
    const f = s => on[s] ? color : "var(--line)";
    return `<svg width="54" height="88" viewBox="0 0 54 88" role="img" aria-label="7 segment gösterge"><rect width="54" height="88" rx="6" fill="#1b1010"/>
      <rect x="12" y="6" width="30" height="6" rx="3" fill="${f("a")}"/><rect x="42" y="12" width="6" height="30" rx="3" fill="${f("b")}"/><rect x="42" y="46" width="6" height="30" rx="3" fill="${f("c")}"/>
      <rect x="12" y="76" width="30" height="6" rx="3" fill="${f("d")}"/><rect x="6" y="46" width="6" height="30" rx="3" fill="${f("e")}"/><rect x="6" y="12" width="6" height="30" rx="3" fill="${f("f")}"/><rect x="12" y="41" width="30" height="6" rx="3" fill="${f("g")}"/></svg>`;
  }
  function render() {
    const a = A(), box = document.getElementById("v-sim"), esc = a.esc;
    stop();
    if (!a.P) { box.innerHTML = `<div class="card"><p>Önce Proje sekmesinden bir rapor ya da tablo yükleyin.</p></div>`; S = null; return; }
    M = SIM.build(a.P); S = SIM.create(M, { zero: true }); key = a.key;
    const R = ANALYSIS.resetSig(a.P); if (R) SIM.press(S, R);
    const P = a.P, parts = Object.keys(P.parts);
    box.innerHTML = `<div class="card"><h2>Simülatör</h2><p class="muted">Devrenin doğru kurulduğunda ne yapması gerektiğini burada görün. Butonlara basılı tutabilirsiniz. Kütüphanede olmayan entegreler simüle edilmez.</p>
      <div class="ctl"><button class="btn pri" id="srun">Saati çalıştır</button><button class="btn" id="sstep">Tek saat darbesi</button>
      <label for="shz">Hız <select id="shz"><option value="1">gerçek (${P.clockHz} Hz)</option><option value="4">4× hızlı</option><option value="0.25">4× yavaş</option></select></label>
      <button class="btn" id="srst">Baştan başlat</button><span class="mono muted" id="stick">0 darbe</span></div></div>
      <div class="card"><h2>Ön panel</h2><div class="panel" id="spanel">${parts.map(n => { const pt = P.parts[n];
        if (pt.kind === "button") return `<div class="pbtn"><button data-btn="${esc(n)}" aria-label="${esc(n)} butonu"></button>${esc(n)}</div>`;
        if (pt.kind === "switch") return `<div class="pbtn swt"><button data-sw="${esc(n)}" aria-pressed="false" aria-label="${esc(n)} anahtarı"></button>${esc(n)}</div>`;
        if (pt.kind === "led") return `<div class="led" style="color:${/up|down|yuk|aşa/i.test(n) ? "#e0b020" : /door|kap/i.test(n) ? "#2fb35b" : "#e5352b"}"><i data-led="${esc(n)}"></i>${esc(n)}</div>`;
        if (pt.kind === "display") return `<div class="led dig" data-disp="${esc(n)}"></div>`;
        return ""; }).join("") || `<p class="muted">Panel parçası yok.</p>`}</div></div>
      <div class="card"><h2>Pin ölç</h2><div class="ctl"><label for="sprobe">Pin <input id="sprobe" placeholder="U4-2" autocomplete="off"></label><span class="mono" id="sprobev"></span></div>
      <details style="margin-top:10px"><summary>Bütün sinyallerin değeri</summary><div class="tscroll" style="margin-top:8px"><table class="t"><tbody id="ssigs"></tbody></table></div></details></div>`;
    update();
  }
  function update() {
    const a = A(); if (!S || !a.P) return; const P = a.P;
    for (const n in P.parts) { const pt = P.parts[n];
      if (pt.kind === "led") { const v = SIM.netVal(S, pt.sig), on = pt.activeHigh ? v === 1 : v === 0; const i = document.querySelector(`[data-led="${CSS.escape(n)}"]`); if (i) i.classList.toggle("on", on); }
      if (pt.kind === "display") { const d = document.querySelector(`[data-disp="${CSS.escape(n)}"]`); if (d) { const dg = SIM.digit(S, pt); d.innerHTML = seg7(dg.on, "#ff4a3d") + a.esc(n); } } }
    const t = document.getElementById("stick"); if (t) t.textContent = (S.ticks || 0) + " darbe · " + ((S.ticks || 0) / (P.clockHz || 4)).toFixed(1).replace(".", ",") + " s";
    const pr = document.getElementById("sprobe"); if (pr) probe(pr.value);
    const tb = document.getElementById("ssigs"); if (tb && tb.closest("details").open) tb.innerHTML = Object.keys(M.nets).sort().map(s => { const v = SIM.netVal(S, s); return `<tr><td class="m">${a.esc(s)}</td><td class="m ${a.vcls(v)}">${a.vtxt(v)}</td></tr>`; }).join("");
  }
  function probe(v) { const a = A(), out = document.getElementById("sprobev"); if (!out) return; const m = String(v).trim().match(/^u(\d+)\s*-\s*(\d+)$/i);
    if (!m) { out.textContent = ""; return; } const id = "U" + m[1] + "-" + m[2]; if (!M.pinNet[id]) { out.textContent = "böyle bir pin yok"; return; }
    const val = SIM.pinVal(S, id); out.innerHTML = `<span class="${a.vcls(val)}">${a.vtxt(val)}</span> · ${a.esc(M.pinNet[id])}`; }
  function tick() { if (!S) return; SIM.tick(S); S.ticks = (S.ticks || 0) + 1; update(); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } const b = document.getElementById("srun"); if (b) b.textContent = "Saati çalıştır"; }
  function start() { const a = A(), sp = parseFloat(document.getElementById("shz").value) || 1; stop(); timer = setInterval(tick, 1000 / ((a.P.clockHz || 4) * sp)); document.getElementById("srun").textContent = "Saati durdur"; }
  document.addEventListener("click", e => { const box = document.getElementById("v-sim"); if (!box.contains(e.target)) return; const b = e.target.closest("button"); if (!b) return;
    if (b.id === "srun") { timer ? stop() : start(); }
    if (b.id === "sstep") { stop(); tick(); }
    if (b.id === "srst") render();
    if (b.dataset.sw) { const pt = A().P.parts[b.dataset.sw], on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); SIM.setExt(S, pt.sig, on ? 1 : 0); update(); } });
  const press = (b, down) => { const pt = A().P.parts[b.dataset.btn]; if (!pt || !S) return; b.classList.toggle("down", down); SIM.setExt(S, pt.sig, down ? (pt.activeHigh ? 1 : 0) : (pt.activeHigh ? 0 : 1)); update(); };
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest("[data-btn]"); if (b) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} press(b, true); } });
  document.addEventListener("pointerup", e => { const b = e.target.closest && e.target.closest("[data-btn]"); if (b) press(b, false); });
  document.addEventListener("pointercancel", e => { const b = e.target.closest && e.target.closest("[data-btn]"); if (b) press(b, false); });
  document.addEventListener("keydown", e => { const b = e.target.closest && e.target.closest("[data-btn]"); if (b && (e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(b, true); } });
  document.addEventListener("keyup", e => { const b = e.target.closest && e.target.closest("[data-btn]"); if (b && (e.key === " " || e.key === "Enter")) press(b, false); });
  document.addEventListener("input", e => { if (e.target.id === "sprobe") probe(e.target.value); });
  document.addEventListener("change", e => { if (e.target.id === "shz" && timer) start(); });
  document.addEventListener("toggle", e => { if (e.target.tagName === "DETAILS") update(); }, true);
  window.SIMUI = { render, onShow() { if (A().key !== key) render(); }, stop };
})();
