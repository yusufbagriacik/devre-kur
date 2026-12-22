/* Arıza bulma: ölçülen değerleri girip "Kontrol et". */
(function () {
  let cur = null, D = null, Dkey = "";
  const A = () => window.APP;
  function st() { const a = A(); try { return JSON.parse(a.LS.get("flt:" + a.key + ":" + cur) || "null"); } catch (e) { return null; } }
  function save(s) { const a = A(); a.LS.set("flt:" + a.key + ":" + cur, JSON.stringify(s)); }
  function render() {
    const a = A(), box = document.getElementById("v-ariza"), esc = a.esc;
    if (!a.P) { box.innerHTML = `<div class="card"><p>Önce Proje sekmesinden bir rapor ya da tablo yükleyin.</p></div>`; return; }
    if (!Object.values(a.P.chips).some(c => CHIPS[c.type] && c.type !== "555")) { box.innerHTML = `<div class="card"><p>Projedeki entegrelerin hiçbiri kütüphanede yok; arıza bulma çalışamıyor.</p></div>`; return; }
    const scs = ANALYSIS.scenarios(a.P); if (!cur || !scs.some(s => s.id === cur)) cur = a.LS.get("fltcur:" + a.key) || scs[0].id; if (!scs.some(s => s.id === cur)) cur = scs[0].id;
    const sc = scs.find(s => s.id === cur);
    if (Dkey !== a.key + cur) { D = ANALYSIS.makeDiag(a.P, a.L, sc); Dkey = a.key + cur; }
    let S = st(); if (!S) S = { rows: D.defaultRows.slice(), m: {}, why: {}, res: null };
    const rows = S.rows.filter(x => S.why[x]).concat(S.rows.filter(x => !S.why[x]));
    const r = S.res, adv = ANALYSIS.clockAdvice(a.P, a.L);
    let h = `<div class="card"><h2>Arıza bulma</h2><p>Ölçtüğünüz değerleri girin ve <b>Kontrol et</b>'e basın. Sayfa sinyal akışında ilk yanlış pini bulur, gerekirse ölçülecek yeni pinleri tabloya ekler (sarı satırlar) ve sonunda sorunlu kabloyu ya da entegreyi söyler.</p>
      <div class="ctl"><label for="fsel">Senaryo <select id="fsel">${scs.map(s => `<option value="${esc(s.id)}"${s.id === cur ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label></div>
      <p style="margin-top:10px"><b>Nasıl:</b> ${adv ? esc(adv) + " " : ""}${esc(sc.how)} Multimetreyi entegrenin bacağına değdirin: 0,8 V altı = <b>0 V</b>, 2,4 V üstü = <b>5 V</b>, ikisinin arası = <b>Arada</b>. Ölçmediğiniz pini boş bırakın.</p></div>`;
    if (r) h += `<div class="res ${r.level}" id="fres"><b>${r.level === "ok" ? "Sonuç" : r.level === "bad" ? "Sorun bulundu" : "Devam"}</b><p>${esc(r.verdict)}</p>${r.focus ? `<button class="lnk" data-map="${esc(r.focus)}">Haritada göster: ${esc(r.focus[0] === "@" ? r.focus.slice(1) : r.focus)}</button>` : ""}${r.asks && r.asks.length ? `<p>Tabloya ${r.asks.length} yeni pin eklendi (sarı satırlar). Onları ölçüp tekrar "Kontrol et"e basın.</p>` : ""}</div>`;
    h += `<div class="tscroll"><table class="t"><thead><tr><th>Pin</th><th>Sinyal</th><th>Olması gereken</th><th>Ölçtüğünüz</th></tr></thead><tbody>${rows.map(x => {
      const v = S.m[x], isV = D.V.has(x), e = D.E[x], ev = e === "Z" || e === "X" ? "x" : String(e);
      const cls = (S.why[x] ? "new " : "") + (v && !isV ? (v === ev ? "good" : "badr") : "");
      return `<tr class="${cls}"><td><button class="lnk" data-map="${esc(x)}">${esc(x[0] === "@" ? x.slice(1) : x)}</button>${S.why[x] ? `<small>${esc(S.why[x])}</small>` : ""}</td><td class="m">${esc(D.sigOf(x))}</td>
        <td class="m ${isV ? "" : a.vcls(e)}">${isV ? "değişken, bakmayın" : a.vtxt(e)}</td>
        <td><div class="seg">${[["0", "0 V"], ["1", "5 V"], ["x", "Arada"]].map(o => `<button data-pin="${esc(x)}" data-v="${o[0]}" aria-pressed="${v === o[0]}">${o[1]}</button>`).join("")}</div></td></tr>`; }).join("")}</tbody></table></div>
      <div class="row"><button class="btn pri" id="fchk">Kontrol et</button><button class="btn" id="frst">Bu senaryoyu sıfırla</button><button class="btn" id="fcpy">Sonuçları kopyala</button></div>`;
    box.innerHTML = h; box._S = S;
  }
  document.addEventListener("click", e => { const box = document.getElementById("v-ariza"); if (!box.contains(e.target)) return; const b = e.target.closest("button"); if (!b) return; const S = box._S;
    if (b.dataset.pin) { const x = b.dataset.pin; if (S.m[x] === b.dataset.v) delete S.m[x]; else S.m[x] = b.dataset.v; save(S); render(); return; }
    if (b.dataset.map) { MAPVIEW.show(b.dataset.map); return; }
    if (b.id === "fchk") { const r = D.diagnose(S.m); (r.asks || []).forEach(([x, why]) => { if (!S.rows.includes(x)) S.rows.push(x); S.why[x] = why; }); S.res = r; save(S); render();
      const rb = document.getElementById("fres"); if (rb) rb.scrollIntoView({ block: "nearest" }); return; }
    if (b.id === "frst") { A().LS.set("flt:" + A().key + ":" + cur, "null"); render(); return; }
    if (b.id === "fcpy") { const lines = [`Senaryo: ${cur}`].concat(S.rows.filter(x => S.m[x]).map(x => `${x} (${D.sigOf(x)}): ölçülen ${S.m[x] === "x" ? "arada" : S.m[x] === "1" ? "5 V" : "0 V"}, olması gereken ${D.V.has(x) ? "değişken" : A().vtxt(D.E[x])}`));
      if (S.res) lines.push("Sonuç: " + S.res.verdict); const t = lines.join("\n");
      navigator.clipboard.writeText(t).then(() => { b.textContent = "Kopyalandı"; setTimeout(() => b.textContent = "Sonuçları kopyala", 1500); }).catch(() => { const ta = document.createElement("textarea"); ta.value = t; ta.rows = 8; ta.style.width = "100%"; box.appendChild(ta); ta.select(); }); }
  });
  document.addEventListener("change", e => { if (e.target.id === "fsel") { cur = e.target.value; A().LS.set("fltcur:" + A().key, cur); render(); } });
  window.FAULT = { render };
})();
