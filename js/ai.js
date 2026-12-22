/* İsteğe bağlı: raporu kullanıcının kendi Claude API anahtarıyla tabloya çevir.
   Anahtar yalnızca bu tarayıcıda kalır; istek doğrudan api.anthropic.com'a gider. */
(function () {
  const $ = s => document.querySelector(s);
  const LS = { get(k) { try { return localStorage.getItem("devrekur:" + k); } catch (e) { return null; } }, set(k, v) { try { if (v == null) localStorage.removeItem("devrekur:" + k); else localStorage.setItem("devrekur:" + k, v); } catch (e) {} } };
  function b64(buf) { let s = "", u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  /* .docx metnini tablolarıyla birlikte düz yazıya çevir */
  async function docxText(buf) {
    const zip = await JSZip.loadAsync(buf), xml = await zip.file("word/document.xml").async("string");
    const doc = new DOMParser().parseFromString(xml, "application/xml"), W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const txt = el => Array.from(el.getElementsByTagNameNS(W, "t")).map(t => t.textContent).join("");
    const out = [];
    for (const el of Array.from(doc.getElementsByTagNameNS(W, "body")[0].children)) {
      if (el.localName === "p") { const t = txt(el).trim(); if (t) out.push(t); }
      else if (el.localName === "tbl") { out.push(""); Array.from(el.getElementsByTagNameNS(W, "tr")).forEach(tr => out.push("| " + Array.from(tr.getElementsByTagNameNS(W, "tc")).map(tc => txt(tc).trim().replace(/\|/g, "/")).join(" | ") + " |")); out.push(""); }
    }
    return out.join("\n");
  }
  async function contentFor(f) {
    const n = f.name.toLowerCase(), buf = await f.arrayBuffer();
    if (n.endsWith(".pdf")) return { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64(buf) } };
    if (/\.(png|jpe?g|gif|webp)$/.test(n)) return { type: "image", source: { type: "base64", media_type: f.type || "image/png", data: b64(buf) } };
    if (n.endsWith(".docx")) return { type: "text", text: "RAPOR (" + f.name + "):\n\n" + await docxText(buf) };
    if (n.endsWith(".doc")) throw new Error("Eski .doc biçimi okunamıyor. Word'de 'Farklı kaydet → .docx' yapın.");
    return { type: "text", text: "RAPOR (" + f.name + "):\n\n" + new TextDecoder().decode(buf) };
  }
  async function convert(file, key, model) {
    const block = await contentFor(file);
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model, max_tokens: 16000, messages: [{ role: "user", content: [block, { type: "text", text: window.AI_PROMPT }] }] })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { const m = (j.error && j.error.message) || res.statusText;
      if (res.status === 401) throw new Error("API anahtarı geçersiz.");
      if (res.status === 400 && /credit|balance/i.test(m)) throw new Error("API hesabınızda kredi yok. console.anthropic.com → Billing bölümünden kredi yükleyin.");
      if (res.status === 429) throw new Error("Çok fazla istek; bir dakika sonra tekrar deneyin.");
      throw new Error(`Claude hata döndürdü (${res.status}): ${m}`); }
    let text = (j.content || []).filter(c => c.type === "text").map(c => c.text).join("\n");
    const m = text.match(/```(?:csv)?\s*\n([\s\S]*?)```/); if (m) text = m[1];
    if (j.stop_reason === "max_tokens") throw new Error("Cevap yarıda kesildi (rapor çok uzun). Raporu bölerek deneyin ya da promptu kopyalayıp sohbette kullanın.");
    return text.trim();
  }
  function status(t, lvl) { const el = $("#aistat"); el.hidden = !t; el.className = "res " + (lvl || "more"); el.textContent = t || ""; }
  window.addEventListener("DOMContentLoaded", () => {
    const k = LS.get("apikey"); if (k) { $("#aikey").value = k; $("#airem").checked = true; }
    const md = LS.get("aimodel"); if (md) $("#aimodel").value = md;
    $("#aimodel").addEventListener("change", e => LS.set("aimodel", e.target.value));
    $("#airem").addEventListener("change", e => LS.set("apikey", e.target.checked ? $("#aikey").value.trim() : null));
    $("#aikey").addEventListener("input", e => { if ($("#airem").checked) LS.set("apikey", e.target.value.trim()); });
    $("#aifile").addEventListener("change", async e => {
      const f = e.target.files[0]; e.target.value = ""; if (!f) return;
      const key = $("#aikey").value.trim(); if (!key) { status("Önce API anahtarınızı girin.", "bad"); return; }
      status(`${f.name} Claude'a gönderildi, tablo hazırlanıyor. Bu 30 saniye ile 2 dakika sürebilir…`, "more");
      try { const csv = await convert(f, key, $("#aimodel").value);
        const r = IMPORT.fromCSV(csv, f.name.replace(/\.[^.]+$/, "") + ".csv");
        if (!Object.keys(r.P.chips).length) throw new Error("Claude'un cevabında entegre tablosu bulunamadı. Cevap: " + csv.slice(0, 200));
        $("#paste").value = csv; APP.importErrs = r.errs; APP.setProject(r.P);
        status(`Tablo yüklendi: ${Object.keys(r.P.chips).length} entegre, ${Object.keys(r.P.parts).length} panel parçası. Yapay zekâ hata yapabilir: aşağıdaki Kontrol bölümüne bakın. Tablo, düzeltmeniz için aşağıdaki kutuya da kondu.`, "ok"); }
      catch (err) { status(/Failed to fetch|NetworkError|Load failed/i.test(err.message) ? "Claude'a bağlanılamadı. İnternet bağlantınızı kontrol edin; uygulamayı Claude içindeki sürümden açtıysanız GitHub sürümünü kullanın." : err.message, "bad"); }
    });
  });
})();
