/* Market Radar newspaper, Cairo -> Tokyo. Same route, indices and wording as ../market-radar-daily; layout values are for ../_radar-news/scene.js. at = the country lands (a hit in the music), leave = the camera moves on. */
window.RADAR = {
  kick: "من القاهرة لطوكيو",
  home: "egx30",   // Egypt always opens
  t: { page: 2.46, board: 21.1, move: 21.8, gap: 0.3, oil: 24.9, gold: 25.4, end: 28.6, dur: 30.701 },   // one second more per country than the dark reel, so this edition has its own audio.m4a with the hits moved
  stops: [
    { k: "egx30", name: "EGX30", code: "EGX30", rank: "مصر" },
    { k: "tasi", name: "تاسي", code: "TASI", rank: "السعودية" },
    { k: "dfmgi", name: "سوق دبي", code: "DFMGI", rank: "المؤشر العام", colSub: "الإمارات", slip: 596, at: 7.92 },
    { k: "fadgi", name: "فوتسي أبوظبي", code: "FADGI", rank: "المؤشر العام", colSub: "الإمارات", slip: 836, at: 8.62 },
    { k: "nifty", name: "نيفتي 50", code: "NIFTY 50", rank: "الهند" },
    { k: "hsi", name: "هانج سنج", code: "HSI", rank: "هونج كونج" },
    { k: "kospi", name: "كوسبي 200", code: "KOSPI 200", rank: "كوريا" },
    { k: "n225", name: "نيكاي 225", code: "N225", rank: "اليابان" },
  ],
  lands: [
    { id: "eg", name: "مصر", city: "القاهرة", pin: "cairo", lead: "egx30", idx: ["egx30"], title: "EGX30", sub: "البورصة المصرية", at: 3, leave: 4.9,
      view: { x: 680, y: 680, s: 1.16 }, lm: { h: 330, x: -24, sink: 70 }, num: { x: 665, y: 560, size: 196, rot: -3 }, row: { w: 0.8, x: 0.1, y: 0.4 } },
    { id: "sa", name: "السعودية", city: "الرياض", pin: "riyadh", lead: "tasi", idx: ["tasi"], title: "تاسي", sub: "البورصة السعودية", at: 5.52, leave: 7.34,
      view: { x: 700, y: 680, s: 0.68 }, lm: { h: 560, x: 28, sink: 100 }, num: { x: 690, y: 640, size: 190, rot: 2 }, row: { w: 0.6, x: 0.2, y: 0.5 } },
    { id: "ae", name: "الإمارات", city: "دبي", pin: "dubai", lead: "dfmgi", idx: ["dfmgi", "fadgi"], title: "الإمارات", sub: "دبي وأبوظبي", tag: ["مؤشرين", "DFMGI · FADGI"], at: 7.92, leave: 10.48,
      view: { x: 430, y: 590, s: 2.75 }, lm: { h: 590, x: 858, sink: 110 }, row: { w: 0.6, x: 0.25, y: 0.7 } },
    { id: "in", name: "الهند", city: "مومباي", pin: "mumbai", lead: "nifty", idx: ["nifty"], title: "نيفتي 50", sub: "البورصة الهندية", at: 11.1, leave: 12.96,
      view: { x: 660, y: 690, s: 0.48 }, lm: { h: 310, x: 10, sink: 62 }, num: { x: 640, y: 620, size: 190, rot: -2 }, row: { w: 0.5, x: 0.2, y: 0.5 } },
    { id: "hk", name: "هونج كونج", city: "هونج كونج", pin: "hongkong", lead: "hsi", idx: ["hsi"], title: "هانج سنج", sub: "بورصة هونج كونج", at: 13.7, leave: 15.56,
      view: { x: 650, y: 690, s: 20 }, lm: { h: 560, x: 40, sink: 100 }, num: { x: 660, y: 470, size: 190, rot: 2 }, row: { w: 0.8, x: 0.1, y: 0.35 } },
    { id: "kr", name: "كوريا", city: "سول", pin: "seoul", lead: "kospi", idx: ["kospi"], title: "كوسبي 200", sub: "البورصة الكورية", at: 16.3, leave: 17.9,
      view: { x: 720, y: 680, s: 2.25 }, lm: { h: 250, x: -14, sink: 46 }, num: { x: 675, y: 590, size: 190, rot: -3, dur: 0.34 }, row: { w: 0.6, x: 0.2, y: 0.5 },
      stay: { x: 196, y: 560, size: 104, rot: -3, at: 18.66, out: 21 } },
    { id: "jp", name: "اليابان", city: "طوكيو", pin: "tokyo", lead: "n225", idx: ["n225"], title: "نيكاي 225", sub: "البورصة اليابانية", at: 18.5, leave: 20.9,
      view: { x: 560, y: 690, s: 0.76 }, lm: { h: 400, x: 800, sink: 80 }, num: { x: 622, y: 800, size: 168, rot: 2 }, row: { w: 0.5, x: 0.3, y: 0.55 } },
  ],
  open: [{ x: 560, y: 905, w: 820, h: 470, size: 226, ny: 890, rot: -2 }, { x: 815, y: 1270, w: 400, h: 340, size: 168, nx: 374, ny: 1262, rot: 2 }],
};
