# CLAUDE.md — 울릉도며느리 본점 홈페이지

이 폴더를 열면 바로 이어서 작업할 수 있도록 정리한 문서입니다.
**먼저 이 파일 → `README.md` → `images/README.md` 순서로 읽으세요.**

- 사이트 성격: 강릉 초당동 **울릉도며느리 본점**의 소개용 정적 홈페이지 (1페이지)
- 현재 상태: **v2 시안 (2026-12-07)** — 외부 배포 전, 실제 사진 3장 교체 대기
- 기술: **HTML/CSS/JS 단일 파일**, 빌드 없음, 외부 CDN·프레임워크·폰트 없음
- 작업 저장소: `chang881210-lang/chang881210-lang.github.io` 의 **`feat/ulleungdo-draft`** 브랜치, `ulleungdo/` 폴더
  (피클 GitHub 연결이 저장소 생성을 허용하지 않아, 배포 예정 저장소의 작업 브랜치를 씁니다. `main` 에는 아직 없습니다.)
- 언어: 한국어 (`lang="ko"`), 모바일 우선

---

## 0. 저장소에서 받기 (다른 PC에서 시작할 때)

```bash
# 처음 한 번
git clone -b feat/ulleungdo-draft https://github.com/chang881210-lang/chang881210-lang.github.io.git
cd chang881210-lang.github.io/ulleungdo

# 이미 블로그 저장소를 받아 둔 경우
cd chang881210-lang.github.io
git fetch origin && git checkout feat/ulleungdo-draft
```

이 폴더(`ulleungdo/`)를 Claude Code로 열면 이 문서를 먼저 읽습니다.
**`main` 브랜치에는 아직 이 사이트가 없습니다.** 작업은 `feat/ulleungdo-draft` 에서만 하고, 완성 후 대표 확인을 거쳐 `main` 에 병합합니다(병합되면 `https://chang881210-lang.github.io/ulleungdo/` 로 공개).

---

## 1. 30초 안에 미리보기

```bash
# 이 폴더에서
python -m http.server 8000
# 브라우저에서 http://localhost:8000
```

- 모바일 확인: 브라우저 개발자도구 → 기기 모드 (390 × 844 권장)
- 수정 후 검사:

```bash
python tools/check_site.py            # 태그·JSON-LD·메뉴·FAQ·사진·링크 검사
python tools/check_site.py --strict   # 배포 전 (자리 표시자 사진이면 오류)
```

`check_site.py` 는 표준 라이브러리만 쓰므로 별도 설치가 필요 없습니다.

---

## 2. 절대 규칙 (가장 중요)

1. **확인되지 않은 정보를 만들지 않는다.** 메뉴·가격·전화번호·영업시간·주차·좌석·링크·사업자 정보는 아래 표의 출처 범위 안에서만 씁니다.
2. **사진을 지어내지 않는다.** `images/photo1~3.jpg` 는 자리 표시자입니다. `images/reference/` 의 사진은 참고용이며 **페이지에 올리지 않습니다** (초상권·저작권).
3. **없는 링크를 만들지 않는다.** 인스타그램·카카오톡 채널·네이버 예약은 확인 전까지 주석(`TODO(채널)`)으로만 둡니다. 임시 주소·빈 `href="#"` 금지.
4. **한 곳을 고치면 짝을 함께 고친다.**
   - 메뉴 이름·가격: 화면 표 **그리고** JSON-LD `hasMenu` 둘 다
   - FAQ: 화면 `<details>` **그리고** JSON-LD `FAQPage` 둘 다
   - 전화번호: 모든 `tel:` 링크, 표시 텍스트, JSON-LD `telephone` 함께
   - 주소·영업시간: 화면, 푸터, JSON-LD, `og:description` 함께
5. **배포 주소를 바꾸면** `python tools/set_site_url.py <새주소>/` 로 한 번에 바꾸고 `check_site.py` 로 확인합니다. 손으로 여러 곳 고치지 않습니다.
6. **외부 의존성을 추가하지 않는다.** 폰트·아이콘·스크립트는 인라인/시스템 폰트로 유지합니다(오프라인·속도·개인정보).
7. **디자인 토큰을 지킨다.** 아래 색·간격을 새로 만들지 말고 `:root` 변수를 씁니다.

---

## 3. 매장 확정 정보 (출처: 네이버 플레이스 2096509052, 2026-12-07 조회)

