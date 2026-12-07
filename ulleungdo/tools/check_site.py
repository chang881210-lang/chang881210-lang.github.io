#!/usr/bin/env python3
"""울릉도며느리 본점 홈페이지 자체 검사 스크립트 (표준 라이브러리만 사용).

사용법:
    python tools/check_site.py            # 검사만
    python tools/check_site.py --strict   # 자리 표시자 사진도 오류로 처리(배포 전)

검사 항목
  1. index.html 태그 짝이 맞는지
  2. JSON-LD 2개가 JSON으로 파싱되고 필수 필드가 있는지
  3. 메뉴: 화면 표 12개와 구조화 데이터 MenuItem 12개의 이름이 같은지
  4. FAQ: 화면 <details> 개수와 FAQPage 문항 수가 같은지
  5. 사진 슬롯 data-photo-slot 3개(exterior/menu/interior)와 파일 존재
  6. 전화 링크(tel:)가 한 번호로 통일됐는지
  7. 내부 앵커(#id) 대상이 실제로 있는지
  8. title/description/OG/canonical/sitemap/robots 기본값
"""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HTML = ROOT / "index.html"
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input",
        "link", "meta", "param", "source", "track", "wbr"}

errors, warnings, oks = [], [], []


def err(msg):
    errors.append(msg)


def warn(msg):
    warnings.append(msg)


def ok(msg):
    oks.append(msg)


