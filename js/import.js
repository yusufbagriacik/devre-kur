/* Proje içe aktarma: CSV şablonu, JSON, DOCX (kılavuz tabloları). Hepsi aynı proje nesnesini üretir:
   { name, clockHz, chips:{U1:{type, rawType, stage, pins:{p:{sig, fn, note}}}}, parts:{ad:{kind, sig, label, activeHigh, segs, common, stage}} } */
(function () {
  function normSig(s) {
    s = String(s == null ? "" : s).trim().replace(/[’‘`´]/g, "'").replace(/\\'/g, "'");
    if (!s || /^(-+|—|nc|n\/c|boş|bos|yok|kullanılmıyor)$/i.test(s)) return "NC";
    if (/^(gnd|0 ?v|toprak|ground|vss)$/i.test(s)) return "GND";
    if (/^(\+?5 ?v|vcc|vdd|\+5)$/i.test(s)) return "+5 V";
    return s;
  }
  const KIND = { "buton": "button", "button": "button", "buton+": "button+", "anahtar": "switch", "switch": "switch", "sw": "switch",
    "led": "led", "led-": "led", "led+": "led+", "saat": "clock", "clock": "clock",
    "gosterge": "display", "gösterge": "display", "gosterge-anot": "display", "gösterge-anot": "display", "gosterge-katot": "display-k", "gösterge-katot": "display-k", "7seg": "display" };
  function newProject(name) { return { name: name || "Proje", clockHz: 4, chips: {}, parts: {} }; }
  function addPart(P, name, kindRaw, pin, sig, stage) {
    const k = KIND[String(kindRaw).toLowerCase().trim()]; if (!k) return false;
    const pt = P.parts[name] || (P.parts[name] = { label: name, stage: stage || 2 });
    if (k === "display" || k === "display-k") { pt.kind = "display"; pt.common = k === "display-k" ? "cathode" : (pt.common || "anode"); pt.segs = pt.segs || {};
      const seg = String(pin || "").trim().toLowerCase(); if (/^[a-g]$/.test(seg)) pt.segs[seg] = sig; }
    else { pt.kind = k === "button+" ? "button" : k === "led+" ? "led" : k; pt.sig = sig;
      if (k === "button+" || k === "led+") pt.activeHigh = true; }
    return true;
  }
  function detectDelim(line) { const c = (line.match(/;/g) || []).length, k = (line.match(/,/g) || []).length, t = (line.match(/\t/g) || []).length;
    return t > c && t > k ? "\t" : c >= k ? ";" : ","; }
  function splitCSV(line, d) { const out = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) { const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === d) { out.push(cur); cur = ""; } else cur += ch; }
    out.push(cur); return out.map(s => s.trim()); }
  function fromCSV(text, fname) {
    text = text.replace(/^\uFEFF/, ""); const lines = text.split(/\r?\n/);
    const P = newProject((fname || "Proje").replace(/\.[^.]+$/, "")); const errs = [];
    let d = null, H = null, lastChip = null;
    for (let li = 0; li < lines.length; li++) {
      const raw = lines[li]; if (!raw.trim()) continue;
      if (raw.trim().startsWith("#")) { const m = raw.trim().match(/^#\s*(proje|ad|name|saat_hz|saat|clock_hz)\s*[=:]\s*(.+)$/i);
        if (m) { if (/^saat|clock/i.test(m[1])) P.clockHz = parseFloat(m[2].replace(",", ".")) || 4; else P.name = m[2].trim(); } continue; }
      if (!d) d = detectDelim(raw);
      const cells = splitCSV(raw, d);
      if (!H) { const low = cells.map(c => c.toLowerCase());
        const find = (...ks) => low.findIndex(c => ks.some(k => c.includes(k)));
        H = { part: find("parça", "parca", "entegre", "part", "chip", "ref"), type: find("tip", "type", "tür", "tur"), pin: find("pin", "bacak"),
              sig: find("sinyal", "signal", "net"), stage: find("aşama", "asama", "stage"), note: find("not", "note", "açıklama", "aciklama"), fn: find("işlev", "islev", "func") };
        if (H.part < 0 || H.sig < 0) { errs.push("İlk satır başlık olmalı: Parça; Tip; Pin; Sinyal; Aşama; Not"); return { P, errs }; }
        continue; }
      const get = i => i >= 0 && i < cells.length ? cells[i] : "";
      let part = get(H.part).toUpperCase().replace(/\s+/g, ""), type = get(H.type), pin = get(H.pin), sig = normSig(get(H.sig)), stg = parseInt(get(H.stage), 10);
      if (!part && lastChip) part = lastChip;
      if (!part) continue;
      if (/^U\d+[A-Z]?$/.test(part) || /^IC\d+$/.test(part)) {
        const c = P.chips[part] || (P.chips[part] = { type: "", rawType: "", stage: null, pins: {} });
        if (type) { c.rawType = type; c.type = normType(type); }
        if (!isNaN(stg)) c.stage = stg;
        const pn = parseInt(pin, 10);
        if (pn > 0) c.pins[pn] = { sig, fn: get(H.fn), note: get(H.note) };
        else if (pin) errs.push(`Satır ${li + 1}: pin numarası anlaşılmadı (${pin})`);
        lastChip = part;
      } else {
        const name = get(H.part).trim();
        if (!addPart(P, name, type, pin, sig, isNaN(stg) ? 2 : stg)) errs.push(`Satır ${li + 1}: "${name}" için tip tanınmadı (${type}). buton, anahtar, led, led+, saat, gosterge-anot, gosterge-katot kullanın.`);
        lastChip = null;
      }
    }
    return finish(P, errs);
  }
  function finish(P, errs) {
    for (const id in P.chips) { const c = P.chips[id], lib = CHIPS[c.type];
      if (!c.type) { errs.push(`${id}: entegre tipi yok.`); continue; }
      if (!lib) continue;
      for (let p = 1; p <= lib.n; p++) {
        if (c.pins[p]) { if (!c.pins[p].fn) c.pins[p].fn = lib.pins[p]; continue; }
        c.pins[p] = { sig: p === lib.vcc ? "+5 V" : p === lib.gnd ? "GND" : "NC", fn: lib.pins[p], note: p === lib.vcc || p === lib.gnd ? "otomatik eklendi" : "" };
      }
    }
    return { P, errs };
  }
  function fromJSON(text) { const P = JSON.parse(text); if (!P.chips) throw new Error("Bu JSON bir proje dosyası değil."); P.parts = P.parts || {}; return finish(P, []); }
  function toCSV(P) {
    const rows = [["Parça", "Tip", "Pin", "Sinyal", "Aşama", "Not"]];
    const q = s => /[;"\n]/.test(String(s)) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s);
    const ids = Object.keys(P.chips).sort(byNum);
    ids.forEach(id => { const c = P.chips[id]; Object.keys(c.pins).map(Number).sort((a, b) => a - b).forEach((p, i) => {
      const x = c.pins[p]; rows.push([id, i === 0 ? (c.rawType || c.type) : "", p, x.sig, i === 0 && c.stage != null ? c.stage : "", x.note || ""]); }); });
    for (const n in P.parts) { const pt = P.parts[n];
      if (pt.kind === "display") for (const s in pt.segs) rows.push([n, pt.common === "cathode" ? "gosterge-katot" : "gosterge-anot", s, pt.segs[s], pt.stage || 2, ""]);
      else rows.push([n, pt.kind === "button" ? (pt.activeHigh ? "buton+" : "buton") : pt.kind === "led" ? (pt.activeHigh ? "led+" : "led") : pt.kind === "switch" ? "anahtar" : "saat", "", pt.sig, pt.stage || 2, ""]); }
    return "#proje=" + P.name + "\n#saat_hz=" + P.clockHz + "\n" + rows.map(r => r.map(q).join(";")).join("\n") + "\n";
  }
  const byNum = (a, b) => (parseInt(a.replace(/\D/g, ""), 10) || 999) - (parseInt(b.replace(/\D/g, ""), 10) || 999) || a.localeCompare(b);

  /* ---------- DOCX ---------- */
  async function fromDOCX(buf, fname) {
    const zip = await JSZip.loadAsync(buf); const xml = await zip.file("word/document.xml").async("string");
    const doc = new DOMParser().parseFromString(xml, "application/xml"); const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const body = doc.getElementsByTagNameNS(W, "body")[0]; const P = newProject((fname || "Proje").replace(/\.[^.]+$/, "")); const errs = [];
    const txt = el => Array.from(el.getElementsByTagNameNS(W, "t")).map(t => t.textContent).join("");
    const chipRe = /\b(U\d+|IC\d+)\b[^A-Za-z0-9]{0,8}((?:SN|DM)?74[A-Z]{0,3}\d{2,3}|NE555|LM555|555)\b/i;
    let cur = null; const dests = {}, blk = {}; let recent = [];
    for (const el of Array.from(body.children)) {
      if (el.localName === "p") { const t = txt(el).trim(); if (!t) continue; const m = t.match(chipRe);
        if (m) { cur = { id: m[1].toUpperCase(), type: m[2] }; }
        recent.push(t); if (recent.length > 3) recent.shift(); continue; }
      if (el.localName !== "tbl") continue;
      const rows = Array.from(el.getElementsByTagNameNS(W, "tr")).map(tr => Array.from(tr.getElementsByTagNameNS(W, "tc")).map(tc => txt(tc).trim()));
      if (rows.length < 4) continue;
      const head = rows[0].map(c => c.toLowerCase());
      // entegre listesi tablosu: IC | Tip | … | Blok/Aşama → aşama numaraları
      const iRef = head.findIndex(c => /^(ic|ref|entegre|parça|parca|u)$/.test(c)), iBlk = head.findIndex(c => /blok|aşama|asama|stage/.test(c));
      if (iRef >= 0 && iBlk >= 0) { rows.slice(1).forEach(r => { const id = (r[iRef] || "").toUpperCase().trim(), n = parseInt(r[iBlk], 10); if (/^U\d+$/.test(id) && n >= 0) blk[id] = n; }); continue; }
      let iPin = head.findIndex(c => /^pin|bacak/.test(c)), iSig = head.findIndex(c => /sinyal|signal|net/.test(c)),
          iFn = head.findIndex(c => /^(işlev|islev|func|görev|ad\b)/.test(c)), iDest = head.findIndex(c => /nereye|hedef|bağlan|baglan|dest|gid|yer/.test(c));
      let start = 1;
      if (iPin < 0 || iSig < 0) { if (/^\d+$/.test(rows[0][0]) && rows[0].length >= 3) { iPin = 0; iFn = 1; iSig = 2; iDest = rows[0].length > 3 ? 3 : -1; start = 0; } else continue; }
      // tablonun hemen üstünde ya da içinde entegre adı
      let chip = cur; const inTbl = rows.flat().join(" ").match(chipRe);
      if (!chip && inTbl) chip = { id: inTbl[1].toUpperCase(), type: inTbl[2] };
      if (!chip) continue;
      const c = P.chips[chip.id] || (P.chips[chip.id] = { type: normType(chip.type), rawType: chip.type, stage: null, pins: {} });
      for (let r = start; r < rows.length; r++) { const pn = parseInt(rows[r][iPin], 10); if (!(pn > 0)) continue;
        const sig = normSig(rows[r][iSig]); c.pins[pn] = { sig, fn: iFn >= 0 ? rows[r][iFn] : "", note: "" };
        if (iDest >= 0) (dests[sig] = dests[sig] || []).push(rows[r][iDest]); }
      const stm = recent.join(" ").match(/(?:aşama|asama|blok|stage)\s*(\d+)/i); if (stm && c.stage == null) c.stage = parseInt(stm[1], 10);
      cur = null;
    }
    if (!Object.keys(P.chips).length) errs.push("Belgede entegre pin tablosu bulunamadı. Tablo başlığında 'Pin' ve 'Sinyal' sütunları olmalı, tablonun üstünde 'U1 74LS74' gibi bir başlık bulunmalı.");
    for (const id in P.chips) if (id in blk) P.chips[id].stage = blk[id];
    const sts = Object.values(P.chips).map(c => c.stage).filter(x => x != null);
    if (sts.length) { const mn = Math.min(...sts); if (mn < 3) for (const id in P.chips) if (P.chips[id].stage != null) P.chips[id].stage += 3 - mn; }
    const r = finish(P, errs); guessParts(r.P, dests); return r;
  }
  /* Panel parçalarını tahmin et: kimsenin sürmediği girişler buton/anahtar, 'LED' geçen çıkışlar LED, 7447/7448 çıkışları gösterge. */
  function guessParts(P, dests) {
    const M = SIM.build(P), used = new Set(); Object.values(P.parts).forEach(pt => { if (pt.sig) used.add(pt.sig); Object.values(pt.segs || {}).forEach(s => used.add(s)); });
    const disp = {};
    for (const id in P.chips) { const c = P.chips[id]; if (c.type === "7447" || c.type === "7448") { const segP = { a: 13, b: 12, c: 11, d: 10, e: 9, f: 15, g: 14 };
      const segs = {}; for (const s in segP) { const sig = c.pins[segP[s]] && c.pins[segP[s]].sig; if (sig && sig !== "NC") { segs[s] = sig; used.add(sig); } }
      if (Object.keys(segs).length) disp["GÖSTERGE" + (Object.keys(disp).length ? Object.keys(disp).length + 1 : "")] = { kind: "display", common: c.type === "7447" ? "anode" : "cathode", segs, label: "Gösterge", stage: 2 }; } }
    Object.assign(P.parts, disp);
    for (const s in M.nets) { if (used.has(s)) continue; const n = M.nets[s];
      const d = (dests[s] || []).join(" ");
      if (!n.drivers.length && /^(clk|clock|saat)$/i.test(s)) { P.parts[uniq(P, "SAAT")] = { kind: "clock", sig: s, label: "SAAT", stage: 2 }; continue; }
      if (!n.drivers.length) { const nm = s.replace(/'$/, "");
        const isBtn = /(^|\b)(call|reset|rst|btn|buton|button|start|stop|set|clr|push)/i.test(s) || /buton|button/i.test(d);
        const isSw = /anahtar|switch/i.test(d);
        P.parts[uniq(P, nm)] = { kind: isSw || !isBtn ? "switch" : "button", sig: s, label: nm, activeHigh: !/'$/.test(s) && isBtn ? true : undefined, stage: 2 }; }
      else if (/\bled\b/i.test(d)) { const m = d.match(/([A-Za-zÇĞİÖŞÜçğıöşü0-9_]+)\s*LED/i); const nm = m ? m[1].toUpperCase() : s.replace(/'$/, "");
        P.parts[uniq(P, nm)] = { kind: "led", sig: s, label: nm, activeHigh: !/'$/.test(s) ? true : undefined, stage: 2 }; }
    }
  }
  function uniq(P, n) { let k = n, i = 2; while (P.parts[k]) k = n + "_" + i++; return k; }
  function validate(P) {
    const W = [], M = SIM.build(P);
    for (const id in P.chips) { const c = P.chips[id], lib = CHIPS[c.type];
      if (!lib) { W.push({ lvl: "warn", msg: `${id}: "${c.rawType || c.type}" kütüphanede yok. Kablo listesi ve harita çalışır, simülasyon ve arıza bulma bu entegreyi atlar.` }); continue; }
      for (const p in c.pins) { if (+p > lib.n) W.push({ lvl: "err", msg: `${id}-${p}: ${c.type} ${lib.n} pinli, bu pin yok.` }); }
      if (c.pins[lib.vcc] && c.pins[lib.vcc].sig !== "+5 V") W.push({ lvl: "err", msg: `${id}-${lib.vcc} VCC pini, +5 V olmalı (tabloda: ${c.pins[lib.vcc].sig}).` });
      if (c.pins[lib.gnd] && c.pins[lib.gnd].sig !== "GND") W.push({ lvl: "err", msg: `${id}-${lib.gnd} GND pini, GND olmalı (tabloda: ${c.pins[lib.gnd].sig}).` });
      for (const p in c.pins) { const s = c.pins[p].sig; if (lib.outs.includes(+p) && (s === "GND" || s === "+5 V")) W.push({ lvl: "err", msg: `${id}-${p} bir çıkış, doğrudan ${s}'ye bağlanmamalı.` });
        if (!lib.outs.includes(+p) && +p !== lib.vcc && +p !== lib.gnd && s === "NC" && lib.pins[p] !== "NC" && c.type !== "555") W.push({ lvl: "info", msg: `${id}-${p} (${lib.pins[p]}) boş. Kullanılmayan TTL girişleri 1 okunur; kararsızlık olmasın diye +5 V'a ya da GND'ye bağlamak daha iyi.` }); }
    }
    for (const s in M.nets) { const n = M.nets[s];
      if (n.pins.every(x => x[0] !== "@" && P.chips[x.split("-")[0]] && P.chips[x.split("-")[0]].type === "555")) continue;
      if (n.pins.length === 1 && n.drivers.length === 1) { W.push({ lvl: "info", msg: `${n.pins[0]} çıkışı (${s}) hiçbir yere gitmiyor; kullanılmıyorsa sorun yok.` }); continue; }
      if (n.drivers.length > 1) W.push({ lvl: "err", msg: `"${s}" hattını birden fazla çıkış sürüyor: ${n.drivers.join(", ")}.` });
      if (!n.drivers.length && !M.ext[s]) W.push({ lvl: "warn", msg: `"${s}" hattını süren çıkış ya da buton/anahtar yok (${n.pins.join(", ")}). Panel parçası mı? Proje sekmesinden ekleyin.` });
      if (n.pins.length === 1) W.push({ lvl: "warn", msg: `"${s}" yalnızca tek pinde geçiyor (${n.pins[0]}). Yazım hatası olabilir.` });
    }
    return W;
  }
  window.IMPORT = { finish, fromCSV, fromJSON, fromDOCX, toCSV, validate, normSig, byNum, guessParts };
})();
