"""
抓中大重訓室「目前人數」，附加到 data/YYYY-MM.csv，並重算 data/crowd.json 給網頁用。

用法：
  python collect.py          # 抓一次
  python collect.py --test   # 自我檢查，不連網

資料來源是體育室「目前人數」頁（https://pe.ncu.edu.tw/about/66.html）嵌入的 Google 試算表。
只用 Python 內建套件，不用 pip install。
"""
import csv
import json
import re
import sys
import urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path
from statistics import median, quantiles

URL = ("https://docs.google.com/spreadsheets/d/e/2PACX-1vTi7PeVb_4bE22ioWlIMlYwoaDbOQiq7fdn3VRAmS_5V60_"
       "9cmTh3P8e97jfvT5X867teqRsMoGY_Ou/pub?gid=0&single=true&output=csv")
HERE = Path(__file__).resolve().parent
DATA = HERE / "data"
SLOT = 10       # 平常曲線每 10 分鐘一格
MIN_DAYS = 2    # 同一種日子至少幾天才畫平常曲線


def parse(text):
    """試算表 CSV → (重訓室, SPA)；N/A 回傳 None"""
    out = []
    for name in ("重訓室", "SPA池"):
        m = re.search(name + r'\s*,\s*"?([^",\r\n]*)', text)
        if not m:
            raise ValueError(f"試算表裡找不到「{name}」，格式可能改了")
        v = m.group(1).strip()
        out.append(int(v) if v.isdigit() else None)
    return tuple(out)


def load_calendar(path=HERE / "calendar.csv"):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return [(date.fromisoformat(r["起"]), date.fromisoformat(r["迄"]), r["類型"]) for r in csv.DictReader(f)]


def kind(d, cal):
    """這天是哪種日子：學期／考試週／放假／寒假／暑假／閉館。同一天符合多種時取 calendar.csv 最上面那列，沒寫就是學期"""
    return next((k for a, b, k in cal if a <= d <= b), "學期")


