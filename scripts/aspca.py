# ASPCA의 고양이, 개 식물 목록 두 쪽을 읽어 data/aspca.json으로 만든다. make-plants.py가 이 파일과 식물 표를 맞춘다.
import html, json, os, re, urllib.request

def load(kind):
    url = f"https://www.aspca.org/pet-care/animal-poison-control/{kind}-plant-list"
    t = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=40).read().decode("utf-8", "ignore")
    clean = lambda s: html.unescape(re.sub(r"<[^>]+>|\s+", " ", s)).strip()
    heads = [(m.start(), "N" if "Non-Toxic" in m[0] else "T") for m in re.finditer(r"<h\d[^>]*>[^<]*(Non-Toxic|Toxic) to[^<]*", t)]
    out = {}
    for m in re.finditer(r'<a href="/pet-care/[^"]*toxic-and-non-toxic-plants/([^"]+)"[^>]*>(.*?)</a>(.*?)(?=<a href|</div>)', t, re.S):
        sci = re.search(r"Scientific Names?:\s*(.*?)\s*\|", clean(m[3]))
        out[m[1]] = [clean(m[2]), sci[1].strip() if sci else "", [k for p, k in heads if p < m.start()][-1]]
    return out

got = {k: load(k) for k in ("cats", "dogs")}
for k, v in got.items():
    t = sum(x[2] == "T" for x in v.values())
    if len(v) < 800 or not 300 < t < len(v) - 300: raise SystemExit(f"{k} 목록을 제대로 읽지 못했습니다: {len(v)}종, 독성 {t}종")
    print(k, len(v), "종, 독성", t)
os.makedirs("data", exist_ok=True)
json.dump(got, open("data/aspca.json", "w", encoding="utf-8"), ensure_ascii=False)