| 항목 | 값 |
| --- | --- |
| 상호 | 울릉도며느리 본점 (업종: 칼국수·만두) |
| 주소 | 강원특별자치도 강릉시 초당원길 19, 이화해변아파트 상가동 1층 101호 (지번 초당동 135-17) |
| 전화 | **0507-1409-2581** (플레이스 대표번호) |
| 영업시간 | 매일 09:00–19:30, **라스트오더 19:00**, 재료 소진 시 조기 마감 |
| 휴무 | 정기 휴무 없음 |
| 좌석 | 22석, 바 테이블, 단체석 8~12명 |
| 주차 | 전용 주차장 없음, 가게 앞 골목·도로변 무료 소수 |
| 편의 | 포장, 유아 의자, 키오스크 주문, 무선 인터넷, 간편결제, 지역화폐 |
| 위치 특징 | 초당순두부마을 안쪽 골목, 9남매두부집 골목 맞은편. 기존 매장에서 도보 약 5분 확장 이전 |
| 교통 | 강릉고 정문 정류장 하차 도보. 212·230·206·207번 |
| 자가용 | 강릉역 차량 약 8분(3km). 올림픽파크 4분, 신라모노그램 2~3분, 세인트존스 3~5분, 강문해변 3~5분, 아르떼뮤지엄 5분 내외 |
| 인기 순위 | 1 따개비죽 · 2 따개비칼국수 · 3 따개비장칼국수 (플레이스 결제 데이터) |
| 네이버 플레이스 | https://map.naver.com/p/entry/place/2096509052 |

### 메뉴 12종 (플레이스 메뉴, 최근 업데이트 2026-12-04)

| 구분 | 메뉴 | 가격 |
| --- | --- | --- |
| 죽 | 따개비죽 **(인기 1)** / 따개비장죽 / 따개비장치즈죽 | 16,000 / 16,000 / 19,000 |
| 칼국수 | 따개비칼국수 **(인기 2)** / 따개비장칼국수 **(인기 3)** | 11,000 / 11,000 |
| 밥 | 멍게비빔밥 | 15,000 |
| 계절 | 해삼물회 (3~8월 한시) | 20,000 |
| 곁들임 | 참나물새우전 / 닭발 / 미니감자전 / 군만두 / 쑥갓무침 | 13,000 / 12,000 / 6,000 / 4,000 / 3,000 |

> 상시 11종 + 한시 1종 = 12종. 광고 문구로는 "전체 12종(상시 11종)"이 정확합니다.

---

## 4. 아직 확인되지 않은 것 (TODO — 지어내지 말 것)

| 항목 | 현재 처리 | 필요하면 |
| --- | --- | --- |
| 매장 사진 3장 | `photo1~3.jpg` 자리 표시자 + `data-photo-slot` | `images/README.md` 규칙대로 덮어쓰기 |
| 직통 전화 `033-651-0510` | **쓰지 않음.** 플레이스 번호 0507-1409-2581만 사용 | 대표 확인 후 전체 교체 |
| 인스타그램 / 카카오톡 채널 / 네이버 예약 | `index.html` 의 `<!-- TODO(채널) -->` 주석 자리 | 링크 받으면 버튼 추가 |
| 사업자 정보 (상호·대표자·사업자번호) | `<!-- TODO(사업자정보) -->` 주석 자리 | 대표 확인 후 푸터에 |
| 네이버·구글 검색 소유확인 | `<head>` 주석 자리 | 배포 후 발급값 입력 |
| 배포 주소 | canonical = `https://chang881210-lang.github.io/ulleungdo/` (예정) | 실제 주소로 `set_site_url.py` |

---

## 5. 파일 구조

```
index.html              전체 페이지 (CSS·JS·JSON-LD 포함, 단일 파일)
sitemap.xml             배포 주소 기준 1개 URL
robots.txt              전체 허용 + sitemap 위치
CLAUDE.md               이 문서 (작업 규칙)
README.md               사람용 안내 (미리보기·배포·현황)
images/
  photo1.jpg            슬롯 exterior — 가게 외관
  photo2.jpg            슬롯 menu — 대표 메뉴 (히어로에도 사용)
  photo3.jpg            슬롯 interior — 매장 내부
  reference/            참고용 수집 사진 (페이지에 연결하지 않음)
tools/
  check_site.py         자체 검사 (태그·JSON-LD·메뉴·FAQ·사진·링크)
  set_site_url.py       배포 주소 일괄 변경
  make_placeholders.py  자리 표시자 사진 재생성 (거의 쓸 일 없음)
```

---

## 6. 페이지 구조 (위 → 아래)

