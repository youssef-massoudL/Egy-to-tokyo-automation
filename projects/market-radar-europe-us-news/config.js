/* Market Radar newspaper, Europe -> New York. Same route, indices and wording as ../market-radar-europe-us; layout values are for ../_radar-news/scene.js. at = the country lands (a hit in the music), leave = the camera moves on. */
window.RADAR = {
  kick: "أسواق الغرب",
  t: { page: 2.02, board: 13.6, move: 14.28, gap: 0.2, oil: 16, gold: 16.55, end: 19.6, dur: 21.701 },   // the hits in ../_radar/audio.m4a, as in the dark reel
  stops: [
    { k: "dax", name: "داكس", code: "DAX", rank: "ألمانيا" },
    { k: "cac", name: "كاك 40", code: "CAC 40", rank: "فرنسا" },
    { k: "ftse", name: "فوتسي 100", code: "FTSE 100", rank: "بريطانيا" },
    { k: "dow", name: "داو جونز", code: "DJIA", rank: "30 شركة عملاقة", slip: 330, at: 7.62 },
    { k: "spx", name: "إس آند بي 500", code: "S&amp;P 500", rank: "500 شركة كبرى", slip: 574, at: 9.22 },
    { k: "ndq", name: "ناسداك", code: "NASDAQ", rank: "تقوده التكنولوجيا", slip: 818, at: 10.82 },
  ],
  // lead: the index whose number and colour speak for the country; view: where the country sits; lm: landmark at the stop;
  // row: which part of the country's relief its strip on the last board is cut from (fractions of its box)
  lands: [
    { id: "de", name: "ألمانيا", city: "فرانكفورت", pin: "frankfurt", lead: "dax", idx: ["dax"], title: "داكس", sub: "البورصة الألمانية", at: 2.5, leave: 3.6,
      view: { x: 690, y: 684, s: 1.13 }, lm: { h: 480, x: -20 }, row: { w: 0.8, x: 0.1, y: 0.5 }, num: { x: 665, y: 590, size: 196, rot: -3 } },
    { id: "fr", name: "فرنسا", city: "باريس", pin: "paris", lead: "cac", idx: ["cac"], title: "كاك 40", sub: "البورصة الفرنسية", at: 4.02, leave: 5.02,
      view: { x: 665, y: 690, s: 1.0 }, lm: { h: 830, x: -10 }, row: { w: 0.7, x: 0.15, y: 0.5 }, num: { x: 672, y: 640, size: 196, rot: 2 } },
    { id: "gb", name: "بريطانيا", city: "لندن", pin: "london", lead: "ftse", idx: ["ftse"], title: "فوتسي 100", sub: "بورصة لندن", at: 5.42, leave: 6.72,
      view: { x: 740, y: 690, s: 0.9 }, lm: { h: 810, x: 46 }, row: { w: 0.7, x: 0.25, y: 0.7 }, num: { x: 665, y: 740, size: 196, rot: -2 } },
    { id: "us", name: "أمريكا", city: "نيويورك", pin: "newyork", lead: "spx", idx: ["dow", "spx", "ndq"], title: "وول ستريت", sub: "البورصة الأمريكية", tag: ["3", "مؤشرات"], at: 7.6, leave: 13.4, dip: 0.33,
      view: { x: 424, y: 612, s: 0.43 }, lm: { h: 830, x: 775 }, row: { w: 0.5, x: 0.2, y: 0.45 } },
  ],
  // opening: first the country with the biggest move, then the other side of the day
  open: [{ x: 560, y: 900, w: 900, h: 520, size: 236, ny: 880, rot: -2 }, { x: 815, y: 1262, w: 400, h: 350, size: 168, nx: 374, ny: 1262, rot: 2 }],
};
