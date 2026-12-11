"""Newspaper look: read the numbers the page really draws at the moments they are on screen and compare them with data.js,
then read the finished video. Called by ../_radar/run_edition.py before and after the render; by hand (from the repo root):
    python projects/_radar-news/check.py projects/market-radar-daily-news
Anything listed here means the newspaper reel is not used that day and the dark look is made instead."""
import json
import subprocess
import sys
from pathlib import Path


def page(proj):
    from playwright.sync_api import sync_playwright
    bad, errs = [], []
    with sync_playwright() as p:
        br = p.chromium.launch(args=["--allow-file-access-from-files"])
        pg = br.new_page(viewport={"width": 1080, "height": 1920})
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("requestfailed", lambda r: errs.append(f"missing file {r.url.rsplit('/', 1)[-1]}"))
        pg.goto((Path(proj).resolve() / "index.html").as_uri())
        pg.wait_for_function("window.K && document.fonts.status === 'loaded' && Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)", timeout=60000)
        day, C = pg.evaluate("window.DAY"), pg.evaluate("window.RADAR")
        mk = day["mk"]

        def f(m):
            return "مغلق" if m.get("closed") else ("−" if m["pct"] < 0 else "+" if m["pct"] else "") + f"{abs(m['pct']):.2f}٪"

        def vis(t, sel):
            return pg.evaluate("""([t, sel]) => { K.seek(t); return [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect();
                return getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > .9 && r.width && r.bottom > 0 && r.top < 1920; }).map(e => e.textContent.trim()); }""", [t, sel])

        def same(what, got, want):
            if got != want:
                bad.append(f"{what}: shows {got}, data {want}")
        for c in C["lands"]:
            ms = [mk[k] for k in c["idx"]]
            if c.get("num"):
                t = c["leave"] - 0.06
                stay = [f(mk[o["lead"]]) for o in C["lands"] if o.get("stay") and o["stay"]["at"] <= t < o["stay"]["out"]]
                same(f"{c['lead']} at {t:.2f}s", sorted(vis(t, ".num .o")), sorted([f(ms[0])] + stay))
                if not ms[0].get("closed") and ms[0]["lvl"] not in vis(t, ".sheet .lv"):
                    bad.append(f"{c['lead']} level: shows {vis(t, '.sheet .lv')}, data {ms[0]['lvl']}")
            else:
                t = c["leave"] - 0.2
                same(f"{c['id']} slips", vis(t, ".slip .pc"), [f(m) for m in ms])
                same(f"{c['id']} levels", [x for x in vis(t, ".slip .lv") if x], [m["lvl"] for m in ms if not m.get("closed")])
        tb = C["t"]["end"] - 1.1
        route = [s["k"] for s in C["stops"]]
        same("last board", vis(tb, ".colv"), [f(mk[k]) for k in sorted((k for k in route if not mk[k].get("closed")), key=lambda k: -mk[k]["pct"])] +
             ["مغلق" for k in route if mk[k].get("closed")])
        live = [m["pct"] for m in mk.values() if not m.get("closed")]
        same("counters", sorted(vis(tb, ".cnt .n")), sorted(str(n) for n in (sum(x > 0 for x in live), sum(x < 0 for x in live), sum(x == 0 for x in live)) if n))
        cm = " ".join(vis(tb, ".cm"))
        bad += [f"oil / gold: {x} not in {cm}" for x in (day["brent"]["price"], f(day["brent"]), f(day["gold"])) if x not in cm]
        if not vis(1.5, ".lay > .h") or day["date"] not in " ".join(vis(1.5, ".hd-d")):
            bad.append("the opening headline or the date is missing")
        # nothing cut by the edge of the frame
        for t, sel in ((1.7, ".lay > .h, .num .o, .chip"), (tb, ".colv, .who, .cnt, .cm")):
            bad += [f"cut by the frame at {t:.1f}s: {x}" for x in pg.evaluate("""([t, sel]) => { K.seek(t); return [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect();
                return getComputedStyle(e).visibility === 'visible' && r.width && r.bottom > 0 && r.top < 1920 && (r.left < 12 || r.right > 1068); }).map(e => e.textContent.trim()); }""", [t, sel])]
        dur = pg.evaluate("K.duration")
        br.close()
    return bad + [f"page error: {e}" for e in errs], dur


def video(mp4, dur):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,r_frame_rate,width,height:format=duration", "-of", "json", str(mp4)],
                         capture_output=True, text=True, check=True).stdout
    d = json.loads(out)
    v = next(s for s in d["streams"] if s["codec_type"] == "video")
    bad = []
    if (v["width"], v["height"], v["r_frame_rate"]) != (1080, 1920, "60/1"):
        bad.append(f"video is {v['width']}x{v['height']} {v['r_frame_rate']}")
    if not any(s["codec_type"] == "audio" for s in d["streams"]):
        bad.append("no audio")
    if abs(float(d["format"]["duration"]) - dur) > 0.3:
        bad.append(f"video is {float(d['format']['duration']):.2f} s, expected {dur}")
    return bad


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    problems, _ = page(sys.argv[1])
    print("\n".join(problems) or "numbers on screen match data.js")
    sys.exit(1 if problems else 0)