| 순서 | 섹션 | id / 선택자 | 내용 |
| --- | --- | --- | --- |
| 0 | 상단 바 | `header.topbar` | 브랜드, 데스크톱 내비(#menu #story #photos #access #faq), 전화 버튼 |
| 1 | 히어로 | `.hero` | 한 줄 소개, 실시간 영업 상태(`#open-status`), 영업시간, `[전화하기]` `[길찾기]`, 대표 사진 |
| 2 | 한눈에 | `.facts` | 영업시간·휴무·전화·주차·좌석·편의 6칸 |
| 3 | 이야기 | `#story` | 특징 3개 |
| 4 | 메뉴 | `#menu` | 인기 1~3위 카드 + 멍게비빔밥, 전체 12종 표(죽/칼국수/밥/계절/곁들임), 가격 안내 |
| 5 | 사진 | `#photos` | 슬롯 3개 (모바일 세로, 데스크톱 1+2) |
| 6 | 예약 안내 | `.reserve` | 전화 예약·단체·포장·라스트오더 |
| 7 | 오시는 길 | `#access` | 주소(+복사 버튼), 찾아오는 길, 대중교통, 자가용, 주차, 지도 3종 |
| 8 | FAQ | `#faq` | 7문항 (`<details>`) |
| 9 | 마지막 CTA | `.final` | 전화 유도 |
| 10 | 푸터 | `footer` | NAP, 플레이스 링크, 저작권 |
| 11 | 모바일 하단 바 | `.bottombar` | 전화·길찾기 고정 (820px 미만) |

---

## 7. 디자인 시스템

```css
--ink:#1c2321        /* 본문 */
--ink-soft:#3d4844   /* 보조 본문 */
--muted:#6a756f      /* 설명·캡션 */
--line:#e4ddd1       /* 테두리 */
--paper:#fbf8f2      /* 배경(아이보리) */
--card:#ffffff
--sea:#0f4f49        /* 메인(짙은 청록) */
--sea-deep:#0a3a35
--sea-tint:#e7f0ed
--accent:#c04720     /* 강조(주황) — 인기 배지·포인트 */
--accent-tint:#fdf0ea
--radius-lg:22px / --radius:16px / --radius-sm:12px
--shadow-sm / --shadow
--wrap:840px
```

- 폰트: `Pretendard` → `Apple SD Gothic Neo` → `Malgun Gothic` → `Noto Sans KR` → 시스템. **웹폰트 로드 없음.**
- 본문 17px / line-height 1.7 / `word-break: keep-all` / `letter-spacing:-.011em`
- 큰 버튼 최소 높이 62px(모바일 하단 54px) — 손가락 터치 기준
- 색 대비: 기존 검수에서 WCAG AA 이상 확인됨. 새 색을 넣으면 대비를 다시 확인
- 반응형 기준: `560px`(2단), `820px`(데스크톱 내비·히어로 2단·메뉴 2단)
- `prefers-reduced-motion` 존중, 인쇄용 CSS 포함

---

## 8. 사진 교체 절차

1. `images/README.md` 규칙 확인 (1400×1050, 4:3, JPG)
2. `photo1.jpg`(외관) / `photo2.jpg`(대표 메뉴) / `photo3.jpg`(내부) 덮어쓰기
3. `index.html` 에서 `data-photo-slot` 은 그대로 두고 `alt`·`figcaption` 문구만 실제 사진에 맞게 수정
4. `python tools/check_site.py --strict` → 사진 관련 오류 0 확인
5. OG 이미지(`og:image`, `twitter:image`)가 `photo2.jpg` 인지 확인

히어로와 사진 섹션이 `photo2.jpg` 를 함께 씁니다. 다른 사진을 쓰고 싶으면 히어로 `<figure class="hero-photo" data-photo-slot="menu">` 의 `src` 만 바꾸고, 슬롯 의미는 유지하세요.

---

## 9. 배포 체크리스트 (대표 확인 후)

1. 작업 브랜치 `feat/ulleungdo-draft` → `main` 으로 병합하면 GitHub Pages가 `https://chang881210-lang.github.io/ulleungdo/` 로 서비스 (저장소 Settings → Pages 가 `main` 기준인지 확인)
2. 주소를 바꿀 경우에만 `python tools/set_site_url.py https://<주소>/`
3. `python tools/check_site.py --strict` 통과 (사진 교체 완료 상태)
4. 병합 전 `main` 에 다른 블로그 변경이 없는지 `git fetch && git diff main..feat/ulleungdo-draft --stat` 로 확인, 루트 `sitemap.xml` 에 `https://chang881210-lang.github.io/ulleungdo/` 한 줄 추가
5. 네이버 서치어드바이저: 소유확인 메타 입력 → `sitemap.xml` 제출 → 수집 요청
6. 구글 서치 콘솔: 소유확인 → sitemap 제출 → URL 검사
7. 네이버 스마트플레이스 '홈페이지' 칸, 인스타·카카오 채널에 같은 주소 등록 (**NAP 일치**: 상호·주소·전화)
8. 모바일 실기기에서 전화·길찾기 버튼, 지도 링크 3종 동작 확인

---

## 10. 작업 규칙

- 브랜치: `feat/<내용>` (예: `feat/photo-swap`), `main` 은 배포 가능 상태로 유지
- 커밋 메시지: `feat: 사진 교체`, `fix: 모바일 하단바 겹침` 처럼 한 줄로
- 커밋 전: `python tools/check_site.py`
- 한 번에 한 가지(사진 / 문구 / 배포설정)만 바꾸고 스크린샷으로 확인
- 가격·영업시간 변경은 **대표 확인 후**. 추측으로 고치지 않음

---

## 11. 변경 이력

- **v2 (2026-12-07)** — 보완: 인기 1~3위 배지, 전체 12종 메뉴를 종류별로 정렬, 실시간 영업 상태, 예약 안내 블록, 주소 복사, 카카오맵 추가, FAQ 7문항, 사진 슬롯 `data-photo-slot`·`images/README.md`, OG 이미지 정보 보강, `tools/check_site.py`·`set_site_url.py`, CLAUDE.md 신설
- **v1 (2026-12-07)** — 최초 시안: 모바일 우선 1페이지, Restaurant·FAQPage 구조화 데이터, sitemap·robots
