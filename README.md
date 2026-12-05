# 머니등대 (Money Lighthouse)

경제·세금·부동산·생활금융 정보를 정리하는 정적 블로그입니다.
GitHub Pages(`main` 브랜치 루트)에서 그대로 서빙되며, 서버·빌드 비용이 들지 않습니다.

- 주소: https://chang881210-lang.github.io/
- 문의: chang881210@gmail.com

## 구조

```
index.html            홈 (최신 글, 카테고리 필터)
about.html            블로그 소개
contact.html          문의
privacy.html          개인정보처리방침 (AdSense·쿠키 안내)
404.html              없는 페이지 안내
posts/*.md            글 원고 (여기만 고치면 됨)
posts/<slug>.html     빌드 결과 (직접 수정하지 않음)
pages/*.md            고정 페이지 원고
assets/style.css      디자인
assets/main.js        메뉴·필터·읽기 진행 표시
assets/og-image.png   SNS 미리보기 이미지 (1200×630)
sitemap.xml, robots.txt, feed.xml
build.py              빌드 스크립트 (표준 라이브러리만 사용)
.nojekyll             GitHub Pages의 Jekyll 처리 생략
```

## 글 추가하는 법

1. `posts/` 폴더에 `YYYY-MM-DD-슬러그.md` 파일을 만듭니다.
2. 맨 위에 머리말을 넣고 본문을 씁니다.

```
---
title: 글 제목
description: 검색 결과와 SNS에 보일 80~150자 요약
date: 2026-12-10
updated: 2026-12-10
category: 세금
slug: my-post-slug
keywords: [키워드1, 키워드2]
---

본문...
```

3. 빌드합니다.

```
python3 build.py
```

4. `index.html`, `posts/<slug>.html`, `sitemap.xml`, `feed.xml`이 갱신됩니다.
5. 커밋하고 `main`에 푸시하면 1~2분 뒤 사이트에 반영됩니다.

카테고리는 `세금`, `부동산`, `생활금융`, `경제` 네 가지이며, `build.py`의 `CATEGORIES`에서 바꿀 수 있습니다.

## 지원하는 마크다운

제목(`##`, `###`), 문단, **굵게**, `코드`, [링크](https://example.com), 목록, 번호 목록, 표, 인용(`>` — 요약 상자로 표시), 구분선(`---`), 원고 안의 HTML.

## 배포 확인

```
gh api repos/chang881210-lang/chang881210-lang.github.io/pages
```

Pages가 꺼져 있으면 `main` 브랜치 루트로 켭니다.
