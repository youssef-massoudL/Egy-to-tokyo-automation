"""The newspaper look of the EGX and Saudi close pictures (KANZ_LOOK=news, see cloud/look.py).

market_post.py fetches, waits, checks and counts exactly as it always did; this file only takes those same facts, writes the short Egyptian
lines of the newspaper page by fixed rules, and draws template_news.html. It never changes what the dark picture says.
If anything here fails, make() returns False and market_post.py draws the dark picture instead.

Rules
  headline   last session of the week: «أسبوع خاسر للبورصة» (with «تالت ...» from the third week in a row); other days, the first that is true:
             unchanged (under 0.05%) / third or later session in a row the same way / lowest or highest close in more than five sessions /
             most companies went the other way / how much the index moved.
  companies  up, unchanged and down are shown separately, one dot per company. The dark picture still counts unchanged with the decliners,
             and the trading share keeps that same split, so its label says «نزلت أو ثابتة».
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
MINUS = "−"
NTH = {2: "تاني", 3: "تالت", 4: "رابع", 5: "خامس", 6: "سادس", 7: "سابع", 8: "تامن", 9: "تاسع", 10: "عاشر"}
MARKET = {
    "egx": {"strip": "إغلاق البورصة المصرية", "noun": "البورصة", "to": "للبورصة", "fem": True, "box": "EGX30", "in": " في EGX30",
            "labels": ["أكبر 30 شركة <bdi>EGX30</bdi>", "مؤشر الثلاثيني محدد الأوزان", "فوتسي مصر", "أكبر 100 شركة <bdi>EGX100</bdi>",
                       "المتوسطة والصغيرة <bdi>EGX70</bdi>"]},
    "tasi": {"strip": "إغلاق البورصة السعودية", "noun": "تاسي", "to": "لتاسي", "fem": False, "box": "تاسي", "in": " في تاسي",
             "labels": ["المؤشر العام <bdi>TASI</bdi>", "أكبر 30 شركة <bdi>MT30</bdi>", "الخدمات المالية", "البنوك", "السوق الموازية نمو"]},
}


def n2(x):
    return f"<bdi>{x:,.2f}</bdi>"


def pc(x):
    return f"<bdi>{abs(x):.2f}٪</bdi>"


def signed(x, pct=False):
    """−0.44٪ in red, +0.18٪ in purple, 0.00٪ in ink. The sign is set a little heavier than the font draws it: it must survive a phone."""
    r = round(x, 2)
    cls = "up" if r > 0 else "dn" if r < 0 else "fl"
    sg = f'<b class="sg">{"+" if r > 0 else MINUS}</b>' if r else ""
    return f'<bdi class="{cls}">{sg}{abs(r):,.2f}{"٪" if pct else ""}</bdi>'


def nth(n):
    return NTH.get(n, f"الـ{n}")


def weeks(n, win):
    if n == 1:
        return "أسبوع رابح" if win else "أسبوع خاسر"
    if n == 2:
        return "أسبوعين رابحين" if win else "أسبوعين خاسرين"
    if n <= 10:
        return f"{n} أسابيع {'رابحة' if win else 'خاسرة'}"
    return f"{n} أسبوع {'رابح' if win else 'خاسر'}"


def sessions(n):
    return "جلستين" if n == 2 else f"{n} جلسات" if n <= 10 else f"{n} جلسة"


def companies(n):
    return "شركات" if 3 <= n % 100 <= 10 else "شركة"


def page(m, cfg, now, idx, br, f):
    from market_post import DAYS, MONTHS
    W = MARKET[m]
    home = idx[cfg["home"]]
    close, pct, pts = home["close"], home["change"], home["change_abs"]
    today = now.date()
    day = DAYS[today.weekday()]

    def dm(d):
        return f"{d.day} {MONTHS[d.month - 1]}"
    up, flat, total = br["up"], br["flat"], br["total"]
    dn = total - up - flat
    if min(up, flat, dn) < 0 or not total or (up == 0 and br["vol_up_pct"] > 0):
        raise ValueError(f"breadth does not add up: {br}")
    fall, week_end, wpct, wpts = pct < 0, f["week_end"], f["week_pct"], f["week_pts"]
    still, wstill, wwin = abs(pct) < 0.05, abs(wpct) < 0.05, wpts > 0
    went, gone = ("نزل", "نزول") if fall else ("طلع", "طلوع")
    best = "أقل" if fall else "أعلى"
    streak, since = f["streak"], f["since"]

    # ---- headline
    if week_end:
        kind = f"{'رابح' if wwin else 'خاسر'}"
        if wstill:
            head, hk = f"{W['noun']} {'قفلت' if W['fem'] else 'قفل'} الأسبوع {'مكانها' if W['fem'] else 'مكانه'}", "week flat"
        elif f["weeks_same"] >= 2:
            head, hk = f"{nth(f['weeks_same'] + 1)} أسبوع {kind} {W['to']}", "week streak"
        else:
            head, hk = f"أسبوع {kind} {W['to']}", "week"
    elif still:
        head, hk = f"{W['noun']} {'مكانها' if W['fem'] else 'مكانه'}", "flat"
    elif streak >= 3:
        head, hk = f"{nth(streak)} {gone} ورا بعض {W['to']}", "streak"
    elif since and since["gap"] >= 5:
        head, hk = f"{best} إغلاق من {dm(since['date'])}", "since"
    elif 2 * (up if fall else dn) > total:
        head, hk = f"المؤشر {went} وأغلب الشركات {'زادت' if fall else 'نزلت'}", "breadth"
    else:
        head, hk = f"{W['noun']} {went}{'ت' if W['fem'] else ''} {pc(pct)}", "move"

    # ---- the line under it
    tail = f"، وده {best} إغلاق من {dm(since['date'])}" if since and hk != "since" and not still else ""
    if not tail and streak >= 2 and hk != "streak" and not still:
        tail = f"، وده {nth(streak)} {gone} ورا بعض"
    moved = f"المؤشر {'مكانه تقريبًا' if still else f'{went} {pc(pct)}'} يوم {day} وقفل عند {n2(close)}"
    sub_wide = moved + tail
    if week_end:
        if wstill:
            sub_tall = f"قفل {day} عند {n2(close)}، قريب من الأسبوع اللي فات"
        else:
            run = f"، بعد {weeks(f['weeks_opp'], not wwin)}" if f["weeks_opp"] else \
                  f"، وده {nth(f['weeks_same'] + 1)} أسبوع {'رابح' if wwin else 'خاسر'} ورا بعض" if f["weeks_same"] == 1 else ""
            sub_tall = f"المؤشر {'كسب' if wwin else 'خسر'} {n2(abs(wpts))} نقطة{run}"
    elif hk == "move":
        sub_tall = f"المؤشر {'كسب' if pts > 0 else 'خسر'} {n2(abs(pts))} نقطة وقفل عند {n2(close)}"
    else:
        sub_tall = f"المؤشر {'مكانه تقريبًا' if still else f'{went} {pc(pct)}'} وقفل عند {n2(close)}"

    # ---- the two columns
    main = [[f"إغلاق {day}", n2(close)], ["تغيّر الجلسة", signed(pct, True)], ["الجلسة بالنقط", signed(pts)],
            ["تغيّر الأسبوع" if week_end else "الأسبوع لحد دلوقتي", signed(wpct, True)], ["الأسبوع بالنقط", signed(wpts)]]
    five = [[lbl, signed(idx[sym]["change"], True)] for lbl, (sym, _, _) in zip(W["labels"], cfg["indices"])]

    # ---- where the trading went (same split as the dark picture: rising against not rising)
    vd, vu = br["vol_down_pct"], br["vol_up_pct"]
    share = {"title": "التداول راح للي ما طلعش" if vd >= 55 else "التداول راح للي طلع" if vu >= 55 else "التداول اتقسم بين الاتنين",
             "down": vd, "up": vu, "down_label": "شركات نزلت أو ثابتة" if flat else "شركات نزلت", "up_label": "شركات زادت"}

    # ---- three short notes (wide page)
    base_day, pw = DAYS[f["week_base_date"].weekday()], f["prev_week_pct"]
    lw = "كسب" if wwin else "خسر"
    if week_end:
        run = f"، وده بعد {weeks(f['weeks_opp'], not wwin)}" if f["weeks_opp"] else \
              f"، وده {nth(f['weeks_same'] + 1)} أسبوع {'رابح' if wwin else 'خاسر'} ورا بعض" if f["weeks_same"] else ""
        notes = [[f"الأسبوع {lw} {n2(abs(wpts))} نقطة" if not wstill else "الأسبوع قفل مكانه تقريبًا",
                  f"قفل {base_day} اللي قبله عند {n2(f['week_base'])}{'' if wstill else run}."]]
    else:
        last = f" الأسبوع اللي فات كان {'رابح' if pw > 0 else 'خاسر'} {pc(pw)}." if pw else ""
        notes = [[f"الأسبوع {lw} {n2(abs(wpts))} نقطة لحد دلوقتي" if not wstill else "الأسبوع مكانه لحد دلوقتي",
                  f"محسوبة من إغلاق {base_day} {dm(f['week_base_date'])} عند {n2(f['week_base'])}.{last}"]]
    more = []
    if streak >= 3 and not still:
        t = f"{'خسر' if fall else 'كسب'} {n2(abs(f['streak_pts']))} نقطة في {sessions(streak)}"
        if since:
            t += f"، ولسه {'فوق' if fall else 'تحت'} إغلاق {dm(since['date'])} بـ{n2(since['diff'])} نقطة"
        more.append([f"{nth(streak)} {gone} ورا بعض", t + "."])
    elif since:
        more.append([f"{best} إغلاق من {dm(since['date'])}",
                     f"قفل {'تحت' if fall else 'فوق'} إغلاق {dm(since['level_date'])} بـ{n2(since['level_diff'])} نقطة."])
    if f.get("floor"):
        fl = f["floor"]
        more.append([f"لسه {'فوق' if fall else 'تحت'} إغلاق {dm(fl['date'])}",
                     f"كان {n2(fl['close'])}، يعني المؤشر {'أعلى' if fall else 'أقل'} منه بـ{n2(fl['diff'])} نقطة."])
    if f.get("month_base"):
        mp = close - f["month_base"]
        more.append([f"من أول {MONTHS[today.month - 1]} {signed(100 * mp / f['month_base'], True)}",
                     f"{'كسب' if mp > 0 else 'خسر'} {n2(abs(mp))} نقطة من آخر إغلاق في الشهر اللي فات، {n2(f['month_base'])}."])
    hi, lo = home.get("high"), home.get("low")
    if hi and lo and hi > lo:
        more.append(["مدى الجلسة", f"المؤشر اتحرك بين {n2(lo)} و{n2(hi)}، وقفل أعلى من أقل نقطة بـ{n2(close - lo)}."])
    notes += more[:2]

    # ---- sources
    stamp = f"{now:%H:%M} بتوقيت {cfg['city']}"
    note = "حصة التداول بعدد الأسهم لا بقيمتها"
    edu = "محتوى تعليمي وليس نصيحة استثمارية"
    return {
        "date": f"{day} {dm(today)} {today.year}", "strip": W["strip"], "head": head, "head_rule": hk, "sub_tall": sub_tall, "sub_wide": sub_wide,
        "box": {"value": signed(wpct if week_end else pct, True), "label": f"<bdi>{W['box']}</bdi> {'في أسبوع' if week_end else f'يوم {day}'}"},
        "dots": {"up": up, "flat": flat, "down": dn, "total": total, "unit": companies(total)},
        "main_title": "المؤشر الرئيسي", "main": main, "five_title": f"{day} في {len(five)} مؤشرات", "five": five, "share": share, "notes": notes,
        "foot_tall": [f"لقطة تريدنج فيو عند الإغلاق {stamp}، {dm(today)} {today.year}", f"{note} · {edu}"],
        "foot_wide": [f"لقطة تريدنج فيو عند الإغلاق {stamp} · الإغلاق السابق {n2(f['prev_close'])} يوم {DAYS[f['prev_date'].weekday()]} {dm(f['prev_date'])} · "
                      f"عدد الشركات من {total} {companies(total)}{W['in']}",
                      f"{note} · {cfg['week_note']} · {edu}"],
    }


def draw(data, wide, tall):
    """Both pictures, 5120x2880 and 2160x3840 like the dark ones. Raises if the page reports anything cut, overlapping or missing."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        for layout, path, (w, h, s) in (("wide", wide, (1920, 1080, 8 / 3)), ("tall", tall, (1080, 1920, 2))):
            pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=s)
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("requestfailed", lambda r: errs.append(f"missing file {r.url.rsplit('/', 1)[-1]}"))
            pg.add_init_script("window.POST = " + json.dumps(dict(data, layout=layout), ensure_ascii=False) + ";")
            pg.goto((HERE / "template_news.html").as_uri())
            pg.wait_for_function("window.READY !== undefined", timeout=30000)
            errs += pg.evaluate("window.READY")
            if errs:
                raise RuntimeError(f"{layout}: " + "; ".join(errs))
            pg.screenshot(path=str(path), clip={"x": 0, "y": 0, "width": w, "height": h})
            pg.close()
        b.close()


def make(m, cfg, now, idx, br, f, wide, tall):
    """True when both newspaper pictures were written; False (and a line in the log) when the dark look has to be used."""
    try:
        data = page(m, cfg, now, idx, br, f)
        draw(data, wide, tall)
        print(f"LOOK: newspaper ({data['head_rule']}: {data['head']})", flush=True)
        return True
    except Exception as e:  # noqa: BLE001 - whatever went wrong, the day still gets its picture
        print(f"::warning::LOOK: the newspaper picture failed ({e}). Making the dark look instead.", flush=True)
        return False
