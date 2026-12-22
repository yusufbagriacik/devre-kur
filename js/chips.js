/* Entegre kütüphanesi: bacak adları, besleme, çıkışlar, mantık modeli, doğruluk tablosu.
   Model sözleşmesi:
     eval(g, st, o): g(p) girişin mantık değeri (0/1), st entegrenin iç durumu, o[p]=çıkış değeri.
     clocks: [{pin, edge:"rise"|"fall", run(g, st)}]  run, kenar anında girişleri okuyup
             bir "uygula" fonksiyonu döndürür (bütün kenarlar toplandıktan sonra uygulanır).
     init(): rastgele/sıfır başlangıç durumu.  */
(function () {
  const L = {};
  const quad2 = (fn, name, desc, tt) => ({
    n: 14, vcc: 14, gnd: 7, name, desc, tt,
    pins: {1:"1A",2:"1B",3:"1Y",4:"2A",5:"2B",6:"2Y",7:"GND",8:"3Y",9:"3A",10:"3B",11:"4Y",12:"4A",13:"4B",14:"VCC"},
    outs: [3, 6, 8, 11],
    eval(g, st, o) { [[1,2,3],[4,5,6],[9,10,8],[12,13,11]].forEach(([a,b,y]) => { o[y] = fn(g(a), g(b)); }); }
  });
  L["7400"] = quad2((a,b)=>1-(a&b), "4× 2 girişli NAND", "Çıkış, iki giriş de 1 iken 0 olur.", [["A","B","Y"],[0,0,1],[0,1,1],[1,0,1],[1,1,0]]);
  L["7408"] = quad2((a,b)=>a&b, "4× 2 girişli AND", "Çıkış, iki giriş de 1 iken 1 olur.", [["A","B","Y"],[0,0,0],[0,1,0],[1,0,0],[1,1,1]]);
  L["7432"] = quad2((a,b)=>a|b, "4× 2 girişli OR", "Çıkış, girişlerden biri 1 ise 1 olur.", [["A","B","Y"],[0,0,0],[0,1,1],[1,0,1],[1,1,1]]);
  L["7486"] = quad2((a,b)=>a^b, "4× 2 girişli XOR", "Çıkış, girişler farklıysa 1 olur.", [["A","B","Y"],[0,0,0],[0,1,1],[1,0,1],[1,1,0]]);
  L["7402"] = {
    n: 14, vcc: 14, gnd: 7, name: "4× 2 girişli NOR", desc: "Çıkış, iki giriş de 0 iken 1 olur. Çıkışlar 1, 4, 10, 13. pinlerde (diğer kapılardan farklı).",
    tt: [["A","B","Y"],[0,0,1],[0,1,0],[1,0,0],[1,1,0]],
    pins: {1:"1Y",2:"1A",3:"1B",4:"2Y",5:"2A",6:"2B",7:"GND",8:"3A",9:"3B",10:"3Y",11:"4A",12:"4B",13:"4Y",14:"VCC"},
    outs: [1, 4, 10, 13],
    eval(g, st, o) { [[2,3,1],[5,6,4],[8,9,10],[11,12,13]].forEach(([a,b,y]) => { o[y] = (g(a)|g(b)) ? 0 : 1; }); }
  };
  L["7404"] = {
    n: 14, vcc: 14, gnd: 7, name: "6× NOT (evirici)", desc: "Çıkış girişin tersidir.",
    tt: [["A","Y"],[0,1],[1,0]],
    pins: {1:"1A",2:"1Y",3:"2A",4:"2Y",5:"3A",6:"3Y",7:"GND",8:"4Y",9:"4A",10:"5Y",11:"5A",12:"6Y",13:"6A",14:"VCC"},
    outs: [2, 4, 6, 8, 10, 12],
    eval(g, st, o) { [[1,2],[3,4],[5,6],[9,8],[11,10],[13,12]].forEach(([a,y]) => { o[y] = 1 - g(a); }); }
  };
  const tri3 = (fn, name, desc, tt) => ({
    n: 14, vcc: 14, gnd: 7, name, desc, tt,
    pins: {1:"1A",2:"1B",3:"2A",4:"2B",5:"2C",6:"2Y",7:"GND",8:"3Y",9:"3A",10:"3B",11:"3C",12:"1Y",13:"1C",14:"VCC"},
    outs: [6, 8, 12],
    eval(g, st, o) { [[1,2,13,12],[3,4,5,6],[9,10,11,8]].forEach(([a,b,c,y]) => { o[y] = fn(g(a), g(b), g(c)); }); }
  });
  L["7410"] = tri3((a,b,c)=>1-(a&b&c), "3× 3 girişli NAND", "Üç giriş de 1 iken çıkış 0.", [["A","B","C","Y"],["hepsi 1","","",0],["en az biri 0","","",1]]);
  L["7411"] = tri3((a,b,c)=>a&b&c, "3× 3 girişli AND", "Üç giriş de 1 iken çıkış 1.", [["A","B","C","Y"],["hepsi 1","","",1],["en az biri 0","","",0]]);
  L["7427"] = tri3((a,b,c)=>(a|b|c)?0:1, "3× 3 girişli NOR", "Üç giriş de 0 iken çıkış 1.", [["A","B","C","Y"],["hepsi 0","","",1],["en az biri 1","","",0]]);
  const quad4 = (fn, name, desc, tt) => ({
    n: 14, vcc: 14, gnd: 7, name, desc, tt,
    pins: {1:"1A",2:"1B",3:"NC",4:"1C",5:"1D",6:"1Y",7:"GND",8:"2Y",9:"2A",10:"2B",11:"NC",12:"2C",13:"2D",14:"VCC"},
    outs: [6, 8],
    eval(g, st, o) { [[1,2,4,5,6],[9,10,12,13,8]].forEach(([a,b,c,d,y]) => { o[y] = fn(g(a),g(b),g(c),g(d)); }); }
  });
  L["7420"] = quad4((a,b,c,d)=>1-(a&b&c&d), "2× 4 girişli NAND", "Dört giriş de 1 iken çıkış 0.", [["A..D","Y"],["hepsi 1",0],["en az biri 0",1]]);
  L["7421"] = quad4((a,b,c,d)=>a&b&c&d, "2× 4 girişli AND", "Dört giriş de 1 iken çıkış 1.", [["A..D","Y"],["hepsi 1",1],["en az biri 0",0]]);
  L["7430"] = {
    n: 14, vcc: 14, gnd: 7, name: "8 girişli NAND", desc: "Sekiz giriş de 1 iken çıkış 0.",
    tt: [["A..H","Y"],["hepsi 1",0],["en az biri 0",1]],
    pins: {1:"A",2:"B",3:"C",4:"D",5:"E",6:"F",7:"GND",8:"Y",9:"NC",10:"NC",11:"G",12:"H",13:"NC",14:"VCC"},
    outs: [8],
    eval(g, st, o) { o[8] = [1,2,3,4,5,6,11,12].every(p => g(p)) ? 0 : 1; }
  };
  L["7474"] = {
    n: 14, vcc: 14, gnd: 7, name: "2× D flip-flop (PRE', CLR')",
    desc: "CLK yükselen kenarında Q = D. PRE'=0 → Q=1, CLR'=0 → Q=0 (saatten bağımsız). İkisi birden 0 ise Q ve Q' ikisi de 1 olur.",
    tt: [["PRE'","CLR'","CLK","D","Q","Q'"],[0,1,"x","x",1,0],[1,0,"x","x",0,1],[0,0,"x","x",1,1],[1,1,"↑",1,1,0],[1,1,"↑",0,0,1],[1,1,"diğer","x","Q","Q'"]],
    pins: {1:"1CLR'",2:"1D",3:"1CLK",4:"1PRE'",5:"1Q",6:"1Q'",7:"GND",8:"2Q'",9:"2Q",10:"2PRE'",11:"2CLK",12:"2D",13:"2CLR'",14:"VCC"},
    outs: [5, 6, 8, 9],
    init: () => ({ q: [rnd(), rnd()] }),
    eval(g, st, o) {
      [[1,2,3,4,5,6],[13,12,11,10,9,8]].forEach((h, i) => {
        const clr = g(h[0]), pre = g(h[3]);
        if (!pre && clr) st.q[i] = 1; else if (!clr && pre) st.q[i] = 0;
        o[h[4]] = !pre ? 1 : (!clr ? 0 : st.q[i]);
        o[h[5]] = !clr ? 1 : (!pre ? 0 : 1 - st.q[i]);
      });
    },
    clocks: [
      { pin: 3, edge: "rise", run(g, st) { if (!g(1) || !g(4)) return null; const d = g(2); return () => { st.q[0] = d; }; } },
      { pin: 11, edge: "rise", run(g, st) { if (!g(13) || !g(10)) return null; const d = g(12); return () => { st.q[1] = d; }; } }
    ]
  };
  L["74112"] = {
    n: 16, vcc: 16, gnd: 8, name: "2× JK flip-flop (düşen kenar)",
    desc: "CLK düşen kenarında: J=K=0 tut, J=1 K=0 → 1, J=0 K=1 → 0, J=K=1 → ters çevir. PRE', CLR' saatten bağımsız.",
    tt: [["PRE'","CLR'","CLK","J","K","Q"],[0,1,"x","x","x",1],[1,0,"x","x","x",0],[1,1,"↓",0,0,"Q"],[1,1,"↓",1,0,1],[1,1,"↓",0,1,0],[1,1,"↓",1,1,"Q'"]],
    pins: {1:"1CLK",2:"1K",3:"1J",4:"1PRE'",5:"1Q",6:"1Q'",7:"2Q'",8:"GND",9:"2Q",10:"2PRE'",11:"2J",12:"2K",13:"2CLK",14:"2CLR'",15:"1CLR'",16:"VCC"},
    outs: [5, 6, 7, 9],
    init: () => ({ q: [rnd(), rnd()] }),
    eval(g, st, o) {
      [[15,4,5,6],[14,10,9,7]].forEach((h, i) => {
        const clr = g(h[0]), pre = g(h[1]);
        if (!pre && clr) st.q[i] = 1; else if (!clr && pre) st.q[i] = 0;
        o[h[2]] = !pre ? 1 : (!clr ? 0 : st.q[i]);
        o[h[3]] = !clr ? 1 : (!pre ? 0 : 1 - st.q[i]);
      });
    },
    clocks: [[1,3,2,15,4,0],[13,11,12,14,10,1]].map(([c,j,k,clr,pre,i]) => ({ pin: c, edge: "fall",
      run(g, st) { if (!g(clr) || !g(pre)) return null; const J = g(j), K = g(k), q = st.q[i];
        const n = J && K ? 1 - q : J ? 1 : K ? 0 : q; return () => { st.q[i] = n; }; } }))
  };
  L["74138"] = {
    n: 16, vcc: 16, gnd: 8, name: "3→8 kod çözücü (aktif düşük)",
    desc: "G1=1, G2A'=0, G2B'=0 iken (C B A) ile seçilen Y çıkışı 0, diğerleri 1.",
    tt: [["G1","G2A'","G2B'","C B A","Seçili Y"],[1,0,0,"000…111","Y0…Y7 = 0"],[0,"x","x","x","hepsi 1"],["x",1,"x","x","hepsi 1"]],
    pins: {1:"A",2:"B",3:"C",4:"G2A'",5:"G2B'",6:"G1",7:"Y7'",8:"GND",9:"Y6'",10:"Y5'",11:"Y4'",12:"Y3'",13:"Y2'",14:"Y1'",15:"Y0'",16:"VCC"},
    outs: [7, 9, 10, 11, 12, 13, 14, 15],
    eval(g, st, o) { const en = g(6) && !g(4) && !g(5), ix = 4*g(3) + 2*g(2) + g(1);
      [15,14,13,12,11,10,9,7].forEach((p, k) => { o[p] = en && k === ix ? 0 : 1; }); }
  };
  L["74139"] = {
    n: 16, vcc: 16, gnd: 8, name: "2× 2→4 kod çözücü (aktif düşük)",
    desc: "G'=0 iken (B A) ile seçilen Y çıkışı 0, diğerleri 1. G'=1 iken hepsi 1.",
    tt: [["G'","B","A","Y0'","Y1'","Y2'","Y3'"],[1,"x","x",1,1,1,1],[0,0,0,0,1,1,1],[0,0,1,1,0,1,1],[0,1,0,1,1,0,1],[0,1,1,1,1,1,0]],
    pins: {1:"1G'",2:"1A",3:"1B",4:"1Y0'",5:"1Y1'",6:"1Y2'",7:"1Y3'",8:"GND",9:"2Y3'",10:"2Y2'",11:"2Y1'",12:"2Y0'",13:"2B",14:"2A",15:"2G'",16:"VCC"},
    outs: [4, 5, 6, 7, 9, 10, 11, 12],
    eval(g, st, o) { [[1,2,3,[4,5,6,7]],[15,14,13,[12,11,10,9]]].forEach(h => { const ix = 2*g(h[2]) + g(h[1]);
      h[3].forEach((p, k) => { o[p] = (!g(h[0]) && k === ix) ? 0 : 1; }); }); }
  };
  L["74151"] = {
    n: 16, vcc: 16, gnd: 8, name: "8→1 MUX",
    desc: "G'=0 iken Y = D[C B A], W = Y'. G'=1 iken Y=0.",
    tt: [["G'","C B A","Y","W"],[1,"x",0,1],[0,"000","D0","D0'"],[0,"…","…","…"],[0,"111","D7","D7'"]],
    pins: {1:"D3",2:"D2",3:"D1",4:"D0",5:"Y",6:"W",7:"G'",8:"GND",9:"C",10:"B",11:"A",12:"D7",13:"D6",14:"D5",15:"D4",16:"VCC"},
    outs: [5, 6],
    eval(g, st, o) { const y = g(7) ? 0 : g([4,3,2,1,15,14,13,12][4*g(9) + 2*g(10) + g(11)]); o[5] = y; o[6] = 1 - y; }
  };
  L["74153"] = {
    n: 16, vcc: 16, gnd: 8, name: "2× 4→1 MUX",
    desc: "Her yarıda G'=0 iken Y = C[B A]. G'=1 iken Y=0. B ve A iki yarıya ortak.",
    tt: [["G'","B","A","Y"],[1,"x","x",0],[0,0,0,"C0"],[0,0,1,"C1"],[0,1,0,"C2"],[0,1,1,"C3"]],
    pins: {1:"1G'",2:"B",3:"1C3",4:"1C2",5:"1C1",6:"1C0",7:"1Y",8:"GND",9:"2Y",10:"2C0",11:"2C1",12:"2C2",13:"2C3",14:"A",15:"2G'",16:"VCC"},
    outs: [7, 9],
    eval(g, st, o) { const i = 2*g(2) + g(14); o[7] = g(1) ? 0 : g([6,5,4,3][i]); o[9] = g(15) ? 0 : g([10,11,12,13][i]); }
  };
  L["74157"] = {
    n: 16, vcc: 16, gnd: 8, name: "4× 2→1 MUX",
    desc: "G'=0 iken S=0 → Y=A, S=1 → Y=B. G'=1 iken Y=0.",
    tt: [["G'","S","Y"],[1,"x",0],[0,0,"A"],[0,1,"B"]],
    pins: {1:"S",2:"1A",3:"1B",4:"1Y",5:"2A",6:"2B",7:"2Y",8:"GND",9:"3Y",10:"3B",11:"3A",12:"4Y",13:"4B",14:"4A",15:"G'",16:"VCC"},
    outs: [4, 7, 9, 12],
    eval(g, st, o) { [[2,3,4],[5,6,7],[11,10,9],[14,13,12]].forEach(([a,b,y]) => { o[y] = g(15) ? 0 : (g(1) ? g(b) : g(a)); }); }
  };
  const SEG = {0:"abcdef",1:"bc",2:"abdeg",3:"abcdg",4:"bcfg",5:"acdfg",6:"cdefg",7:"abc",8:"abcdefg",9:"abcfg",10:"deg",11:"cdg",12:"bfg",13:"adfg",14:"defg",15:""};
  const SEGP = {a:13,b:12,c:11,d:10,e:9,f:15,g:14};
  const dec7 = (activeLow) => ({
    n: 16, vcc: 16, gnd: 8,
    name: activeLow ? "BCD → 7 segment (aktif düşük, ortak anot)" : "BCD → 7 segment (aktif yüksek, ortak katot)",
    desc: activeLow ? "DCBA girişindeki sayıyı gösterir. Yanan segmentin çıkışı 0 olur; ortak anotlu gösterge ve her segmente direnç gerekir. LT'=0 bütün segmentleri yakar, BI'=0 söndürür."
                    : "DCBA girişindeki sayıyı gösterir. Yanan segmentin çıkışı 1 olur; ortak katotlu gösterge gerekir.",
    tt: [["D C B A","Gösterilen"],["0000","0"],["0001","1"],["0010","2"],["0011","3"],["…","…"],["1001","9"]],
    pins: {1:"B",2:"C",3:"LT'",4:"BI'/RBO'",5:"RBI'",6:"D",7:"A",8:"GND",9:"e",10:"d",11:"c",12:"b",13:"a",14:"g",15:"f",16:"VCC"},
    outs: [9, 10, 11, 12, 13, 14, 15],
    eval(g, st, o) { const d = g(7) + 2*g(1) + 4*g(2) + 8*g(6); const on = !g(3) ? "abcdefg" : !g(4) ? "" : SEG[d];
      for (const s in SEGP) { const lit = on.includes(s); o[SEGP[s]] = activeLow ? (lit ? 0 : 1) : (lit ? 1 : 0); } }
  });
  L["7447"] = dec7(true);
  L["7448"] = dec7(false);
  L["7483"] = {
    n: 16, vcc: 5, gnd: 12, name: "4 bit toplayıcı",
    desc: "Σ = A + B + C0, taşma C4. Besleme pinleri farklı: VCC 5. pin, GND 12. pin.",
    tt: [["A","B","C0","Σ","C4"],["0101","0011",0,"1000",0],["1111","0001",0,"0000",1]],
    pins: {1:"A4",2:"Σ3",3:"A3",4:"B3",5:"VCC",6:"Σ2",7:"B2",8:"A2",9:"Σ1",10:"A1",11:"B1",12:"GND",13:"C0",14:"C4",15:"Σ4",16:"B4"},
    outs: [2, 6, 9, 14, 15],
    eval(g, st, o) { const a = g(10) + 2*g(8) + 4*g(3) + 8*g(1), b = g(11) + 2*g(7) + 4*g(4) + 8*g(16), s = a + b + g(13);
      o[9] = s & 1; o[6] = (s >> 1) & 1; o[2] = (s >> 2) & 1; o[15] = (s >> 3) & 1; o[14] = (s >> 4) & 1; }
  };
  L["74283"] = {
    n: 16, vcc: 16, gnd: 8, name: "4 bit toplayıcı",
    desc: "Σ = A + B + C0, taşma C4.",
    tt: [["A","B","C0","Σ","C4"],["0101","0011",0,"1000",0],["1111","0001",0,"0000",1]],
    pins: {1:"Σ2",2:"B2",3:"A2",4:"Σ1",5:"A1",6:"B1",7:"C0",8:"GND",9:"C4",10:"Σ4",11:"B4",12:"A4",13:"Σ3",14:"A3",15:"B3",16:"VCC"},
    outs: [1, 4, 9, 10, 13],
    eval(g, st, o) { const a = g(5) + 2*g(3) + 4*g(14) + 8*g(12), b = g(6) + 2*g(2) + 4*g(15) + 8*g(11), s = a + b + g(7);
      o[4] = s & 1; o[1] = (s >> 1) & 1; o[13] = (s >> 2) & 1; o[10] = (s >> 3) & 1; o[9] = (s >> 4) & 1; }
  };
  L["7485"] = {
    n: 16, vcc: 16, gnd: 8, name: "4 bit karşılaştırıcı",
    desc: "A ile B'yi karşılaştırır. Tek başına kullanımda A=B girişi 1, A<B ve A>B girişleri 0 olmalı.",
    tt: [["Durum","A>B","A=B","A<B"],["A>B",1,0,0],["A<B",0,0,1],["A=B (girişlere göre)","I>","I=","I<"]],
    pins: {1:"B3",2:"A<Bin",3:"A=Bin",4:"A>Bin",5:"A>Bout",6:"A=Bout",7:"A<Bout",8:"GND",9:"B0",10:"A0",11:"B1",12:"A1",13:"A2",14:"B2",15:"A3",16:"VCC"},
    outs: [5, 6, 7],
    eval(g, st, o) { const a = g(10) + 2*g(12) + 4*g(13) + 8*g(15), b = g(9) + 2*g(11) + 4*g(14) + 8*g(1);
      if (a > b) { o[5] = 1; o[6] = 0; o[7] = 0; } else if (a < b) { o[5] = 0; o[6] = 0; o[7] = 1; }
      else if (g(3)) { o[5] = 0; o[6] = 1; o[7] = 0; } else { o[5] = g(2) ? 0 : 1; o[7] = g(4) ? 0 : 1; o[6] = 0; if (g(2) && g(4)) { o[5] = 0; o[7] = 0; } } }
  };
  const cnt16 = (sync) => ({
    n: 16, vcc: 16, gnd: 8, name: sync ? "4 bit sayıcı (senkron temizleme)" : "4 bit sayıcı (asenkron temizleme)",
    desc: (sync ? "CLR'=0 bir sonraki saat kenarında sıfırlar. " : "CLR'=0 hemen sıfırlar. ") +
          "LOAD'=0 iken saat kenarında DCBA yüklenir. ENP=ENT=1 iken sayar. RCO = ENT·(sayı=15).",
    tt: [["CLR'","LOAD'","ENP","ENT","CLK ↑"],[0,"x","x","x","0000"],[1,0,"x","x","DCBA yükle"],[1,1,1,1,"+1 say"],[1,1,0,"x","tut"],[1,1,"x",0,"tut"]],
    pins: {1:"CLR'",2:"CLK",3:"A",4:"B",5:"C",6:"D",7:"ENP",8:"GND",9:"LOAD'",10:"ENT",11:"QD",12:"QC",13:"QB",14:"QA",15:"RCO",16:"VCC"},
    outs: [11, 12, 13, 14, 15],
    init: () => ({ cnt: Math.floor(Math.random() * 16) }),
    eval(g, st, o) { if (!sync && !g(1)) st.cnt = 0; const n = st.cnt;
      o[14] = n & 1; o[13] = (n >> 1) & 1; o[12] = (n >> 2) & 1; o[11] = (n >> 3) & 1; o[15] = (g(10) && n === 15) ? 1 : 0; },
    clocks: [{ pin: 2, edge: "rise", run(g, st) { let nn;
      if (!g(1)) nn = 0; else if (!g(9)) nn = g(3) + 2*g(4) + 4*g(5) + 8*g(6); else if (g(7) && g(10)) nn = (st.cnt + 1) & 15; else nn = st.cnt;
      return () => { st.cnt = nn; }; } }]
  });
  L["74161"] = cnt16(false);
  L["74163"] = cnt16(true);
  L["74194"] = {
    n: 16, vcc: 16, gnd: 8, name: "4 bit çift yönlü kaydırma yazmacı",
    desc: "S1 S0: 00 tut, 01 sağa kaydır (SR girer), 10 sola kaydır (SL girer), 11 paralel yükle (A-D). CLR'=0 hemen sıfırlar.",
    tt: [["S1","S0","CLK ↑"],[0,0,"tut"],[0,1,"sağa kaydır"],[1,0,"sola kaydır"],[1,1,"ABCD yükle"]],
    pins: {1:"CLR'",2:"SR",3:"A",4:"B",5:"C",6:"D",7:"SL",8:"GND",9:"S0",10:"S1",11:"CLK",12:"QD",13:"QC",14:"QB",15:"QA",16:"VCC"},
    outs: [12, 13, 14, 15],
    init: () => ({ q: [rnd(), rnd(), rnd(), rnd()] }),
    eval(g, st, o) { if (!g(1)) st.q = [0,0,0,0]; o[15] = st.q[0]; o[14] = st.q[1]; o[13] = st.q[2]; o[12] = st.q[3]; },
    clocks: [{ pin: 11, edge: "rise", run(g, st) { if (!g(1)) return null; const s1 = g(10), s0 = g(9), q = st.q.slice(); let nq;
      if (s1 && s0) nq = [g(3), g(4), g(5), g(6)]; else if (!s1 && s0) nq = [g(2), q[0], q[1], q[2]];
      else if (s1 && !s0) nq = [q[1], q[2], q[3], g(7)]; else nq = q; return () => { st.q = nq; }; } }]
  };
  const ripple = (dec) => ({
    n: 14, vcc: 5, gnd: 10, name: dec ? "Onluk sayıcı (0-9, dalgalı)" : "4 bit ikili sayıcı (dalgalı)",
    desc: (dec ? "CKA düşen kenarında QA sayar; CKB, QB-QD'yi 5'e kadar sayar. 0-9 için QA'yı CKB'ye bağlayın. R0(1)=R0(2)=1 sıfırlar, R9'lar 9 yapar. "
               : "CKA düşen kenarında QA; CKB QB-QD'yi sayar. 0-15 için QA'yı CKB'ye bağlayın. R0(1)=R0(2)=1 sıfırlar. ") + "Besleme pinleri farklı: VCC 5. pin, GND 10. pin.",
    tt: [["R0(1)","R0(2)","Sonuç"],[1,1,"0000"],["diğer","","sayar"]],
    pins: dec ? {1:"CKB",2:"R0(1)",3:"R0(2)",4:"NC",5:"VCC",6:"R9(1)",7:"R9(2)",8:"QC",9:"QB",10:"GND",11:"QD",12:"QA",13:"NC",14:"CKA"}
              : {1:"CKB",2:"R0(1)",3:"R0(2)",4:"NC",5:"VCC",6:"NC",7:"NC",8:"QC",9:"QB",10:"GND",11:"QD",12:"QA",13:"NC",14:"CKA"},
    outs: [8, 9, 11, 12],
    init: () => ({ a: rnd(), b: Math.floor(Math.random() * (dec ? 5 : 8)) }),
    eval(g, st, o) { if (g(2) && g(3)) { st.a = 0; st.b = 0; } if (dec && g(6) && g(7)) { st.a = 1; st.b = 4; }
      o[12] = st.a; o[9] = st.b & 1; o[8] = (st.b >> 1) & 1; o[11] = (st.b >> 2) & 1; },
    clocks: [
      { pin: 14, edge: "fall", run(g, st) { if (g(2) && g(3)) return null; return () => { st.a ^= 1; }; } },
      { pin: 1, edge: "fall", run(g, st) { if (g(2) && g(3)) return null; return () => { st.b = (st.b + 1) % (dec ? 5 : 8); }; } }
    ]
  });
  L["7490"] = ripple(true);
  L["7493"] = ripple(false);
  L["555"] = {
    n: 8, vcc: 8, gnd: 1, name: "555 zamanlayıcı (saat üreteci)", clockSource: 3,
    desc: "Astable bağlantıda 3. pin kare dalga verir: f ≈ 1,44 / ((R1 + 2·R2)·C). Uygulama 3. pini saat kaynağı kabul eder.",
    tt: [["Pin","Bağlantı (astable)"],[1,"GND"],[2,"6. pinle birlikte, C'nin + ucu"],[3,"Çıkış (saat)"],[4,"+5 V (RESET')"],[5,"10 nF → GND"],[6,"2. pinle birlikte"],[7,"R1 ile R2 arası"],[8,"+5 V"]],
    pins: {1:"GND",2:"TRIG",3:"OUT",4:"RESET'",5:"CTRL",6:"THR",7:"DIS",8:"VCC"},
    outs: [3],
    eval(g, st, o) { o[3] = st.clk || 0; }
  };
  L["NE555"] = L["555"]; L["LM555"] = L["555"];
  function rnd() { return Math.random() < 0.5 ? 1 : 0; }
  const ALIAS = { "74LS": "", "74HC": "", "74HCT": "", "74F": "", "74S": "", "74ALS": "", "SN": "", "DM": "" };
  function normType(t) {
    let s = String(t || "").toUpperCase().replace(/\s+/g, "");
    if (/^(NE|LM)?555/.test(s)) return "555";
    s = s.replace(/^(SN|DM|HD|MC)/, "");
    const m = s.match(/^74(LS|HCT|HC|ALS|AS|F|S|L)?(\d{2,3})/);
    if (m) return "74" + m[2];
    const m2 = s.match(/^(\d{4,5})$/); if (m2) return m2[1];
    return s;
  }
  window.CHIPS = L;
  window.normType = normType;
  window.SEGMAP = SEG;
})();
