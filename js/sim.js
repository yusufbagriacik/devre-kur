/* Genel TTL simülatörü. Proje modelinden çalışır.
   Değerler: 0, 1, "Z" (hattı süren yok, boşta), "X" (iki çıkış çakışıyor). */
(function () {
  const CONST = { "GND": 0, "+5 V": 1 };
  function build(project, only) {
    const chips = [], pinNet = {}, nets = {};
    for (const id of Object.keys(project.chips)) {
      if (only && !only.has(id)) continue;
      const c = project.chips[id], lib = CHIPS[c.type];
      chips.push({ id, type: c.type, lib });
      for (const p in c.pins) {
        const sig = c.pins[p].sig, pid = id + "-" + p;
        pinNet[pid] = sig;
        if (sig in CONST || sig === "NC") continue;
        const n = nets[sig] || (nets[sig] = { name: sig, pins: [], drivers: [] });
        n.pins.push(pid);
        if (lib && lib.outs.includes(+p)) n.drivers.push(pid);
      }
    }
    const ext = {}, clockSigs = new Set();
    for (const name in project.parts) {
      const pt = project.parts[name];
      if (pt.kind === "button") ext[pt.sig] = { kind: "button", idle: pt.activeHigh ? 0 : 1, part: name };
      else if (pt.kind === "switch") ext[pt.sig] = { kind: "switch", idle: 0, part: name };
      else if (pt.kind === "clock") { ext[pt.sig] = { kind: "clock", idle: 0, part: name }; clockSigs.add(pt.sig); }
      const sigs = pt.kind === "display" ? Object.values(pt.segs || {}) : [pt.sig];
      sigs.forEach(s => { if (!s || s in CONST) return; const n = nets[s] || (nets[s] = { name: s, pins: [], drivers: [] }); n.pins.push("@" + name + (pt.kind === "display" ? ":" + Object.keys(pt.segs).find(k => pt.segs[k] === s) : "")); });
      if (ext[pt.sig] && nets[pt.sig]) nets[pt.sig].drivers.push("@" + name);
    }
    chips.forEach(c => { if (c.lib && c.lib.clockSource) { const s = pinNet[c.id + "-" + c.lib.clockSource]; if (s && !(s in CONST)) clockSigs.add(s); } });
    return { project, chips, pinNet, nets, ext, clockSigs: [...clockSigs] };
  }
  function create(M, opts) {
    opts = opts || {};
    const S = { M, ext: {}, st: {}, v: {}, last: {}, clock: 0 };
    for (const s in M.ext) S.ext[s] = M.ext[s].idle;
    M.chips.forEach(c => { S.st[c.id] = c.lib && c.lib.init ? (opts.zero ? zeroState(c.lib.init()) : c.lib.init()) : {}; });
    settle(S);
    M.chips.forEach(c => (c.lib && c.lib.clocks || []).forEach(k => { S.last[c.id + "-" + k.pin] = read(S, c.id, k.pin); }));
    return S;
  }
  function zeroState(st) { const z = {}; for (const k in st) z[k] = Array.isArray(st[k]) ? st[k].map(() => 0) : 0; return z; }
  function netVal(S, sig) {
    if (sig in CONST) return CONST[sig];
    if (sig === "NC" || sig === undefined) return "Z";
    if (sig in S.ext) return S.ext[sig];
    const v = S.v[sig]; return v === undefined ? "Z" : v;
  }
  function read(S, chip, p) { const v = netVal(S, S.M.pinNet[chip + "-" + p]); return v === "Z" ? 1 : v === "X" ? 0 : v; }
  function settle(S) {
    const M = S.M;
    for (let it = 0; it < 60; it++) {
      const nv = {};
      M.chips.forEach(c => {
        if (!c.lib) return; const out = {}, g = p => read(S, c.id, p);
        if (c.lib.clockSource) S.st[c.id].clk = S.clock && read(S, c.id, 4) ? 1 : 0;
        c.lib.eval(g, S.st[c.id], out);
        for (const p in out) { const sig = M.pinNet[c.id + "-" + p]; if (!sig || sig in CONST || sig === "NC" || sig in S.ext) continue;
          if (sig in nv && nv[sig] !== out[p]) nv[sig] = "X"; else if (!(sig in nv)) nv[sig] = out[p]; }
      });
      let ch = false;
      for (const s in M.nets) { if (s in S.ext) continue; const v = s in nv ? nv[s] : "Z"; if (S.v[s] !== v) { S.v[s] = v; ch = true; } }
      if (!ch) return;
    }
  }
  function propagate(S) {
    for (let r = 0; r < 40; r++) {
      settle(S); const acts = [];
      S.M.chips.forEach(c => (c.lib && c.lib.clocks || []).forEach(k => {
        const key = c.id + "-" + k.pin, now = read(S, c.id, k.pin), was = S.last[key];
        if (was !== now) { S.last[key] = now;
          if ((k.edge === "rise" && was === 0 && now === 1) || (k.edge === "fall" && was === 1 && now === 0)) {
            const f = k.run(p => read(S, c.id, p), S.st[c.id]); if (f) acts.push(f); } }
      }));
      if (!acts.length) return; acts.forEach(f => f());
    }
  }
  function setExt(S, sig, val) { S.ext[sig] = val; propagate(S); }
  function press(S, sig) { const e = S.M.ext[sig]; setExt(S, sig, 1 - e.idle); setExt(S, sig, e.idle); }
  function tick(S) {
    S.clock = 1; S.M.clockSigs.forEach(s => { if (s in S.ext) S.ext[s] = 1; }); propagate(S);
    S.clock = 0; S.M.clockSigs.forEach(s => { if (s in S.ext) S.ext[s] = 0; }); propagate(S);
  }
  function pinVal(S, pid) {
    if (pid[0] === "@") { const name = pid.slice(1).split(":")[0], seg = pid.split(":")[1], pt = S.M.project.parts[name];
      return netVal(S, seg ? pt.segs[seg] : pt.sig); }
    const sig = S.M.pinNet[pid];
    if (sig === "NC") { const [c, p] = pid.split("-"), ch = S.M.chips.find(x => x.id === c);
      if (ch && ch.lib && ch.lib.outs.includes(+p)) { const o = {}; ch.lib.eval(q => read(S, c, q), S.st[c], o); return o[p]; } return "Z"; }
    return netVal(S, sig);
  }
  function digit(S, pt) {
    const segs = pt.segs || {}, on = {};
    for (const s in segs) { const v = netVal(S, segs[s]); on[s] = pt.common === "cathode" ? v === 1 : v === 0; }
    const str = "abcdefg".split("").filter(s => on[s]).join("");
    for (const d in SEGMAP) if (SEGMAP[d] === str) return { on, text: d < 10 ? String(d) : "?" };
    return { on, text: str ? "?" : "" };
  }
  window.SIM = { build, create, settle, propagate, setExt, press, tick, pinVal, netVal, digit, CONST };
})();
