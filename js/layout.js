/* Yerleşim: kartlar üstten alta (Panel, B1, B2, ...), entegreler numara sırasıyla soldan sağa.
   Kablolar: her sinyal için en kısa toplam uzunlukta ağaç (MST). Aşamalar ve kontrol listesi maddeleri. */
(function () {
  const NCOL = 63, FIRST = 3, GAP = 3;
  const DISP_PINS = { a: 7, b: 6, c: 4, d: 2, e: 1, f: 9, g: 10 };
  function chipStageDefault(P, place) {
    const st = {}; const has = Object.values(P.chips).some(c => c.stage != null);
    for (const id in P.chips) { const c = P.chips[id];
      if (has) st[id] = c.stage != null ? c.stage : 99;
      else st[id] = c.type === "555" ? 1 : 2 + place[id].row; }
    if (has) { const max = Math.max(...Object.values(st).filter(x => x !== 99), 2); for (const id in st) if (st[id] === 99) st[id] = max; }
    return st;
  }
  function compute(P) {
    const ids = Object.keys(P.chips).sort(IMPORT.byNum);
    // 555'i saat aşaması için ilk karta al
    const order = ids.filter(i => P.chips[i].type === "555").concat(ids.filter(i => P.chips[i].type !== "555"));
    const place = {}; let row = 1, col = FIRST, idx = 0;
    for (const id of order) { const lib = CHIPS[P.chips[id].type]; const n = lib ? lib.n : Math.max(14, ...Object.keys(P.chips[id].pins).map(Number));
      const n2 = n % 2 ? n + 1 : n, w = n2 / 2;
      if (col + w > NCOL - 1) { row++; col = FIRST; idx = 0; }
      idx++; place[id] = { row, col, n: n2, idx }; col += w + GAP; }
    const nBoards = row;
    // panel parçaları
    const parts = {}; let pc = 2; const pnames = Object.keys(P.parts);
    const ordKind = { button: 0, switch: 1, led: 2, clock: 3, display: 4 };
    pnames.sort((a, b) => (ordKind[P.parts[a].kind] - ordKind[P.parts[b].kind]) || 0);
    const wOf = pt => pt.kind === "button" ? 3 : pt.kind === "switch" ? 3 : pt.kind === "display" ? 5 : 2;
    const need = pnames.reduce((t, n) => t + wOf(P.parts[n]) + 2, 0), gapP = need <= NCOL - 3 ? 2 : 1;
    for (const nm of pnames) { const pt = P.parts[nm], w = wOf(pt);
      parts[nm] = { col: pc, w }; pc += w + gapP; }
    const panelOverflow = pc > NCOL;
    const stage = chipStageDefault(P, place);
    const partSt = Object.values(P.parts).map(pt => pt.stage).filter(x => x != null);
    const logicSt = Object.keys(stage).filter(i => P.chips[i].type !== "555").map(i => stage[i]);
    const panelStage = partSt.length ? Math.min(...partSt) : Math.max(1, Math.min(2, Math.min(...logicSt.concat([3])) - 1));
    // düğümler
    const nodes = {};
    for (const id in place) { const pl = place[id], k = pl.n / 2;
      for (let p = 1; p <= pl.n; p++) nodes[id + "-" + p] = { id: id + "-" + p, chip: id, pin: p, row: pl.row, col: p <= k ? pl.col + p - 1 : pl.col + (pl.n - p), half: p <= k ? "B" : "T", stage: stage[id] }; }
    for (const nm in parts) { const pt = P.parts[nm], pl = parts[nm];
      if (pt.kind === "display") { const pos = { g: [0, "T"], f: [1, "T"], a: [3, "T"], b: [4, "T"], e: [0, "B"], d: [1, "B"], c: [3, "B"] };
        for (const s in pt.segs) nodes["@" + nm + ":" + s] = { id: "@" + nm + ":" + s, part: nm, seg: s, row: 0, col: pl.col + pos[s][0], half: pos[s][1], stage: pt.stage || panelStage }; }
      else nodes["@" + nm] = { id: "@" + nm, part: nm, row: 0, col: pt.kind === "led" ? pl.col + 1 : pt.kind === "switch" ? pl.col + 1 : pl.col + 2, half: pt.kind === "switch" ? "B" : "T", stage: pt.stage || panelStage }; }
    // sinyal ağları
    const nets = {};
    for (const id in P.chips) for (const p in P.chips[id].pins) { const s = P.chips[id].pins[p].sig; if (s === "GND" || s === "+5 V" || s === "NC") continue; (nets[s] = nets[s] || []).push(id + "-" + p); }
    for (const nm in P.parts) { const pt = P.parts[nm];
      if (pt.kind === "display") { for (const s in pt.segs) if (nets[pt.segs[s]] || true) (nets[pt.segs[s]] = nets[pt.segs[s]] || []).push("@" + nm + ":" + s); }
      else if (pt.sig && pt.sig !== "GND" && pt.sig !== "+5 V") (nets[pt.sig] = nets[pt.sig] || []).push("@" + nm); }
    const dist = (a, b) => Math.abs(a.col - b.col) + 6 * Math.abs(a.row - b.row) + (a.row === b.row && a.half !== b.half ? 2 : 0);
    const wires = [];
    for (const s in nets) { const ps = nets[s].filter(x => nodes[x]); if (ps.length < 2) continue;
      // Prim, aynı pine en çok 3 kablo
      const inT = [ps[0]], out = new Set(ps.slice(1)), deg = {};
      while (out.size) { let best = null;
        for (const a of inT) { if ((deg[a] || 0) >= 3) continue; for (const b of out) { const d = dist(nodes[a], nodes[b]); if (!best || d < best[2]) best = [a, b, d]; } }
        if (!best) for (const a of inT) for (const b of out) { const d = dist(nodes[a], nodes[b]); if (!best || d < best[2]) best = [a, b, d]; }
        const [a, b] = best; deg[a] = (deg[a] || 0) + 1; deg[b] = (deg[b] || 0) + 1; inT.push(b); out.delete(b);
        // önce kurulan uç başta
        const sa = nodes[a].stage, sb = nodes[b].stage;
        wires.push(sa <= sb ? [a, b, s, Math.max(sa, sb)] : [b, a, s, Math.max(sa, sb)]); }
    }
    wires.sort((x, y) => x[3] - y[3] || IMPORT.byNum(x[0].replace(/^@.*/, "U0"), y[0].replace(/^@.*/, "U0")));
    // aşamalar
    const stageNums = [...new Set(Object.values(stage).concat(Object.keys(P.parts).length ? [panelStage] : []).concat(partSt))].sort((a, b) => a - b);
    const stages = [{ n: 0, title: "Raylar ve güç", chips: [] }];
    stageNums.forEach(n => { const ch = Object.keys(stage).filter(i => stage[i] === n).sort(IMPORT.byNum);
      const isPanel = n === panelStage && !ch.length; const only555 = ch.length && ch.every(i => P.chips[i].type === "555");
      stages.push({ n, title: isPanel ? "Ön panel" : only555 ? "Saat (555)" : (n === panelStage ? "Ön panel ve " : "") + ch.join(", "), chips: ch, panel: n === panelStage }); });
    stages.push({ n: 1000, title: "saatle bütün devre", chips: [], final: true });
    return { place, parts, nodes, wires, stage, stages, nBoards, panelStage, NCOL: Math.max(NCOL, pc), DISP_PINS, nets, panelOverflow };
  }
  function boardName(r) { return r === 0 ? "Panel" : "B" + r; }
  /* Kontrol listesi maddeleri */
  function checklist(P, L) {
    const out = {};
    L.stages.forEach(S => out[S.n] = []);
    const add = (n, sec, text, key) => out[n].push({ sec, text, key: key || sec + "|" + text });
    const boards = ["Panel"].concat(Array.from({ length: L.nBoards }, (_, i) => "B" + (i + 1)));
    boards.forEach(b => { add(0, "Raylar", `${b} kartı: üst ve alt +5 V raylarını birbirine, GND raylarını birbirine bağlayın.`); });
    add(0, "Raylar", "Kartları üstten alta dizin: " + boards.join(", ") + ". Her kartın +5 V rayını bir alttakinin +5 V rayına, GND'yi GND'ye bağlayın.");
    add(0, "Raylar", "Güç kaynağını 5 V'a ayarlayın, akım sınırını 0,3 A civarına koyun ve en üst kartın raylarına bağlayın.");
    add(0, "Raylar", "Kontrol: her kartın dört rayında multimetre 5 V / 0 V göstermeli.");
    if (L.panelOverflow) add(0, "Raylar", "Panel parçaları tek karta sığmıyor: panel için iki kart kullanın ya da bazı LED'leri bir sonraki karta alın.");
    for (const S of L.stages) {
      if (S.panel) for (const nm in P.parts) { const pt = P.parts[nm];
        if (pt.kind === "button") add(S.n, "Ön panel", pt.activeHigh ? `${nm} butonu: bir bacak +5 V, çapraz bacak sinyal (${pt.sig}); sinyal bacağı 10 kΩ ile GND'ye.` :
          `${nm} butonu: bir bacak GND, çapraz bacak sinyal (${pt.sig}); sinyal bacağı 10 kΩ ile +5 V'a. Basılmıyorken 5 V, basılıyken 0 V.`);
        if (pt.kind === "switch") add(S.n, "Ön panel", `${nm} anahtarı: bir uç bacak +5 V, öbür uç bacak GND, orta bacak sinyal (${pt.sig}).`);
        if (pt.kind === "led") add(S.n, "Ön panel", pt.activeHigh ? `${nm} LED'i: uzun bacak 330 Ω üzerinden sinyale (${pt.sig}), kısa bacak GND.` :
          `${nm} LED'i: uzun bacak 330 Ω üzerinden +5 V, kısa bacak sinyal (${pt.sig}). Sinyal 0 olunca yanar.`);
        if (pt.kind === "clock") add(S.n, "Ön panel", `${nm}: saat kaynağının çıkışı ${pt.sig} hattına.`);
        if (pt.kind === "display") { add(S.n, "Ön panel", pt.common === "cathode" ? `${nm}: ortak katot göstergenin COM pinleri (3 ve 8) GND'ye.` : `${nm}: ortak anot göstergenin COM pinleri (3 ve 8) +5 V'a.`);
          for (const s in pt.segs) add(S.n, "Ön panel", `${nm} pin ${L.DISP_PINS[s]} (segment ${s}) ↔ 330 Ω ↔ ${pt.segs[s]}`);
          add(S.n, "Ön panel", "Gösterge pin numaraları üreticiye göre değişebilir; veri sayfasından kontrol edin."); } }
      for (const id of S.chips) { const c = P.chips[id], lib = CHIPS[c.type], pl = L.place[id];
        add(S.n, "Yerleşim", `${id} (${c.rawType || c.type}): ${boardName(pl.row)} kartı, soldan ${pl.idx}. entegre, çentik solda.`);
        const vcc = lib ? lib.vcc : null, gnd = lib ? lib.gnd : null;
        Object.keys(c.pins).map(Number).sort((a, b) => a - b).forEach(p => { const x = c.pins[p], fn = x.fn || (lib && lib.pins[p]) || "";
          if (x.sig === "+5 V") add(S.n, p === vcc ? "Besleme" : "Sabit bağlantılar", `${id}-${p}${fn ? " (" + fn + ")" : ""} ↔ +5 V rayı`);
          else if (x.sig === "GND") add(S.n, p === gnd ? "Besleme" : "Sabit bağlantılar", `${id}-${p}${fn ? " (" + fn + ")" : ""} ↔ GND rayı`); });
        if (vcc) add(S.n, "Kondansatör", `100 nF: ${id}-${vcc} ↔ yanındaki GND rayı`);
        Object.keys(c.pins).forEach(p => { if (c.pins[p].note && c.pins[p].note !== "otomatik eklendi") add(S.n, "Notlar", `${id}-${p}: ${c.pins[p].note}`); });
      }
      L.wires.filter(w => w[3] === S.n).forEach(w => add(S.n, "Sinyal kabloları", `${lbl(P, w[0])} ↔ ${lbl(P, w[1])}  (${w[2]})`, "w|" + w[0] + "|" + w[1]));
    }
    const ORD = ["Raylar", "Ön panel", "Yerleşim", "Besleme", "Kondansatör", "Sabit bağlantılar", "Notlar", "Sinyal kabloları"];
    for (const k in out) out[k] = out[k].map((x, i) => [x, i]).sort((x, y) => (ORD.indexOf(x[0].sec) - ORD.indexOf(y[0].sec)) || x[1] - y[1]).map(x => x[0]);
    return out;
  }
  function lbl(P, id) { if (id[0] !== "@") return id; const [nm, seg] = id.slice(1).split(":"); const pt = P.parts[nm];
    if (pt.kind === "display") return `${nm} segment ${seg} direncinin boş ucu`;
    if (pt.kind === "button") return `${nm} butonunun sinyal bacağı`; if (pt.kind === "switch") return `${nm} anahtarının orta bacağı`;
    if (pt.kind === "led") return pt.activeHigh ? `${nm} LED direncinin sinyal ucu` : `${nm} LED'inin kısa bacağı`; return nm; }
  window.LAYOUT = { compute, checklist, boardName, lbl };
})();