def curve(days):
    """好幾天的人數 → 每 10 分鐘的中位數 [[分鐘, 人數], ...]"""
    slots = {}
    for samples in days:
        one = {}
        for t, n in samples:
            one.setdefault((t.hour * 60 + t.minute) // SLOT * SLOT, []).append(n)
        for m, v in one.items():
            slots.setdefault(m, []).append(sum(v) / len(v))
    return [[m, round(median(v), 1)] for m, v in sorted(slots.items()) if len(v) >= MIN_DAYS]


def build(rows, cal, now):
    """rows = [(時間, 人數或 None)] → 網頁要的 JSON：今天的紀錄、未來 7 天的平常曲線"""
    by_day = {}
    for t, n in rows:
        if n is not None:
            by_day.setdefault(t.date(), []).append((t, n))
    today = now.date()
    past = {d: s for d, s in by_day.items() if d < today and max(n for _, n in s) > 0}   # 整天 0 人 = 沒開
    days = []
    for i in range(7):
        d = today + timedelta(days=i)
        k = kind(d, cal)
        same = [] if k == "閉館" else [x for x in past if kind(x, cal) == k]
        pool = [x for x in same if x.weekday() == d.weekday()]
        if len(pool) < MIN_DAYS:                                    # 同一個星期幾不夠，改用平日／週末
            pool = [x for x in same if (x.weekday() >= 5) == (d.weekday() >= 5)]
        pool = pool if len(pool) >= MIN_DAYS else []
        days.append({"date": str(d), "type": k, "n": len(pool), "curve": curve([past[x] for x in pool])})
    busy = [n for d, s in past.items() if d >= today - timedelta(days=60) for _, n in s if n > 0]
    q = quantiles(busy, n=3) if len(past) >= 7 else None            # 人少／普通／人多的分界
    last, points = max(past, default=None), lambda s: [[t.hour * 60 + t.minute, n] for t, n in s]   # last：最近一天有開的，今天剛開始收時拿來對照
    return {"updated": now.strftime("%Y-%m-%d %H:%M"), "collected": len(past), "levels": q and [round(x) for x in q],
            "today": points(by_day.get(today, [])), "last": last and {"date": str(last), "points": points(past[last])}, "days": days}


def read_rows():
    rows = []
    for p in sorted(DATA.glob("????-??.csv")):
        with open(p, encoding="utf-8", newline="") as f:
            rows += [(datetime.strptime(r["time"], "%Y-%m-%d %H:%M"), int(r["gym"]) if r["gym"] else None) for r in csv.DictReader(f)]
    return rows


def main():
    req = urllib.request.Request(URL, headers={"User-Agent": "ncu-gym-crowd (student project)"})
    gym, spa = parse(urllib.request.urlopen(req, timeout=30).read().decode("utf-8"))
    now = datetime.now()
    DATA.mkdir(exist_ok=True)
    path = DATA / f"{now:%Y-%m}.csv"
    new = not path.exists()
    with open(path, "a", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        if new:
            w.writerow(["time", "gym", "spa"])
        w.writerow([f"{now:%Y-%m-%d %H:%M}", "" if gym is None else gym, "" if spa is None else spa])
    (DATA / "crowd.json").write_text(json.dumps(build(read_rows(), load_calendar(), now), ensure_ascii=False), encoding="utf-8")
    print(f"[{now:%m/%d %H:%M}] 重訓室 {gym} 人，SPA {spa} 人")


def self_test():
    assert parse("SPA池,N/A\r\n重訓室,49") == (49, None)
    try:
        parse("<html>")
        raise SystemExit("格式錯誤應該要報錯")
    except ValueError:
        pass
    cal = [(date(2027, 1, 1), date(2027, 1, 3), "閉館"), (date(2026, 12, 27), date(2027, 2, 14), "寒假")]
    assert [kind(date(2027, 1, 2), cal), kind(date(2027, 1, 5), cal), kind(date(2027, 3, 1), cal)] == ["閉館", "寒假", "學期"]
    # 三個星期一：18:00 分別 30、40、50 人 → 下個星期一的平常曲線 18:00 是 40
    rows = [(datetime(2027, 3, d, h, 0), n) for d, x in ((1, 30), (8, 40), (15, 50)) for h, n in ((9, 5), (18, x))]
    rows += [(datetime(2027, 3, 22, 9, 0), 7), (datetime(2027, 3, 16, 9, 0), None)]
    out = build(rows, cal, datetime(2027, 3, 22, 9, 3))
    assert out["days"][0] == {"date": "2027-03-22", "type": "學期", "n": 3, "curve": [[540, 5], [1080, 40]]}, out["days"][0]
    assert out["today"] == [[540, 7]] and out["collected"] == 3 and out["levels"] is None
    assert out["last"] == {"date": "2027-03-15", "points": [[540, 5], [1080, 50]]}, out["last"]
    assert build([], cal, datetime(2027, 1, 1, 9))["last"] is None
    assert out["days"][5]["n"] == 0 and out["days"][5]["curve"] == []        # 週六還沒資料，不亂猜
    assert build([], cal, datetime(2027, 1, 1, 9))["days"][0]["type"] == "閉館"
    real = load_calendar()      # 照 115 學年度行事曆抽查
    for day, want in {"2026-10-28": "考試週", "2026-12-23": "考試週", "2026-12-25": "閉館", "2027-01-01": "放假", "2027-01-20": "寒假", "2027-02-08": "放假",
                      "2027-02-15": "學期", "2027-04-07": "放假", "2027-04-09": "考試週", "2027-04-15": "學期", "2027-06-02": "考試週", "2027-06-09": "放假", "2027-07-01": "暑假"}.items():
        assert kind(date.fromisoformat(day), real) == want, (day, kind(date.fromisoformat(day), real))
    print("OK")


if __name__ == "__main__":
    self_test() if "--test" in sys.argv else main()
