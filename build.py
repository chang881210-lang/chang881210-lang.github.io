#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
머니등대(money lighthouse) 정적 블로그 빌드 스크립트.

- posts/*.md  : 글 원고(맨 위 --- 머리말에 title, description, date, category, slug 등)
- pages/*.md  : 소개·문의·개인정보처리방침 같은 고정 페이지
- 결과물      : index.html, posts/<slug>.html, about.html, contact.html, privacy.html,
               404.html, sitemap.xml, feed.xml

사용법:
    python3 build.py

표준 라이브러리만 사용합니다(외부 패키지 불필요).
GitHub Pages는 main 브랜치 루트(/)를 그대로 서빙하므로, 빌드 결과 HTML을 함께 커밋합니다.
"""

from __future__ import annotations

import hashlib
import html
import re
from datetime import date, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
POSTS_DIR = ROOT / "posts"
PAGES_DIR = ROOT / "pages"

def _asset_version(name: str) -> str:
    path = ROOT / "assets" / name
    try:
        return hashlib.md5(path.read_bytes()).hexdigest()[:8]
    except OSError:
        return "1"


CSS_V = _asset_version("style.css")
JS_V = _asset_version("main.js")

SITE = {
    "name": "머니등대",
    "name_en": "Money Lighthouse",
    "tagline": "경제·세금·부동산, 생활에 바로 쓰는 정보",
    "description": "세금·부동산·생활금융을 공식 자료로 확인해 단계별로 정리하는 경제 정보 블로그입니다.",
    "base": "https://chang881210-lang.github.io",
    "email": "chang881210@gmail.com",
    "author": "한창희",
    "og_image": "/assets/og-image.png",
    "since": "2026",
}

CATEGORIES = [
    ("세금", "tax"),
    ("부동산", "realestate"),
    ("생활금융", "money"),
    ("경제", "economy"),
]
CATEGORY_SLUG = {name: slug for name, slug in CATEGORIES}

NAV = [
    ("홈", "/", "home"),
    ("소개", "/about.html", "about"),
    ("문의", "/contact.html", "contact"),
    ("개인정보처리방침", "/privacy.html", "privacy"),
]


# --------------------------------------------------------------------------
# 작은 도구들
# --------------------------------------------------------------------------
def e(text: str) -> str:
    return html.escape(text, quote=True)


def korean_date(value: str) -> str:
    y, m, d = (int(x) for x in value.split("-"))
    return f"{y}년 {m}월 {d}일"


def dot_date(value: str) -> str:
    return value.replace("-", ".")


def parse_front_matter(text: str):
    meta = {}
    body = text
    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) >= 3:
            raw = parts[1]
            body = parts[2]
            for line in raw.splitlines():
                line = line.strip()
                if not line or line.startswith("#") or ":" not in line:
                    continue
                key, value = line.split(":", 1)
                key = key.strip()
                value = value.strip()
                if value.startswith("[") and value.endswith("]"):
                    value = [v.strip() for v in value[1:-1].split(",") if v.strip()]
                meta[key] = value
    return meta, body.strip()


def inline_md(text: str) -> str:
    out = e(text)
    out = re.sub(r"`([^`]+)`", r"<code>\1</code>", out)
    out = re.sub(
        r"\[([^\]]+)\]\(([^)\s]+)\)",
        r'<a href="\2">\1</a>',
        out,
    )
    out = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", out)
    out = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"<em>\1</em>", out)
    return out


def plain_len(text: str) -> int:
    """공백 제외 글자 수(대략)."""
    return len(re.sub(r"\s", "", text))


def reading_minutes(text: str) -> int:
    return max(2, round(plain_len(text) / 480))


LIST_RE = re.compile(r"^(\s*)([-*]|\d+\.)\s+(.*)$")
TABLE_SEP_RE = re.compile(r"^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$")


def md_to_html(md: str, heading_prefix: str = "sec"):
    """이 블로그 원고에 쓰는 만큼의 마크다운만 정확히 변환한다."""
    lines = md.splitlines()
    blocks: list[str] = []
    headings: list[tuple[int, str, str]] = []
    i = 0
    section = 0

    def is_block_start(s: str) -> bool:
        return bool(
            re.match(r"^#{1,4}\s", s)
            or s.startswith(">")
            or s.startswith("|")
            or s.startswith("```")
            or s.startswith("<")
            or LIST_RE.match(s)
            or s.strip() == "---"
        )

    while i < len(lines):
        line = lines[i].rstrip()
        stripped = line.strip()

        if not stripped:
            i += 1
            continue

        # 코드 블록
        if stripped.startswith("```"):
            i += 1
            buf = []
            while i < len(lines) and not lines[i].strip().startswith("```"):
                buf.append(lines[i].rstrip())
                i += 1
            i += 1
            blocks.append(
                "<pre class=\"code\"><code>"
                + e("\n".join(buf))
                + "</code></pre>"
            )
            continue

        # 제목
        m = re.match(r"^(#{2,4})\s+(.*)$", stripped)
        if m:
            level = len(m.group(1))
            text = m.group(2).strip()
            if level == 2:
                section += 1
                hid = f"{heading_prefix}-{section}"
                headings.append((level, text, hid))
            else:
                hid = ""
            blocks.append(
                f'<h{level} id="{hid}">{inline_md(text)}</h{level}>'
            )
            i += 1
            continue

        # 표 (구분선 |---| 은 있어도 없어도 첫 줄을 머리글로 본다)
        if stripped.startswith("|") and stripped.count("|") >= 2:
            raw_rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                raw_rows.append(lines[i].strip())
                i += 1
            cells = lambda row: [c.strip() for c in row.strip().strip("|").split("|")]
            header = cells(raw_rows[0])
            rows = [
                cells(row)
                for row in raw_rows[1:]
                if not TABLE_SEP_RE.match(row)
            ]
            thead = "".join(f"<th>{inline_md(c)}</th>" for c in header)
            body_rows = []
            for row in rows:
                row = row + [""] * (len(header) - len(row))
                body_rows.append(
                    "<tr>"
                    + "".join(f"<td>{inline_md(c)}</td>" for c in row[: len(header)])
                    + "</tr>"
                )
            blocks.append(
                '<div class="table-wrap"><table><thead><tr>'
                + thead
                + "</tr></thead><tbody>"
                + "".join(body_rows)
                + "</tbody></table></div>"
            )
            continue

        # 인용 / 요약 상자
        if stripped.startswith(">"):
            buf = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                buf.append(lines[i].strip()[1:].strip())
                i += 1
            paras = []
            current = []
            for item in buf:
                if not item:
                    if current:
                        paras.append(" ".join(current))
                        current = []
                else:
                    current.append(item)
            if current:
                paras.append(" ".join(current))
            inner = "".join(f"<p>{inline_md(p)}</p>" for p in paras)
            blocks.append(f'<aside class="callout">{inner}</aside>')
            continue

        # 목록
        m = LIST_RE.match(line)
        if m:
            ordered = bool(re.match(r"^\d+\.", m.group(2)))
            tag = "ol" if ordered else "ul"
            items = []
            while i < len(lines):
                mm = LIST_RE.match(lines[i])
                if not mm:
                    break
                items.append(inline_md(mm.group(3).strip()))
                i += 1
            blocks.append(
                f"<{tag}>" + "".join(f"<li>{x}</li>" for x in items) + f"</{tag}>"
            )
            continue

        if stripped == "---":
            blocks.append("<hr>")
            i += 1
            continue

        # 원고 안에서 직접 쓰는 HTML(그림 등)
        if stripped.startswith("<"):
            buf = []
            while i < len(lines) and lines[i].strip():
                buf.append(lines[i].rstrip())
                i += 1
            blocks.append("\n".join(buf))
            continue

        # 문단
        buf = [stripped]
        i += 1
        while i < len(lines):
            nxt = lines[i].strip()
            if not nxt or is_block_start(nxt):
                break
            buf.append(nxt)
            i += 1
        blocks.append(f"<p>{inline_md(' '.join(buf))}</p>")

    return "\n".join(blocks), headings


# --------------------------------------------------------------------------
# 레이아웃
# --------------------------------------------------------------------------
def head(title, description, path, extra_head="", og_type="website", og_image=None):
    url = SITE["base"] + path
    image = SITE["base"] + (og_image or SITE["og_image"])
    return f"""<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(description)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="author" content="{e(SITE['author'])}">
<meta name="theme-color" content="#0f2b46">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="{e(SITE['name'])}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(description)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(description)}">
<meta name="twitter:image" content="{image}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/og-image.png">
<link rel="alternate" type="application/rss+xml" title="{e(SITE['name'])} RSS" href="/feed.xml">
<link rel="stylesheet" href="/assets/style.css?v={CSS_V}">
{extra_head}"""


LOGO_SVG = """<svg class="logo-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <circle cx="24" cy="24" r="23" fill="#0f2b46"/>
  <path d="M24 8l4 22h-8z" fill="#f7f4ec"/>
  <rect x="20" y="9" width="8" height="3" rx="1.5" fill="#f2a33c"/>
  <path d="M12 34h24v3H12z" fill="#f2a33c"/>
  <path d="M9 20l7 4-7 4zM39 20l-7 4 7 4z" fill="#f2a33c" opacity=".85"/>
</svg>"""


def header(active=""):
    links = []
    for label, href, key in NAV:
        current = ' aria-current="page"' if key == active else ""
        links.append(f'<a href="{href}"{current}>{label}</a>')
    return f"""<a class="skip-link" href="#main">본문으로 바로가기</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="/" aria-label="{e(SITE['name'])} 홈">
      {LOGO_SVG}
      <span class="brand-text">
        <span class="brand-name">{e(SITE['name'])}</span>
        <span class="brand-sub">경제·세금·부동산 정보</span>
      </span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">
      <span class="nav-toggle-bar"></span><span class="sr-only">메뉴 열기</span>
    </button>
    <nav class="site-nav" id="site-nav" aria-label="주요 메뉴">
      {''.join(links)}
    </nav>
  </div>
</header>"""


def footer():
    cats = "".join(
        f'<li><a href="/?cat={slug}">{name}</a></li>' for name, slug in CATEGORIES
    )
    return f"""<footer class="site-footer">
  <div class="wrap footer-grid">
    <div class="footer-about">
      <p class="footer-brand">{e(SITE['name'])} <span>{e(SITE['name_en'])}</span></p>
      <p>{e(SITE['description'])}</p>
      <p class="footer-note">세금·법령은 개정될 수 있습니다. 글의 기준일을 확인하고, 중요한 결정은 전문가 또는 관할 기관에 확인하세요.</p>
    </div>
    <div>
      <p class="footer-title">카테고리</p>
      <ul class="footer-list">{cats}</ul>
    </div>
    <div>
      <p class="footer-title">블로그</p>
      <ul class="footer-list">
        <li><a href="/about.html">소개</a></li>
        <li><a href="/contact.html">문의</a></li>
        <li><a href="/privacy.html">개인정보처리방침</a></li>
        <li><a href="/feed.xml">RSS</a></li>
      </ul>
    </div>
    <div>
      <p class="footer-title">연락</p>
      <ul class="footer-list">
        <li><a href="mailto:{SITE['email']}">{SITE['email']}</a></li>
      </ul>
      <p class="footer-title" style="margin-top:18px">운영</p>
      <p class="footer-small">{e(SITE['author'])} · {e(SITE['since'])}년부터 운영</p>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <p>© {datetime.now().year} {e(SITE['name'])}. All rights reserved.</p>
    <p>이 블로그는 Google AdSense 광고를 게재할 수 있으며, 광고 수익으로 운영됩니다.</p>
  </div>
</footer>
<script src="/assets/main.js?v={JS_V}" defer></script>"""


def page(title, description, path, body, active="", extra_head="", og_type="website", body_class=""):
    return f"""<!doctype html>
<html lang="ko">
<head>
{head(title, description, path, extra_head, og_type)}
</head>
<body class="{body_class}">
{header(active)}
<main id="main">
{body}
</main>
{footer()}
</body>
</html>
"""


def jsonld_script(data) -> str:
    import json

    return (
        '<script type="application/ld+json">'
        + json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        + "</script>"
    )


# --------------------------------------------------------------------------
# 글 불러오기
# --------------------------------------------------------------------------
def load_posts():
    posts = []
    for path in sorted(POSTS_DIR.glob("*.md")):
        meta, body = parse_front_matter(path.read_text(encoding="utf-8"))
        slug = meta.get("slug") or path.stem
        content_html, headings = md_to_html(body, heading_prefix=slug[:6] or "sec")
        posts.append(
            {
                "meta": meta,
                "body": body,
                "html": content_html,
                "headings": headings,
                "slug": slug,
                "title": meta.get("title", path.stem),
                "description": meta.get("description", ""),
                "date": meta.get("date", "2026-01-01"),
                "updated": meta.get("updated", meta.get("date", "")),
                "category": meta.get("category", "경제"),
                "keywords": meta.get("keywords", []),
                "minutes": reading_minutes(body),
                "chars": plain_len(body),
                "url": f"/posts/{slug}.html",
            }
        )
    posts.sort(key=lambda p: (p["date"], p["slug"]), reverse=True)
    return posts


# --------------------------------------------------------------------------
# 카드 / 홈
# --------------------------------------------------------------------------
def post_card(post, featured=False):
    slug = CATEGORY_SLUG.get(post["category"], "economy")
    feat = " card--featured" if featured else ""
    return f"""<article class="card{feat}" data-cat="{slug}">
  <a class="card-link" href="{post['url']}">
    <div class="card-top">
      <span class="badge badge-{slug}">{e(post['category'])}</span>
      <time datetime="{post['date']}">{dot_date(post['date'])}</time>
    </div>
    <h3 class="card-title">{e(post['title'])}</h3>
    <p class="card-desc">{e(post['description'])}</p>
    <div class="card-foot">
      <span>{post['minutes']}분 읽기</span>
      <span class="card-more">읽기 <span aria-hidden="true">→</span></span>
    </div>
  </a>
</article>"""


def build_index(posts):
    chips = ['<button class="chip is-active" type="button" data-filter="all" aria-pressed="true">전체</button>']
    for name, slug in CATEGORIES:
        count = sum(1 for p in posts if CATEGORY_SLUG.get(p["category"]) == slug)
        chips.append(
            f'<button class="chip" type="button" data-filter="{slug}" aria-pressed="false">{name} <span class="chip-count">{count}</span></button>'
        )

    cards = "\n".join(post_card(p) for p in posts)
    latest = posts[0] if posts else None

    hero_cta = (
        f'<a class="btn btn-primary" href="{latest["url"]}">최신 글 읽기</a>'
        if latest
        else ""
    )

    body = f"""<section class="hero">
  <div class="wrap hero-inner">
    <div class="hero-copy">
      <p class="eyebrow">경제 · 세금 · 부동산 · 생활금융</p>
      <h1>돈이 막히는 지점에,<br>불을 켭니다</h1>
      <p class="hero-lead">세금 환급, 부동산 계약, 대출·청약처럼 생활에 바로 닿는 주제를 <strong>공식 자료로 확인해 순서대로</strong> 정리합니다. 읽고 나면 무엇을, 어디서, 어떤 서류로 해야 하는지 남습니다.</p>
      <div class="hero-actions">
        {hero_cta}
        <a class="btn btn-ghost" href="/about.html">블로그 소개</a>
      </div>
      <ul class="hero-points">
        <li>국세청·법령 원문 확인</li>
        <li>2026년 기준 절차</li>
        <li>광고·제휴는 본문에 표시</li>
      </ul>
    </div>
    <div class="hero-art" aria-hidden="true">
      <svg viewBox="0 0 360 320" role="img">
        <defs>
          <linearGradient id="beamL" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stop-color="#f2a33c" stop-opacity=".55"/>
            <stop offset="1" stop-color="#f2a33c" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="beamR" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#f2a33c" stop-opacity=".55"/>
            <stop offset="1" stop-color="#f2a33c" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#dce8f3"/>
            <stop offset="1" stop-color="#f7f8fa"/>
          </linearGradient>
        </defs>
        <rect x="0" y="250" width="360" height="70" fill="url(#sea)"/>
        <path d="M176 106 L0 66 L0 154 Z" fill="url(#beamL)"/>
        <path d="M184 106 L360 66 L360 154 Z" fill="url(#beamR)"/>
        <circle cx="180" cy="104" r="16" fill="#f2a33c" opacity=".18"/>
        <path d="M156 250 L204 250 L188 128 L172 128 Z" fill="#0f2b46"/>
        <path d="M180 128 L188 128 L204 250 L180 250 Z" fill="#1b3d5c"/>
        <rect x="166" y="116" width="28" height="10" rx="2" fill="#f2a33c"/>
        <rect x="171" y="100" width="18" height="16" rx="2" fill="#f7f4ec"/>
        <rect x="176" y="102" width="8" height="12" rx="1" fill="#f2a33c"/>
        <path d="M180 88 L167 100 L193 100 Z" fill="#0f2b46"/>
        <rect x="176" y="140" width="8" height="9" rx="1.5" fill="#f7f4ec"/>
        <rect x="176" y="164" width="8" height="9" rx="1.5" fill="#f7f4ec"/>
        <rect x="176" y="188" width="8" height="9" rx="1.5" fill="#f7f4ec"/>
        <rect x="152" y="250" width="56" height="9" rx="2" fill="#0f2b46"/>
        <rect x="140" y="259" width="80" height="6" rx="3" fill="#c9d6e2"/>
        <path d="M18 286c26-12 52 12 78 0s52 12 78 0 52 12 78 0 52 12 78 0" stroke="#b9cada" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M18 304c26-12 52 12 78 0s52 12 78 0 52 12 78 0 52 12 78 0" stroke="#cbd9e6" stroke-width="3" fill="none" stroke-linecap="round"/>
      </svg>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section-head">
      <div>
        <p class="eyebrow">최신 글</p>
        <h2 class="section-title">새로 정리한 글</h2>
      </div>
      <p class="section-note">주제를 눌러 걸러 볼 수 있습니다.</p>
    </div>
    <div class="chips" role="group" aria-label="카테고리 필터">
      {''.join(chips)}
    </div>
    <div class="cards" id="post-list">
      {cards}
    </div>
    <p class="empty-state" id="empty-state" hidden>이 카테고리의 글은 아직 준비 중입니다.</p>
    <div class="next-topics">
      <p class="next-title">다음에 정리할 주제</p>
      <ul>
        <li>2026년 귀속 연말정산 준비물 체크리스트</li>
        <li>개인사업자 부가가치세 신고 일정과 장부 정리</li>
        <li>청약 특별공급 유형별 조건 비교</li>
        <li>전월세 계약 전 확인할 등기·세금 항목</li>
      </ul>
    </div>
  </div>
</section>

<section class="section section-tint">
  <div class="wrap">
    <p class="eyebrow">이 블로그에서 다루는 것</p>
    <h2 class="section-title">생활에 바로 닿는 세 가지</h2>
    <div class="topic-grid">
      <div class="topic">
        <span class="topic-num">01</span>
        <h3>세금</h3>
        <p>연말정산, 종합소득세, 부가가치세처럼 해마다 돌아오는 절차를 기한과 서류 중심으로 정리합니다.</p>
      </div>
      <div class="topic">
        <span class="topic-num">02</span>
        <h3>부동산</h3>
        <p>청약, 전월세 계약, 대출 규제처럼 계약 전에 확인해야 할 조건과 숫자를 짚습니다.</p>
      </div>
      <div class="topic">
        <span class="topic-num">03</span>
        <h3>생활금융</h3>
        <p>예금·적금, 카드, 보험, 환급금 찾기처럼 작지만 매달 반복되는 돈의 흐름을 다룹니다.</p>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap trust">
    <div>
      <p class="eyebrow">작성 원칙</p>
      <h2 class="section-title">숫자에는 출처를, 절차에는 순서를</h2>
      <p class="trust-text">법령과 국세청·정부24·금융위원회 안내를 먼저 확인하고 씁니다. 기준일을 글마다 밝히고, 개정으로 달라진 부분은 그 사실을 함께 적습니다. 틀린 내용을 발견하면 문의로 알려 주시면 확인 후 고칩니다.</p>
      <a class="text-link" href="/about.html">작성 원칙 자세히 보기 <span aria-hidden="true">→</span></a>
    </div>
    <ul class="trust-list">
      <li><strong>공식 자료 우선</strong><span>법령 원문, 국세청, 정부24, 금융위원회 자료를 기준으로 확인</span></li>
      <li><strong>기준일 표시</strong><span>모든 글에 작성·확인 기준일을 남김</span></li>
      <li><strong>광고 고지</strong><span>제휴·광고 링크가 있으면 본문에 먼저 밝힘</span></li>
    </ul>
  </div>
</section>"""

    extra = jsonld_script(
        {
            "@context": "https://schema.org",
            "@graph": [
                {
                    "@type": "WebSite",
                    "@id": SITE["base"] + "/#website",
                    "url": SITE["base"] + "/",
                    "name": SITE["name"],
                    "description": SITE["description"],
                    "inLanguage": "ko-KR",
                    "publisher": {"@id": SITE["base"] + "/#person"},
                },
                {
                    "@type": "Person",
                    "@id": SITE["base"] + "/#person",
                    "name": SITE["author"],
                    "url": SITE["base"] + "/about.html",
                    "email": SITE["email"],
                    "jobTitle": "블로그 운영자",
                },
                {
                    "@type": "Blog",
                    "@id": SITE["base"] + "/#blog",
                    "name": SITE["name"],
                    "url": SITE["base"] + "/",
                    "inLanguage": "ko-KR",
                    "blogPost": [
                        {
                            "@type": "BlogPosting",
                            "headline": p["title"],
                            "url": SITE["base"] + p["url"],
                            "datePublished": p["date"],
                        }
                        for p in posts
                    ],
                },
            ],
        }
    )

    title = f"{SITE['name']} | 경제·세금·부동산 실용 정보 블로그"
    return page(title, SITE["description"], "/", body, active="home", extra_head=extra)


# --------------------------------------------------------------------------
# 글 페이지
# --------------------------------------------------------------------------
def build_post(post, posts):
    slug = CATEGORY_SLUG.get(post["category"], "economy")
    toc = ""
    if len(post["headings"]) >= 3:
        items = "".join(
            f'<li><a href="#{hid}">{e(text)}</a></li>'
            for level, text, hid in post["headings"]
            if level == 2
        )
        toc = f"""<nav class="toc" aria-label="목차">
  <p class="toc-title">목차</p>
  <ol>{items}</ol>
</nav>"""

    related = [p for p in posts if p["slug"] != post["slug"] and p["category"] == post["category"]][:2]
    if len(related) < 2:
        related += [p for p in posts if p["slug"] != post["slug"] and p not in related][: 2 - len(related)]
    related_html = ""
    if related:
        related_html = (
            '<section class="related"><h2 class="related-title">함께 읽으면 좋은 글</h2><div class="cards cards-2">'
            + "".join(post_card(p) for p in related)
            + "</div></section>"
        )

    updated_line = ""
    if post["updated"] and post["updated"] != post["date"]:
        updated_line = f'<span class="dot">·</span>수정 {dot_date(post["updated"])}'

    body = f"""<div class="reading-progress" id="reading-progress" aria-hidden="true"></div>
<div class="wrap article-wrap">
  <nav class="breadcrumb" aria-label="현재 위치">
    <a href="/">홈</a> <span aria-hidden="true">/</span>
    <a href="/?cat={slug}">{e(post['category'])}</a> <span aria-hidden="true">/</span>
    <span aria-current="page">본문</span>
  </nav>

  <article class="article">
    <header class="article-head">
      <span class="badge badge-{slug}">{e(post['category'])}</span>
      <h1>{e(post['title'])}</h1>
      <p class="article-desc">{e(post['description'])}</p>
      <div class="article-meta">
        <span>{e(SITE['author'])}</span>
        <span class="dot">·</span>
        <time datetime="{post['date']}">{korean_date(post['date'])}</time>
        {updated_line}
        <span class="dot">·</span>
        <span>{post['minutes']}분 읽기</span>
      </div>
    </header>

    {toc}

    <div class="article-body">
      {post['html']}
    </div>

    <div class="article-foot">
      <p class="disclaimer"><strong>안내</strong> 이 글은 일반적인 정보 제공을 목적으로 하며, 개별 상황에 대한 세무·법률 자문이 아닙니다. 제도와 기준은 개정될 수 있으니 실행 전에 관할 기관의 최신 안내를 확인하세요. 글의 기준일: {korean_date(post['updated'] or post['date'])}.</p>
    </div>
  </article>

  <aside class="author-box">
    <div class="author-avatar" aria-hidden="true">燈</div>
    <div>
      <p class="author-name">{e(SITE['author'])} <span>머니등대 운영자</span></p>
      <p class="author-bio">세금·부동산·생활금융 정보를 공식 자료로 확인해 정리합니다. 궁금한 점이나 잘못된 내용은 <a href="/contact.html">문의</a>로 알려 주세요.</p>
    </div>
  </aside>

  {related_html}
</div>"""

    extra = jsonld_script(
        {
            "@context": "https://schema.org",
            "@graph": [
                {
                    "@type": "Article",
                    "@id": SITE["base"] + post["url"] + "#article",
                    "headline": post["title"],
                    "description": post["description"],
                    "datePublished": post["date"],
                    "dateModified": post["updated"] or post["date"],
                    "inLanguage": "ko-KR",
                    "mainEntityOfPage": SITE["base"] + post["url"],
                    "image": SITE["base"] + SITE["og_image"],
                    "author": {
                        "@type": "Person",
                        "name": SITE["author"],
                        "url": SITE["base"] + "/about.html",
                    },
                    "publisher": {
                        "@type": "Organization",
                        "name": SITE["name"],
                        "logo": {
                            "@type": "ImageObject",
                            "url": SITE["base"] + SITE["og_image"],
                        },
                    },
                    "keywords": ", ".join(post["keywords"])
                    if isinstance(post["keywords"], list)
                    else post["keywords"],
                    "articleSection": post["category"],
                },
                {
                    "@type": "BreadcrumbList",
                    "itemListElement": [
                        {"@type": "ListItem", "position": 1, "name": "홈", "item": SITE["base"] + "/"},
                        {
                            "@type": "ListItem",
                            "position": 2,
                            "name": post["category"],
                            "item": SITE["base"] + "/?cat=" + slug,
                        },
                        {
                            "@type": "ListItem",
                            "position": 3,
                            "name": post["title"],
                            "item": SITE["base"] + post["url"],
                        },
                    ],
                },
            ],
        }
    )

    page_title = f"{post['title']} | {SITE['name']}"
    return page(
        page_title,
        post["description"],
        post["url"],
        body,
        active="",
        extra_head=extra,
        og_type="article",
        body_class="article-page",
    )


# --------------------------------------------------------------------------
# 고정 페이지
# --------------------------------------------------------------------------
PAGE_CONFIG = {
    "about": {
        "out": "about.html",
        "path": "/about.html",
        "active": "about",
        "title": f"블로그 소개 | {SITE['name']}",
        "description": "머니등대는 세금·부동산·생활금융을 공식 자료로 확인해 단계별로 정리하는 경제 정보 블로그입니다. 운영자와 작성 원칙을 소개합니다.",
        "label": "소개",
        "heading": "돈에 관한 판단을, 조금 더 쉽게",
        "lead": "머니등대는 경제 뉴스를 빠르게 전하는 곳이 아니라, 생활에 필요한 절차를 끝까지 확인해 두는 곳입니다.",
    },
    "contact": {
        "out": "contact.html",
        "path": "/contact.html",
        "active": "contact",
        "title": f"문의 | {SITE['name']}",
        "description": "머니등대 운영자에게 글 내용 정정, 제휴, 개인정보 관련 문의를 보내는 방법을 안내합니다.",
        "label": "문의",
        "heading": "문의와 정정 요청",
        "lead": "글에서 틀린 내용을 발견하셨거나, 다뤄 주었으면 하는 주제가 있다면 아래 이메일로 알려 주세요.",
    },
    "privacy": {
        "out": "privacy.html",
        "path": "/privacy.html",
        "active": "privacy",
        "title": f"개인정보처리방침 | {SITE['name']}",
        "description": "머니등대의 개인정보 수집·이용, 쿠키, Google AdSense와 Google Analytics 광고·분석 쿠키에 대한 안내입니다.",
        "label": "개인정보처리방침",
        "heading": "개인정보처리방침",
        "lead": "머니등대가 어떤 정보를 어떤 목적으로 다루는지 안내합니다.",
    },
}


def build_fixed_page(key, page_html):
    cfg = PAGE_CONFIG[key]
    body = f"""<div class="wrap page-wrap">
  <header class="page-head">
    <p class="eyebrow">{e(cfg['label'])}</p>
    <h1>{e(cfg['heading'])}</h1>
    <p class="page-lead">{e(cfg['lead'])}</p>
  </header>
  <div class="page-body prose">
    {page_html}
  </div>
</div>"""
    extra = jsonld_script(
        {
            "@context": "https://schema.org",
            "@type": "WebPage",
            "name": cfg["heading"],
            "url": SITE["base"] + cfg["path"],
            "description": cfg["description"],
            "inLanguage": "ko-KR",
            "isPartOf": {
                "@type": "WebSite",
                "name": SITE["name"],
                "url": SITE["base"] + "/",
            },
        }
    )
    return page(
        cfg["title"],
        cfg["description"],
        cfg["path"],
        body,
        active=cfg["active"],
        extra_head=extra,
        body_class="page",
    )


# --------------------------------------------------------------------------
# 사이트맵 / RSS / 404
# --------------------------------------------------------------------------
def build_sitemap(posts):
    today = date.today().isoformat()
    urls = []

    def add(loc, lastmod, changefreq="monthly", priority="0.5"):
        urls.append(
            f"  <url>\n    <loc>{SITE['base']}{loc}</loc>\n    <lastmod>{lastmod}</lastmod>\n"
            f"    <changefreq>{changefreq}</changefreq>\n    <priority>{priority}</priority>\n  </url>"
        )

    add("/", today, "daily", "1.0")
    for key in ("about", "contact", "privacy"):
        add(PAGE_CONFIG[key]["path"], today, "yearly", "0.3")
    for p in posts:
        add(p["url"], p["updated"] or p["date"], "monthly", "0.8")
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )


def build_feed(posts):
    items = []
    for p in posts:
        items.append(
            f"""    <item>
      <title>{e(p['title'])}</title>
      <link>{SITE['base']}{p['url']}</link>
      <guid isPermaLink="true">{SITE['base']}{p['url']}</guid>
      <pubDate>{datetime.strptime(p['date'], '%Y-%m-%d').strftime('%a, %d %b %Y 00:00:00 +0900')}</pubDate>
      <description>{e(p['description'])}</description>
    </item>"""
        )
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>{e(SITE['name'])}</title>
    <link>{SITE['base']}/</link>
    <description>{e(SITE['description'])}</description>
    <language>ko</language>
    <atom:link href="{SITE['base']}/feed.xml" rel="self" type="application/rss+xml"/>
{chr(10).join(items)}
  </channel>
</rss>
"""


def build_404():
    body = """<div class="wrap page-wrap notfound">
  <p class="eyebrow">404</p>
  <h1>길을 잃으셨네요</h1>
  <p class="page-lead">주소가 바뀌었거나 글이 삭제되었을 수 있습니다. 홈에서 다시 찾아보세요.</p>
  <p><a class="btn btn-primary" href="/">홈으로 가기</a></p>
</div>"""
    return page("페이지를 찾을 수 없습니다 | 머니등대", "요청한 페이지를 찾을 수 없습니다.", "/404.html", body)


# --------------------------------------------------------------------------
# 실행
# --------------------------------------------------------------------------
def main():
    for d in ("posts", "pages", "assets"):
        (ROOT / d).mkdir(parents=True, exist_ok=True)

    posts = load_posts()

    (ROOT / "index.html").write_text(build_index(posts), encoding="utf-8")
    for p in posts:
        out = ROOT / "posts" / f"{p['slug']}.html"
        out.write_text(build_post(p, posts), encoding="utf-8")

    for key, cfg in PAGE_CONFIG.items():
        src = PAGES_DIR / f"{key}.md"
        meta, md = parse_front_matter(src.read_text(encoding="utf-8"))
        content, _ = md_to_html(md, heading_prefix=key)
        (ROOT / cfg["out"]).write_text(build_fixed_page(key, content), encoding="utf-8")

    (ROOT / "sitemap.xml").write_text(build_sitemap(posts), encoding="utf-8")
    (ROOT / "feed.xml").write_text(build_feed(posts), encoding="utf-8")
    (ROOT / "404.html").write_text(build_404(), encoding="utf-8")
    (ROOT / "robots.txt").write_text(
        "User-agent: *\nAllow: /\n\n"
        "Sitemap: %s/sitemap.xml\n"
        "Sitemap: %s/ulleungdo/sitemap.xml\n" % (SITE["base"], SITE["base"]),
        encoding="utf-8",
    )
    (ROOT / ".nojekyll").write_text("", encoding="utf-8")

    print(f"빌드 완료: 글 {len(posts)}편")
    for p in posts:
        print(f"  - {p['date']} [{p['category']}] {p['title']} ({p['chars']}자, {p['minutes']}분)")


if __name__ == "__main__":
    main()
