/* Beklenen değerler, senaryolar ve arıza bulma mantığı. */
(function () {
  const DEPC = {};
  /* Her çıkışın hangi girişlere bağlı olduğunu rastgele deneyerek bul (kütüphane tipine göre bir kez). */
  function deps(type) {
    if (DEPC[type]) return DEPC[type]; const lib = CHIPS[type]; const D = {}; if (!lib) return (DEPC[type] = D);
    const ins = []; for (let p = 1; p <= lib.n; p++) if (!lib.outs.includes(p) && p !== lib.vcc && p !== lib.gnd && lib.pins[p] !== "NC") ins.push(p);
    lib.outs.forEach(o => D[o] = new Set());
    const clkPins = new Set((lib.clocks || []).map(k => k.pin));
    for (let t = 0; t < 160; t++) {
      const v = {}; ins.forEach(p => v[p] = Math.random() < 0.5 ? 1 : 0); const st0 = lib.init ? lib.init() : {};
      const run = vv => { const st = JSON.parse(JSON.stringify(st0)), o = {}; lib.eval(p => vv[p] || 0, st, o); return o; };
      const base = run(v);
      ins.forEach(p => { const v2 = Object.assign({}, v); v2[p] = 1 - v2[p]; const o2 = run(v2); lib.outs.forEach(o => { if (o2[o] !== base[o]) D[o].add(p); }); });
      // sıralı: saat kenarında hangi girişler sonucu değiştiriyor
      (lib.clocks || []).forEach(k => { const res = vv => { const st = JSON.parse(JSON.stringify(st0)); const f = k.run(p => vv[p] || 0, st); if (f) f(); const o = {}; lib.eval(p => vv[p] || 0, st, o); return o; };
        const b = res(v); ins.forEach(p => { if (clkPins.has(p)) return; const v2 = Object.assign({}, v); v2[p] = 1 - v2[p]; const o2 = res(v2), c2 = run(v2);
          lib.outs.forEach(o => { if (o2[o] !== b[o] && c2[o] === base[o]) { D[o].add(p); D[o].add(k.pin); } }); }); });
    }
    return (DEPC[type] = D);
  }
  function resetSig(P) { const b = Object.keys(P.parts).find(n => P.parts[n].kind === "button" && /reset|rst|sıfır/i.test(n + " " + P.parts[n].sig)); return b ? P.parts[b].sig : null; }
  function scenarios(P) {
    const R = resetSig(P), out = [], rName = R ? Object.keys(P.parts).find(n => P.parts[n].sig === R) : null;
    out.push({ id: "base", name: R ? `${rName} butonuna basıp bırak` : "Güç verildi", acts: R ? [["press", R]] : [] , how: R ? `${rName} butonuna basıp bırakın. Başka bir şeye dokunmayın.` : "Gücü verin, hiçbir şeye dokunmayın." });
    for (const n in P.parts) { const pt = P.parts[n];
      if (pt.kind === "button" && pt.sig !== R) out.push({ id: "b:" + n, name: (R ? rName + ", sonra " : "") + n, acts: (R ? [["press", R]] : []).concat([["press", pt.sig]]),
        how: (R ? `${rName} butonuna basıp bırakın, sonra ` : "") + `${n} butonuna bir kez basın.` });
      if (pt.kind === "switch") out.push({ id: "s:" + n, name: (R ? rName + ", " : "") + n + " = 1", acts: [["set", pt.sig, 1]].concat(R ? [["press", R]] : []),
        how: `${n} anahtarını orta bacak 5 V olacak konuma alın` + (R ? `, sonra ${rName} butonuna basıp bırakın.` : ".") }); }
    return out;
  }
  function clockAdvice(P, L) {
    const srcs = []; for (const id in P.chips) { const lib = CHIPS[P.chips[id].type]; if (lib && lib.clockSource) srcs.push(id + "-" + lib.clockSource); }
    for (const n in P.parts) if (P.parts[n].kind === "clock") srcs.push("@" + n);
    if (!srcs.length) return "";
    const w = L.wires.find(w => srcs.includes(w[0]) || srcs.includes(w[1]));
    if (!w) return "Saat kaynağını devreden ayırın.";
    const src = srcs.includes(w[0]) ? w[0] : w[1], dst = src === w[0] ? w[1] : w[0];
    return `Saati durdurun: ${LAYOUT.lbl(P, src)} → ${LAYOUT.lbl(P, dst)} kablosunu ${LAYOUT.lbl(P, dst)} ucundan çıkarın ve ${LAYOUT.lbl(P, dst)} pinini bir kabloyla GND'ye bağlayın (boşta bırakmayın).`;
  }
  /* Saat durdurulmuşken senaryonun beklenen değerleri. only: yalnız bu entegreler takılı (aşama testi). */
  function expected(P, sc, only, withParts) {
    const runs = [];
    const P2 = withParts === false ? Object.assign({}, P, { parts: {} }) : P;
    const M = SIM.build(P2, only);
    for (let r = 0; r < 20; r++) { const S = SIM.create(M);
      sc.acts.forEach(a => { if (a[0] === "press" && M.ext[a[1]]) SIM.press(S, a[1]); if (a[0] === "set" && M.ext[a[1]]) SIM.setExt(S, a[1], a[2]); });
      const v = {}; M.chips.forEach(c => { for (const p in P.chips[c.id].pins) v[c.id + "-" + p] = SIM.pinVal(S, c.id + "-" + p); });
      for (const n in P2.parts) { const pt = P2.parts[n]; if (pt.kind === "display") for (const s in pt.segs) v["@" + n + ":" + s] = SIM.pinVal(S, "@" + n + ":" + s); else v["@" + n] = SIM.pinVal(S, "@" + n); }
      runs.push(v); }
    const E = runs[0], V = new Set(Object.keys(E).filter(k => runs.some(x => x[k] !== E[k])));
    // saat hattı değişken
    M.clockSigs.forEach(s => (M.nets[s] ? M.nets[s].pins : []).forEach(p => V.add(p)));
    return { E, V, M };
  }
  /* Arıza bulma: ölçümleri sinyal akışına göre değerlendir. */
  function makeDiag(P, L, sc) {
    const { E, V, M } = expected(P, sc);
    const isOut = x => { if (x[0] === "@") return false; const [c, p] = x.split("-"), lib = CHIPS[P.chips[c].type]; return !!(lib && lib.outs.includes(+p)); };
    const sigOf = x => x[0] === "@" ? (x.includes(":") ? P.parts[x.slice(1).split(":")[0]].segs[x.split(":")[1]] : P.parts[x.slice(1)].sig) : P.chips[x.split("-")[0]].pins[x.split("-")[1]].sig;
    const driverOf = s => { if (M.ext[s]) return "@" + M.ext[s].part; const n = M.nets[s]; return n && n.drivers.length ? n.drivers[0] : null; };
    const pwr = c => { const lib = CHIPS[P.chips[c].type]; return lib ? [c + "-" + lib.vcc, c + "-" + lib.gnd] : []; };
    const RK = {};
    function rank(x, stack) { if (x in RK) return RK[x]; stack = stack || new Set(); if (stack.has(x)) return 0; stack.add(x); let r = 0;
      if (isOut(x)) { const [c, p] = x.split("-"), d = deps(P.chips[c].type)[p] || new Set();
        r = 1 + Math.max(0, ...[...d].map(q => { const dr = driverOf(sigOf(c + "-" + q)); return dr && dr !== c + "-" + q && dr[0] !== "@" ? rank(dr, stack) : 0; })); }
      else { const dr = driverOf(sigOf(x)); r = dr && dr !== x && dr[0] !== "@" ? rank(dr, stack) + 0.5 : 0; }
      stack.delete(x); RK[x] = r; return r; }
    function pathIn(sig, a, b) { const adj = {}; L.wires.filter(w => w[2] === sig).forEach(w => { (adj[w[0]] = adj[w[0]] || []).push(w[1]); (adj[w[1]] = adj[w[1]] || []).push(w[0]); });
      const prev = { [a]: null }, q = [a]; while (q.length) { const n = q.shift(); if (n === b) break; (adj[n] || []).forEach(m => { if (!(m in prev)) { prev[m] = n; q.push(m); } }); }
      if (!(b in prev)) return null; const p = []; for (let n = b; n !== null; n = prev[n]) p.unshift(n); return p; }
    // varsayılan tablo: bütün çıkışlar ve panel parçaları, akış sırasına göre
    const outsAll = Object.keys(E).filter(x => isOut(x) && !V.has(x) && M.nets[sigOf(x)]).sort((a, b) => rank(a) - rank(b));
    const defaultRows = outsAll.slice(0, 40);
    const vt = v => v === 1 ? "5 V" : v === 0 ? "0 V" : v === "Z" || v === "X" ? "arada" : "";
    const nm = x => LAYOUT.lbl(P, x);
    function diagnose(meas) {
      const val = x => meas[x] === "0" ? 0 : meas[x] === "1" ? 1 : meas[x] === "x" ? "x" : undefined;
      const expv = x => E[x] === "Z" || E[x] === "X" ? "x" : E[x];
      const ok = x => V.has(x) || val(x) === expv(x);
      const wrong = Object.keys(meas).filter(x => val(x) !== undefined && !V.has(x) && val(x) !== expv(x));
      const asks = []; const add = (x, why) => { if (x && x in E && val(x) === undefined && !V.has(x) && !asks.some(a => a[0] === x)) asks.push([x, why]); };
      if (!wrong.length) { const empty = Object.keys(meas).length === 0;
        return { level: empty ? "wait" : "ok", asks, verdict: empty ? "Ölçtüğünüz değerleri girip tekrar deneyin." : "Girdiğiniz değerlerin hepsi doğru. Boş satırları da doldurun; hepsi doğruysa sorun bu senaryoda görünmüyor, başka bir senaryo deneyin." }; }
      wrong.sort((a, b) => rank(a) - rank(b));
      const p = wrong[0], s = sigOf(p), m = val(p);
      const head = `${nm(p)} (${s}) ${m === "x" ? "arada bir değer gösteriyor" : vt(m) + " çıktı"}; ${vt(E[p])} olmalı.`;
      if (s === "GND" || s === "+5 V") return { level: "bad", asks, focus: p, verdict: `${head} Bu pinin sabit bağlantısı eksik ya da yanlış rayda: ${p} → ${s} kablosunu kontrol edin.` };
      const d = driverOf(s);
      if (d && d[0] === "@" && (p === d || p.startsWith(d))) return { level: "bad", asks, focus: p, verdict: `${head} Panel parçasının bağlantısını kontrol edin (buton yönü, pull-up direnci, anahtarın uç bacakları).` };
      if (!isOut(p)) {
        if (!d) return { level: "bad", asks, focus: p, verdict: `${head} Bu hattı süren bir çıkış yok; bağlantıyı kontrol edin.` };
        if (val(d) === undefined && !V.has(d) && d[0] !== "@") { add(d, `${p} pinine gelen ${s} sinyalinin kaynağı`); return { level: "more", asks, focus: p, verdict: `${head} Önce bu sinyalin kaynağını ölçün.` }; }
        if (d[0] === "@" || ok(d)) { const path = pathIn(s, d, p) || [d, p]; path.slice(1, -1).forEach(x => add(x, `${nm(d)} ile ${p} arasındaki kablo yolu`));
          if (asks.length) return { level: "more", asks, focus: p, verdict: `${head} Kaynak doğru, arada kopukluk var; yol üzerindeki pinleri ölçün.` };
          let i = 1; while (i < path.length && ok(path[i])) i++; const a = path[i - 1], b = path[Math.min(i, path.length - 1)];
          return { level: "bad", asks, focus: b, verdict: `${head} Kaynak doğru ama ${nm(b)} yanlış. Sorunlu kablo: ${nm(a)} → ${nm(b)} (${s}). ` +
            (val(b) === "x" ? "Pin boşta: kablo bu pine ulaşmıyor ya da yanlış pinde. " : "Kablo başka bir sinyale de değiyor olabilir. ") +
            `Kabloyu çıkarıp iki ucunu pin sayarak yeniden takın; gücü kesip süreklilik moduyla ${nm(a)} ↔ ${nm(b)} arasını ölçün.` }; }
        return { level: "more", asks, focus: d, verdict: `${head} Kaynağı ${nm(d)} de yanlış; ona bakın.` };
      }
      const [c, pn] = p.split("-"), dset = [...(deps(P.chips[c].type)[pn] || [])].map(q => c + "-" + q);
      pwr(c).forEach(x => add(x, `${c} beslemesi`)); dset.forEach(x => add(x, `${p} çıkışının girişi`));
      if (asks.length) return { level: "more", asks, focus: p, verdict: `${head} Bu bir çıkış. Doğru çalışıp çalışmadığını anlamak için girişlerini ve beslemesini ölçün.` };
      if (m === "x") { const net = M.nets[s] ? M.nets[s].pins.filter(x => x !== p) : [];
        return { level: "bad", asks, focus: p, verdict: `${head} Girişler doğru ama çıkış ne 0 ne 1: bu hatta başka bir çıkış ya da sabit bağlantı da değiyor. ${s} hattındaki pinlerin (${net.map(nm).join(", ")}) kablolarına bakın.` }; }
      return { level: "bad", asks, focus: p, verdict: `${head} ${c} entegresinin girişleri ve beslemesi doğru ama çıkış yanlış. ${c} entegresini çıkarıp bacaklarına bakarak yeniden takın; düzelmezse değiştirin. Bu çıkışın deliğine başka bir kablo takılı olup olmadığına da bakın.` };
    }
    return { E, V, M, defaultRows, diagnose, rank, sigOf, isOut, vt };
  }
  window.ANALYSIS = { deps, scenarios, expected, makeDiag, clockAdvice, resetSig };
})();
