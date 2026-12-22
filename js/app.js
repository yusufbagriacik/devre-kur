/* Uygulama: durum, sekmeler, Proje / Kurulum / Entegreler görünümleri. */
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LS = { get(k) { try { return localStorage.getItem("devrekur:" + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem("devrekur:" + k, v); } catch (e) {} } };
  const APP = window.APP = { P: null, L: null, CL: null, key: "", esc, LS, $ };
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function setProject(P, keep) {
    APP.P = P; APP.L = LAYOUT.compute(P); APP.CL = LAYOUT.checklist(P, APP.L);
    const csv = IMPORT.toCSV(P); APP.key = hash(P.name + "|" + JSON.stringify(Object.keys(P.chips)) + "|" + APP.L.wires.map(w => w[0] + w[1]).join(","));
    if (!keep) LS.set("proj", csv);
    $("#pname").textContent = P.name;
    renderProject(); renderSetup(); renderChips();
    if (window.MAPVIEW) MAPVIEW.render(); if (window.FAULT) FAULT.render(); if (window.SIMUI) SIMUI.render();
  }
  APP.setProject = setProject;
  APP.recompute = () => setProject(APP.P);
  /* ---------- sekmeler ---------- */
  const TABS = ["proje", "kurulum", "harita", "ariza", "sim", "entegre"];
  function showTab(t) { if (!TABS.includes(t)) t = "proje";
    TABS.forEach(x => { $("#v-" + x).hidden = x !== t; $("#t-" + x).setAttribute("aria-selected", String(x === t)); });
    LS.set("tab", t); if (location.hash !== "#" + t) history.replaceState(null, "", "#" + t);
    if (t === "harita" && window.MAPVIEW) MAPVIEW.onShow(); if (t === "sim" && window.SIMUI) SIMUI.onShow(); }
  APP.showTab = showTab;
  document.querySelector(".tabs").addEventListener("click", e => { const b = e.target.closest("button[data-tab]"); if (b) showTab(b.dataset.tab); });
  window.addEventListener("hashchange", () => showTab(location.hash.slice(1)));
  /* ---------- dosya yükleme ---------- */
  async function loadFile(f) {
    const name = f.name.toLowerCase(); let r;
    try {
      if (name.endsWith(".docx")) r = await IMPORT.fromDOCX(await f.arrayBuffer(), f.name);
      else if (name.endsWith(".json")) r = IMPORT.fromJSON(await f.text());
      else if (name.endsWith(".doc") || name.endsWith(".pdf")) { msg(`${f.name}: bu dosya türü doğrudan okunamıyor. Raporu .docx olarak kaydedin ya da "Yapay zekâ ile dönüştür" bölümündeki yolu kullanın.`, "err"); return; }
      else r = IMPORT.fromCSV(await f.text(), f.name);
    } catch (e) { msg(`${f.name} okunamadı: ${e.message}`, "err"); return; }
    if (!Object.keys(r.P.chips).length) { msg((r.errs[0] || "Dosyada entegre bulunamadı.") , "err"); return; }
    APP.importErrs = r.errs; setProject(r.P); msg(`${f.name} yüklendi: ${Object.keys(r.P.chips).length} entegre, ${Object.keys(r.P.parts).length} panel parçası.`, "ok");
  }
  function msg(t, lvl) { const el = $("#loadmsg"); el.textContent = t; el.className = "res " + (lvl === "err" ? "bad" : "ok"); el.hidden = false; }
  const drop = $("#drop");
  ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => { const f = e.dataTransfer.files[0]; if (f) loadFile(f); });
  $("#file").addEventListener("change", e => { const f = e.target.files[0]; if (f) loadFile(f); e.target.value = ""; });
  $("#ex").addEventListener("click", () => { const r = IMPORT.fromCSV(window.ORNEK_CSV, "proje-d.csv"); APP.importErrs = r.errs; setProject(r.P); msg("Örnek proje (Proje D asansör) açıldı.", "ok"); });
  function download(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain;charset=utf-8" })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  APP.download = download;
  $("#tpl").addEventListener("click", () => download("devre-sablonu.csv", "\uFEFF" + window.SABLON_CSV, "text/csv;charset=utf-8"));
  $("#prompt").addEventListener("click", e => { const t = window.AI_PROMPT; navigator.clipboard.writeText(t).then(() => { e.target.textContent = "Kopyalandı"; setTimeout(() => e.target.textContent = "Promptu kopyala", 1500); })
    .catch(() => { const ta = $("#prompttext"); ta.hidden = false; ta.value = t; ta.select(); }); });
  $("#pastebtn").addEventListener("click", () => { const t = $("#paste").value.trim(); if (!t) return;
    try { const r = t.startsWith("{") ? IMPORT.fromJSON(t) : IMPORT.fromCSV(t.replace(/^```\w*\n?|```$/g, ""), "yapistirilan.csv");
      if (!Object.keys(r.P.chips).length) throw new Error(r.errs[0] || "entegre bulunamadı"); APP.importErrs = r.errs; setProject(r.P); msg("Yapıştırılan tablo yüklendi.", "ok"); }
    catch (e) { msg("Yapıştırılan metin okunamadı: " + e.message, "err"); } });
  /* ---------- Proje görünümü ---------- */
  const KINDS = [["button", "Buton"], ["switch", "Anahtar"], ["led", "LED"], ["clock", "Saat girişi"], ["display", "7 segment gösterge"]];
  function renderProject() {
    const P = APP.P, L = APP.L, box = $("#projinfo"); if (!P) { box.hidden = true; return; } box.hidden = false;
    const W = IMPORT.validate(P).concat((APP.importErrs || []).map(m => ({ lvl: "err", msg: m })));
    const known = Object.values(P.chips).filter(c => CHIPS[c.type]).length;
    let h = `<div class="card"><h2>${esc(P.name)}</h2><div class="stats">
      <div><b>${Object.keys(P.chips).length}</b><span>entegre (${known} tanınıyor)</span></div>
      <div><b>${Object.keys(P.parts).length}</b><span>panel parçası</span></div>
      <div><b>${L.nBoards + (Object.keys(P.parts).length ? 1 : 0)}</b><span>breadboard</span></div>
      <div><b>${L.wires.length}</b><span>sinyal kablosu</span></div>
      <div><b>${L.stages.length}</b><span>aşama</span></div></div>
      <div class="row" style="margin-top:12px"><button class="btn pri" data-go="kurulum">Kuruluma başla</button><button class="btn" id="expcsv">CSV olarak indir</button><button class="btn" id="expjson">JSON olarak indir</button>
      <label class="row muted" for="hz">Saat frekansı <input id="hz" type="number" min="0.1" step="0.1" value="${P.clockHz}" style="width:90px;border:1.5px solid var(--line);border-radius:8px;padding:8px;min-height:44px;background:var(--bg)"> Hz</label></div></div>`;
    const errs = W.filter(w => w.lvl === "err"), warns = W.filter(w => w.lvl === "warn"), infos = W.filter(w => w.lvl === "info");
    h += `<div class="card"><h2>Kontrol</h2>${!errs.length && !warns.length ? `<p>Tabloda hata bulunmadı.</p>` : ""}<ul class="warn">${errs.concat(warns).map(w => `<li class="${w.lvl}">${esc(w.msg)}</li>`).join("")}</ul>
      ${infos.length ? `<details style="margin-top:10px"><summary class="muted">${infos.length} bilgi notu</summary><ul class="warn" style="margin-top:8px">${infos.map(w => `<li>${esc(w.msg)}</li>`).join("")}</ul></details>` : ""}</div>`;
    h += `<div class="card"><h2>Panel parçaları</h2><p class="muted">Butonlar, anahtarlar, LED'ler ve göstergeler. Rapordan tahmin edilen türler yanlışsa buradan düzeltin. "Aktif yüksek" işaretli değilse buton basılınca 0, LED sinyal 0 iken yanar.</p>
      <div class="tscroll"><table class="t"><thead><tr><th>Ad</th><th>Tür</th><th>Sinyal</th><th>Aktif yüksek / ortak</th><th></th></tr></thead><tbody>
      ${Object.keys(P.parts).map(n => { const pt = P.parts[n]; return `<tr data-part="${esc(n)}"><td class="m">${esc(n)}</td>
        <td><select data-f="kind" aria-label="${esc(n)} türü">${KINDS.map(k => `<option value="${k[0]}"${pt.kind === k[0] ? " selected" : ""}>${k[1]}</option>`).join("")}</select></td>
        <td class="m">${pt.kind === "display" ? esc(Object.entries(pt.segs || {}).map(([s, v]) => s + "=" + v).join(" ")) : `<input data-f="sig" value="${esc(pt.sig || "")}" aria-label="${esc(n)} sinyali">`}</td>
        <td>${pt.kind === "display" ? `<select data-f="common" aria-label="${esc(n)} ortak uç"><option value="anode"${pt.common !== "cathode" ? " selected" : ""}>ortak anot</option><option value="cathode"${pt.common === "cathode" ? " selected" : ""}>ortak katot</option></select>`
          : pt.kind === "button" || pt.kind === "led" ? `<input type="checkbox" data-f="activeHigh"${pt.activeHigh ? " checked" : ""} aria-label="${esc(n)} aktif yüksek">` : ""}</td>
        <td><button class="btn" data-del="${esc(n)}" style="min-height:36px;padding:4px 10px">Sil</button></td></tr>`; }).join("")}</tbody></table></div>
      <div class="row" style="margin-top:10px"><input id="np-name" placeholder="Ad (ör. START)" style="border:1.5px solid var(--line);border-radius:8px;padding:8px;min-height:44px;background:var(--bg);width:150px" aria-label="Yeni parça adı">
      <select id="np-kind" style="border:1.5px solid var(--line);border-radius:8px;padding:8px;min-height:44px;background:var(--bg)" aria-label="Yeni parça türü">${KINDS.filter(k => k[0] !== "display").map(k => `<option value="${k[0]}">${k[1]}</option>`).join("")}</select>
      <input id="np-sig" placeholder="Sinyal (ör. START')" style="border:1.5px solid var(--line);border-radius:8px;padding:8px;min-height:44px;background:var(--bg);width:170px" aria-label="Yeni parça sinyali"><button class="btn" id="np-add">Parça ekle</button></div></div>`;
    h += `<div class="card"><h2>Entegreler</h2><div class="tscroll"><table class="t"><thead><tr><th>Ref</th><th>Tip</th><th>Model</th><th>Aşama</th><th>Kart</th><th>Bağlı pin</th></tr></thead><tbody>
      ${Object.keys(P.chips).sort(IMPORT.byNum).map(id => { const c = P.chips[id], pl = L.place[id];
        return `<tr data-chip="${id}"><td class="m">${id}</td><td><input data-f="type" value="${esc(c.rawType || c.type)}" aria-label="${id} tipi"></td><td>${CHIPS[c.type] ? esc(CHIPS[c.type].name) : '<span style="color:var(--bad)">tanınmıyor</span>'}</td>
        <td><input data-f="stage" type="number" min="1" max="99" value="${L.stage[id]}" style="width:70px" aria-label="${id} aşaması"></td><td class="m">${LAYOUT.boardName(pl.row)} · ${pl.idx}.</td>
        <td class="m">${Object.values(c.pins).filter(x => x.sig !== "NC").length}/${pl.n}</td></tr>`; }).join("")}</tbody></table></div>
      <p class="muted" style="margin-top:8px">Aşama numarasını değiştirirseniz kurulum sırası ve kontrol listesi yeniden hesaplanır. Aynı aşamadaki entegreler birlikte kurulur.</p></div>`;
    box.innerHTML = h;
  }
  $("#projinfo").addEventListener("change", e => { const P = APP.P, t = e.target, f = t.dataset.f; if (!f) return;
    const tr = t.closest("tr");
    if (tr.dataset.part) { const pt = P.parts[tr.dataset.part];
      if (f === "kind") { pt.kind = t.value; if (t.value === "display" && !pt.segs) pt.segs = {}; }
      else if (f === "activeHigh") pt.activeHigh = t.checked || undefined; else if (f === "common") pt.common = t.value; else pt[f] = IMPORT.normSig(t.value); }
    else if (tr.dataset.chip) { const c = P.chips[tr.dataset.chip];
      if (f === "type") { c.rawType = t.value; c.type = normType(t.value); IMPORT.finish(P, []); }
      if (f === "stage") { for (const id in P.chips) P.chips[id].stage = APP.L.stage[id]; c.stage = parseInt(t.value, 10) || 1; } }
    APP.recompute(); });
  $("#projinfo").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const P = APP.P;
    if (b.dataset.go) showTab(b.dataset.go);
    if (b.dataset.del) { delete P.parts[b.dataset.del]; APP.recompute(); }
    if (b.id === "np-add") { const n = $("#np-name").value.trim(), s = IMPORT.normSig($("#np-sig").value); if (!n || s === "NC") return; P.parts[n] = { kind: $("#np-kind").value, sig: s, label: n, stage: APP.L.panelStage }; APP.recompute(); }
    if (b.id === "expcsv") download((P.name || "proje") + ".csv", "\uFEFF" + IMPORT.toCSV(P), "text/csv;charset=utf-8");
    if (b.id === "expjson") download((P.name || "proje") + ".json", JSON.stringify(P, null, 1), "application/json"); });
  $("#projinfo").addEventListener("input", e => { if (e.target.id === "hz") { APP.P.clockHz = parseFloat(e.target.value) || 4; LS.set("proj", IMPORT.toCSV(APP.P)); if (window.SIMUI) SIMUI.render(); } });
  /* ---------- Kurulum görünümü ---------- */
  let curStage = null;
  const ckGet = () => { try { return JSON.parse(LS.get("ck:" + APP.key) || "{}"); } catch (e) { return {}; } };
  const ckSet = o => LS.set("ck:" + APP.key, JSON.stringify(o));
  function stageColor(n) { return n >= 1000 ? "var(--s0)" : `var(--s${n % 8})`; }
  APP.stageColor = stageColor;
  function stageLabel(S) { return S.final ? "Sistem testi" : `Aşama ${S.n}`; }
  APP.stageLabel = stageLabel;
  function renderSetup() {
    const P = APP.P, L = APP.L, box = $("#v-kurulum");
    if (!P) { box.innerHTML = `<div class="card"><p>Önce Proje sekmesinden bir rapor ya da tablo yükleyin.</p></div>`; return; }
    if (curStage == null || !L.stages.some(s => s.n === curStage)) curStage = +(LS.get("stage:" + APP.key) || 0); if (!L.stages.some(s => s.n === curStage)) curStage = 0;
    const ck = ckGet();
    const prog = S => { const it = APP.CL[S.n] || []; const d = it.filter(x => ck[x.key]).length; return [d, it.length]; };
    let h = `<div class="stagenav" role="list">${L.stages.map(S => { const [d, t] = prog(S); return `<button role="listitem" data-st="${S.n}" aria-current="${S.n === curStage}"><span style="width:10px;height:10px;border-radius:50%;background:${stageColor(S.n)};display:inline-block"></span>${esc(stageLabel(S))}${t ? `<span class="pg ${d === t ? "done" : ""}">${d}/${t}</span>` : ""}</button>`; }).join("")}</div>`;
    const S = L.stages.find(s => s.n === curStage), items = APP.CL[S.n] || [], [d, t] = prog(S);
    if (!S.final) h += `<div class="card"><h2>${esc(stageLabel(S))}: ${esc(S.title)}</h2>${t ? `<div class="bar" aria-label="İlerleme ${d}/${t}"><i style="width:${t ? 100 * d / t : 0}%"></i></div>` : ""}`;
    if (S.n === 0) h += `<p class="muted" style="margin-top:10px">Kartlar üstten alta dizilir. Kablo listelerinde yalnızca pin adları var (ör. U3-1 ↔ U9-8): pin sayımı çentik soldayken alt sıra soldan sağa 1, 2, 3…; üst sıra soldan sağa en büyük numaradan geriye doğru.</p>`;
    if (!S.final) { let sec = null; h += `<ul class="cl">`;
    items.forEach(it => { if (it.sec !== sec) { sec = it.sec; h += `</ul><div class="secname">${esc(sec)}</div><ul class="cl">`; }
      h += `<li class="${ck[it.key] ? "ok" : ""}"><label><input type="checkbox" data-k="${esc(it.key)}"${ck[it.key] ? " checked" : ""}><span class="${it.sec === "Sinyal kabloları" ? "w" : ""}">${esc(it.text)}</span></label></li>`; });
    h += `</ul></div>`; }
    h += testBlock(S);
    const i = L.stages.indexOf(S);
    h += `<div class="row">${i > 0 ? `<button class="btn" data-st="${L.stages[i - 1].n}">← ${esc(stageLabel(L.stages[i - 1]))}</button>` : ""}${i < L.stages.length - 1 ? `<button class="btn pri" data-st="${L.stages[i + 1].n}">${esc(stageLabel(L.stages[i + 1]))} →</button>` : ""}
      <button class="btn" id="ckreset">Bu aşamanın işaretlerini temizle</button></div>`;
    box.innerHTML = h;
  }
  const vcls = v => v === 1 ? "v1" : v === 0 ? "v0" : "vz";
  const vtxt = v => v === 1 ? "5 V" : v === 0 ? "0 V" : "arada";
  APP.vcls = vcls; APP.vtxt = vtxt;
  function testBlock(S) {
    const P = APP.P, L = APP.L;
    if (S.n === 0) return `<div class="card"><h2>Test</h2><p>Gücü verin. Her kartın üst ve alt +5 V rayında 5 V, GND raylarında 0 V ölçün. Akım birkaç mA olmalı; yüksekse bir kısa devre var.</p></div>`;
    if (S.final) return finalTest();
    let h = `<div class="card"><h2>Test</h2>`;
    if (S.panel) { h += `<ul class="cl">${Object.keys(P.parts).map(n => { const pt = P.parts[n];
      if (pt.kind === "button") return `<li><label><span>${esc(n)}: sinyal bacağı ${pt.activeHigh ? "basılı değilken 0 V, basılıyken 5 V" : "basılı değilken 5 V, basılıyken 0 V"}.</span></label></li>`;
      if (pt.kind === "switch") return `<li><label><span>${esc(n)}: orta bacak bir konumda 0 V, öbür konumda 5 V.</span></label></li>`;
      if (pt.kind === "led") return `<li><label><span>${esc(n)}: ${pt.activeHigh ? "sinyal ucunu bir kabloyla +5 V'a değdirince" : "kısa bacağı bir kabloyla GND'ye değdirince"} yanmalı.</span></label></li>`;
      if (pt.kind === "display") return `<li><label><span>${esc(n)}: her segment direncinin boş ucunu ${pt.common === "cathode" ? "+5 V'a" : "GND'ye"} değdirince o segment yanmalı.</span></label></li>`;
      return ""; }).join("")}</ul>`; }
    const chips = S.chips.filter(id => CHIPS[P.chips[id].type]);
    const c555 = chips.filter(id => P.chips[id].type === "555");
    if (c555.length) h += `<p>${c555.map(id => `${id}-3`).join(", ")}: multimetre 1,6–1,9 V arasında oynamalı. ${id555led(c555[0])}</p>`;
    const logic = chips.filter(id => P.chips[id].type !== "555");
    if (logic.length) {
      const only = new Set(Object.keys(P.chips).filter(id => L.stage[id] <= S.n));
      const scs = ANALYSIS.scenarios(P); const scId = LS.get("tsc:" + APP.key + ":" + S.n) || scs[0].id; const sc = scs.find(s => s.id === scId) || scs[0];
      const withParts = L.panelStage <= S.n;
      const ex = ANALYSIS.expected(P, sc, only, withParts);
      const adv = ANALYSIS.clockAdvice(P, L);
      h += `<p>Bu aşamanın entegrelerini takınca ölçün. ${adv && Object.keys(P.chips).some(id => P.chips[id].type === "555" && L.stage[id] <= S.n) ? esc(adv) + " " : ""}Sonra senaryoyu uygulayın.</p>
        <div class="ctl" style="margin-bottom:10px"><label for="tsc">Senaryo <select id="tsc" data-stage="${S.n}">${scs.map(s => `<option value="${esc(s.id)}"${s.id === sc.id ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label></div>
        <p class="muted">${esc(sc.how)} "Arada" = 0,8–2,4 V; henüz bağlanmamış bir girişte normaldir (sonraki aşamalarda bağlanacak).</p>
        <div class="tscroll"><table class="t"><thead><tr><th>Pin</th><th>İşlev</th><th>Sinyal</th><th>Olması gereken</th></tr></thead><tbody>
        ${logic.map(id => { const c = P.chips[id], lib = CHIPS[c.type];
          return Object.keys(c.pins).map(Number).sort((a, b) => a - b).filter(p => p !== lib.vcc && p !== lib.gnd && c.pins[p].sig !== "NC").map(p => { const pid = id + "-" + p, v = ex.E[pid], isV = ex.V.has(pid);
            return `<tr><td class="m">${pid}</td><td class="m">${esc(c.pins[p].fn || lib.pins[p])}${lib.outs.includes(p) ? " ▸" : ""}</td><td class="m">${esc(c.pins[p].sig)}</td><td class="m ${isV ? "" : vcls(v)}">${isV ? "değişken" : vtxt(v)}</td></tr>`; }).join(""); }).join("")}
        </tbody></table></div><p class="muted" style="margin-top:8px">▸ çıkış pini. Bir değer tutmazsa Arıza bulma sekmesinde aynı senaryoyu seçin.</p>`;
    }
    return h + `</div>`;
  }
  function id555led(id) { const hz = APP.P.clockHz; return `Bir LED'i 1 kΩ ile ${id}-3'ten GND'ye bağlarsanız saniyede yaklaşık ${hz >= 10 ? "çok hızlı (sayılamaz)" : Math.round(hz * 10) / 10 + " kez"} yanıp söner.`; }
  /* Sistem testi: her senaryoyu saatle simüle edip görünen değişiklikleri zaman çizelgesi olarak yaz. */
  function timeline(sc) {
    const P = APP.P, M = SIM.build(P), S = SIM.create(M, { zero: true }), hz = P.clockHz || 4;
    const vis = () => { const o = {}; for (const n in P.parts) { const pt = P.parts[n];
      if (pt.kind === "led") { const v = SIM.netVal(S, pt.sig); o[n] = (pt.activeHigh ? v === 1 : v === 0) ? "yanar" : "söner"; }
      if (pt.kind === "display") o[n] = SIM.digit(S, pt).text || "boş"; } return o; };
    const R = ANALYSIS.resetSig(P); if (R) SIM.press(S, R);
    let prev = vis(); const ev = [{ t: 0, txt: "Başlangıç: " + Object.entries(prev).filter(([k, v]) => v === "yanar" || !["yanar", "söner"].includes(v)).map(([k, v]) => v === "yanar" ? k + " yanık" : k + " " + v).join(", ") || "Başlangıç: hepsi sönük" }];
    sc.acts.slice(R ? 1 : 0).forEach(a => { if (a[0] === "press") SIM.press(S, a[1]); else SIM.setExt(S, a[1], a[2]); });
    const diff = (t) => { const now = vis(), ch = []; for (const k in now) if (now[k] !== prev[k]) ch.push(["yanar", "söner"].includes(now[k]) ? `${k} ${now[k]}` : `${k} ${now[k]} olur`); prev = now; if (ch.length) ev.push({ t, txt: ch.join(", ") }); };
    diff(0); let quiet = 0;
    for (let k = 1; k <= 400 && quiet < 40; k++) { const n = ev.length; SIM.tick(S); diff(k / hz); quiet = ev.length > n ? 0 : quiet + 1; }
    return ev;
  }
  function finalTest() {
    const P = APP.P, scs = ANALYSIS.scenarios(P).filter(s => s.id !== "base");
    if (!Object.values(P.chips).some(c => CHIPS[c.type])) return "";
    const sel = LS.get("fsc:" + APP.key) || (scs[0] && scs[0].id); const sc = scs.find(s => s.id === sel) || scs[0];
    if (!sc) return `<div class="card"><h2>Sistem testi</h2><p>Projede buton ya da anahtar yok; Simülatör sekmesinden devreyi deneyin.</p></div>`;
    const ev = timeline(sc), fmt = t => t.toFixed(2).replace(".", ",") + " s";
    return `<div class="card"><h2>Sistem testi</h2><p>Saat takılıyken senaryoyu uygulayın ve gerçek devrede gördüklerinizi bu zaman çizelgesiyle karşılaştırın. Süreler saat frekansına (${P.clockHz} Hz) göre hesaplandı; ±1 darbe fark normaldir.</p>
      <div class="ctl" style="margin-bottom:10px"><label for="fsc">Senaryo <select id="fsc">${scs.map(s => `<option value="${esc(s.id)}"${s.id === sc.id ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label></div>
      <p class="muted">${esc(sc.how)}</p><ul class="tl">${ev.map(e => `<li><b>${fmt(e.t)}</b><span>${esc(e.txt)}</span></li>`).join("")}</ul>
      <p class="muted" style="margin-top:8px">Simülatör sekmesinde aynı düğmelere basarak devrenin ne yapması gerektiğini canlı da görebilirsiniz.</p></div>`;
  }
  APP.timeline = timeline;
  $("#v-kurulum").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.st != null) { curStage = +b.dataset.st; LS.set("stage:" + APP.key, curStage); renderSetup(); $("#v-kurulum").scrollIntoView({ block: "start" }); }
    if (b.id === "ckreset") { const ck = ckGet(); (APP.CL[curStage] || []).forEach(it => delete ck[it.key]); ckSet(ck); renderSetup(); } });
  $("#v-kurulum").addEventListener("change", e => { const t = e.target;
    if (t.dataset.k) { const ck = ckGet(); if (t.checked) ck[t.dataset.k] = 1; else delete ck[t.dataset.k]; ckSet(ck); const y = scrollY; renderSetup(); scrollTo(0, y); }
    if (t.id === "tsc") { LS.set("tsc:" + APP.key + ":" + t.dataset.stage, t.value); const y = scrollY; renderSetup(); scrollTo(0, y); }
    if (t.id === "fsc") { LS.set("fsc:" + APP.key, t.value); const y = scrollY; renderSetup(); scrollTo(0, y); } });
  /* ---------- Entegreler ---------- */
  function pinoutSVG(type, id) {
    const lib = CHIPS[type], n = lib.n, k = n / 2, W = 250, rowH = 20, H = k * rowH + 24;
    let s = `<svg class="pinout" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(type)} bacak bağlantısı">`;
    s += `<rect x="80" y="6" width="90" height="${H - 12}" rx="6" fill="var(--chip)"/><path d="M115 6 a10 10 0 0 0 20 0" fill="var(--card)"/>`;
    s += `<text x="125" y="${H / 2 + 4}" text-anchor="middle" fill="var(--chiptext)" font-size="13" font-weight="700">${esc(type)}</text>`;
    for (let i = 0; i < k; i++) { const y = 20 + i * rowH, pl = i + 1, pr = n - i;
      s += `<text x="74" y="${y + 4}" text-anchor="end" fill="var(--ink)">${esc(lib.pins[pl])}</text><text x="88" y="${y + 4}" fill="var(--chiptext)" font-size="10">${pl}</text>`;
      s += `<text x="176" y="${y + 4}" fill="var(--ink)">${esc(lib.pins[pr])}</text><text x="162" y="${y + 4}" text-anchor="end" fill="var(--chiptext)" font-size="10">${pr}</text>`; }
    return s + `</svg>`;
  }
  function renderChips() {
    const P = APP.P, box = $("#v-entegre"); if (!P) { box.innerHTML = `<div class="card"><p>Önce bir proje yükleyin.</p></div>`; return; }
    const types = {}; Object.keys(P.chips).sort(IMPORT.byNum).forEach(id => { const t = P.chips[id].type; (types[t] = types[t] || []).push(id); });
    box.innerHTML = Object.keys(types).map(t => { const lib = CHIPS[t];
      if (!lib) return `<div class="card"><h2>${esc(t)} <small class="muted">(${types[t].join(", ")})</small></h2><p>Bu entegre kütüphanede yok. Veri sayfasına bakın.</p></div>`;
      return `<div class="card"><h2>${esc(t)}: ${esc(lib.name)} <small class="muted">(${types[t].join(", ")})</small></h2>
        <div class="chipcard"><div>${pinoutSVG(t)}<p class="muted" style="font-size:.85rem">Üstten görünüş, çentik yukarıda. Breadboard'da çentik solda olunca 1. pin sol altta kalır.</p></div>
        <div><p>${esc(lib.desc)}</p><div class="tscroll"><table class="t"><thead><tr>${lib.tt[0].map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${lib.tt.slice(1).map(r => `<tr>${r.map(x => `<td class="m">${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div></div></div>`; }).join("");
  }
  /* ---------- başlat ---------- */
  window.addEventListener("DOMContentLoaded", () => {
    const saved = LS.get("proj");
    if (saved) { const r = IMPORT.fromCSV(saved, "kayit.csv"); if (Object.keys(r.P.chips).length) setProject(r.P, true); }
    if (!APP.P) { renderSetup(); renderChips(); if (window.MAPVIEW) MAPVIEW.render(); if (window.FAULT) FAULT.render(); if (window.SIMUI) SIMUI.render(); }
    showTab(location.hash.slice(1) || LS.get("tab") || "proje");
  });
})();