class Checker(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.tag_errors = []
        self.ids = set()
        self.anchor_hrefs = []
        self.tel_hrefs = []
        self.photo_slots = []
        self.imgs = []
        self.details = 0
        self.jsonld = []
        self._in_jsonld = False
        self._jsonld_buf = []
        self.metas = {}
        self.title = ""
        self._in_title = False
        self.canonical = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "a" and a.get("href", "").startswith("#"):
            self.anchor_hrefs.append(a["href"][1:])
        if tag == "a" and a.get("href", "").startswith("tel:"):
            self.tel_hrefs.append(a["href"])
        if tag == "img":
            self.imgs.append(a.get("src", ""))
        if "data-photo-slot" in a:
            self.photo_slots.append((a["data-photo-slot"], a.get("src", "")))
        if tag == "details":
            self.details += 1
        if tag == "meta":
            if a.get("name"):
                self.metas["name:" + a["name"]] = a.get("content", "")
            if a.get("property"):
                self.metas["property:" + a["property"]] = a.get("content", "")
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag == "title":
            self._in_title = True
        if tag == "script" and a.get("type") == "application/ld+json":
            self._in_jsonld = True
            self._jsonld_buf = []
        if tag not in VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        if tag == "script" and self._in_jsonld:
            self._in_jsonld = False
            self.jsonld.append("".join(self._jsonld_buf))
        if tag in VOID:
            return
        if not self.stack:
            self.tag_errors.append(f"</{tag}> 가 짝 없이 나옴")
            return
        if self.stack[-1] == tag:
            self.stack.pop()
        elif tag in self.stack:
            while self.stack and self.stack[-1] != tag:
                self.tag_errors.append(f"<{self.stack[-1]}> 가 닫히지 않음")
                self.stack.pop()
            if self.stack:
                self.stack.pop()
        else:
            self.tag_errors.append(f"</{tag}> 가 짝 없이 나옴")

    def handle_data(self, data):
        if self._in_jsonld:
            self._jsonld_buf.append(data)
        if self._in_title:
            self.title += data


def main(strict=False):
    if not HTML.exists():
        print(f"[오류] {HTML} 가 없습니다.")
        return 1
    raw = HTML.read_text(encoding="utf-8")
    p = Checker()
    p.feed(raw)
    p.close()
    for t in p.stack:
        p.tag_errors.append(f"<{t}> 가 닫히지 않음")

    # 1. 태그
    if p.tag_errors:
        for e in p.tag_errors:
            err("HTML 태그: " + e)
    else:
        ok("HTML 태그 짝이 맞습니다.")

    # 2. JSON-LD
    data = []
    for i, block in enumerate(p.jsonld, 1):
        try:
            data.append(json.loads(block))
        except json.JSONDecodeError as e:
            err(f"JSON-LD {i}번째 블록 파싱 실패: {e}")
    if len(p.jsonld) == 2 and len(data) == 2:
        ok("JSON-LD 2개 블록이 모두 정상 JSON입니다.")
    elif data:
        warn(f"JSON-LD 블록이 {len(p.jsonld)}개입니다(예상 2개).")

    restaurant = next((d for d in data if d.get("@type") == "Restaurant"), None)
    faq = next((d for d in data if d.get("@type") == "FAQPage"), None)

    if not restaurant:
        err("Restaurant 구조화 데이터가 없습니다.")
    else:
        for field in ("name", "telephone", "address", "openingHoursSpecification", "hasMenu"):
            if not restaurant.get(field):
                err(f"Restaurant 에 {field} 값이 없습니다.")
        oh = (restaurant.get("openingHoursSpecification") or [{}])[0]
        if oh.get("opens") != "09:00" or oh.get("closes") != "19:30":
            err("영업시간 구조화 데이터가 09:00~19:30 과 다릅니다.")
        else:
            ok("영업시간 09:00~19:30 이 구조화 데이터에 반영됐습니다.")
        tel = restaurant.get("telephone", "")
        if tel.replace("-", "").replace("+82", "0").replace(" ", "") != "050714092581":
            warn(f"구조화 데이터 전화번호 확인 필요: {tel}")

    if not faq:
        err("FAQPage 구조화 데이터가 없습니다.")
    elif faq.get("mainEntity") and len(faq["mainEntity"]) != p.details:
        err(f"FAQ 문항 수가 다릅니다: 화면 {p.details}개 / 구조화 {len(faq['mainEntity'])}개")
    else:
        ok(f"FAQ 문항 수가 화면과 구조화 데이터 모두 {p.details}개로 같습니다.")

    # 3. 메뉴 12종 비교
    rows = re.findall(
        r'<span class="name">(.*?)</span>\s*<span class="won">([\d,]+)원</span>',
        raw, re.S)
    html_items = []
    for name_html, price in rows:
        # 설명(desc)·배지 span 을 먼저 지우고 메뉴 이름만 남김
        name_only = re.sub(r'<span class="(?:desc|rank-chip|season-chip)">.*?</span>', " ", name_html, flags=re.S)
        plain = re.sub(r"<[^>]+>", " ", name_only)
        plain = " ".join(plain.split())
        html_items.append((plain, price.replace(",", "")))

    ld_items = []
    if restaurant and restaurant.get("hasMenu"):
        for sec in restaurant["hasMenu"].get("hasMenuSection", []):
            for it in sec.get("hasMenuItem", []):
                ld_items.append((it.get("name", ""), str(it.get("offers", {}).get("price", ""))))

    if len(html_items) != 12:
        err(f"화면 메뉴 항목이 {len(html_items)}개입니다(12개여야 함).")
    if len(ld_items) != len(html_items):
        err(f"메뉴 개수 불일치: 화면 {len(html_items)} / 구조화 {len(ld_items)}")
    else:
        diff = [(a, b) for a, b in zip(sorted(html_items), sorted(ld_items)) if a != b]
        if diff:
            err(f"메뉴 이름/가격 불일치: {diff}")
        else:
            ok(f"메뉴 {len(html_items)}종의 이름·가격이 화면과 구조화 데이터에서 같습니다.")

    # 4. 사진 슬롯 (data-photo-slot 은 <figure> 에 있음 → 해당 블록의 img src 를 찾음)
    slots = {name for name, _ in p.photo_slots}
    slot_errors = 0
    for need in ("exterior", "menu", "interior"):
        if need not in slots:
            err(f"사진 슬롯 data-photo-slot=\"{need}\" 가 없습니다.")
            slot_errors += 1
            continue
        m = re.search(r'data-photo-slot="' + need + r'"[\s\S]{0,600}?src="([^"]+)"', raw)
        if not m:
            err(f"사진 슬롯 {need} 안에 <img src> 가 없습니다.")
            slot_errors += 1
        elif not (ROOT / m.group(1)).exists():
            err(f"사진 슬롯 {need}: {m.group(1)} 파일이 없습니다.")
            slot_errors += 1
    if not slot_errors:
        ok("사진 슬롯 3개(exterior/menu/interior)가 파일과 함께 있습니다.")

    placeholder = []
    for i in (1, 2, 3):
        f = ROOT / "images" / f"photo{i}.jpg"
        if f.exists() and f.stat().st_size < 60_000:
            placeholder.append(f.name)
    if placeholder:
        msg = "자리 표시자로 보이는 사진: " + ", ".join(placeholder) + " (실제 매장 사진으로 교체 필요)"
        (err if strict else warn)(msg)
    else:
        ok("사진 3장이 실제 사진 크기로 채워져 있습니다.")

    # 5. 전화번호 통일
    tels = set(p.tel_hrefs)
    if len(tels) == 1:
        ok(f"전화 링크가 모두 {tels.pop()} 하나로 통일됐습니다.")
    elif tels:
        err(f"전화 링크가 여러 개입니다: {sorted(tels)}")

    # 6. 내부 앵커
    missing = sorted({a for a in p.anchor_hrefs if a and a not in p.ids})
    if missing:
        err(f"내부 앵커 대상이 없습니다: {missing}")
    else:
        ok("내부 앵커(#id) 대상이 모두 존재합니다.")

    # 7. 메타 기본값
    title = p.title.strip()
    if not (10 <= len(title) <= 70):
        warn(f"title 길이 {len(title)}자 — 검색결과에서 잘릴 수 있습니다.")
    else:
        ok(f"title {len(title)}자: {title}")
    desc = p.metas.get("name:description", "")
    if not (60 <= len(desc) <= 170):
        warn(f"description 길이 {len(desc)}자 — 80~160자를 권장합니다.")
    else:
        ok(f"description {len(desc)}자")
    if not p.canonical:
        err("canonical 이 없습니다.")
    else:
        ok(f"canonical: {p.canonical}")

    for key in ("property:og:title", "property:og:description", "property:og:image", "property:og:url"):
        if not p.metas.get(key):
            err(f"{key} 값이 없습니다.")

    # 8. 함께 있어야 하는 파일
    for f in ("sitemap.xml", "robots.txt", "images/photo1.jpg", "images/photo2.jpg", "images/photo3.jpg"):
        if not (ROOT / f).exists():
            err(f"{f} 가 없습니다.")
    if (ROOT / "sitemap.xml").exists():
        sm = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
        if p.canonical and p.canonical not in sm:
            err("sitemap.xml 의 <loc> 가 canonical 과 다릅니다. tools/set_site_url.py 로 맞추세요.")
        else:
            ok("sitemap.xml 주소가 canonical 과 같습니다.")

    for line in oks:
        print("[OK]  " + line)
    for line in warnings:
        print("[주의] " + line)
    for line in errors:
        print("[오류] " + line)
    print()
    print(f"결과: OK {len(oks)} · 주의 {len(warnings)} · 오류 {len(errors)}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(strict="--strict" in sys.argv))
