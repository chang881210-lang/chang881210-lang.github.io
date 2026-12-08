#!/usr/bin/env python3
"""사이트 주소(도메인)를 한 번에 바꾸는 스크립트.

canonical / og:url / og:image / twitter:image / JSON-LD(@id·url·image·menu) /
sitemap.xml / robots.txt 의 기존 주소를 새 주소로 모두 바꿉니다.

사용법:
    python tools/set_site_url.py https://ulleungdomyeoneuri.com/
    python tools/set_site_url.py https://chang881210-lang.github.io/ulleungdo/ --dry-run

주의: 마지막에 / 를 붙인 '폴더 주소' 형태를 넣으세요. (예: https://example.com/)
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = ["index.html", "sitemap.xml", "robots.txt"]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry-run" in sys.argv
    if len(args) != 1:
        print(__doc__)
        return 2

    new = args[0].strip()
    if not re.match(r"^https?://[^/\s]+(/.*)?$", new):
        print(f"[오류] 주소 형식이 아닙니다: {new}")
        return 2
    if not new.endswith("/"):
        new += "/"

    index = ROOT / "index.html"
    html = index.read_text(encoding="utf-8")
    m = re.search(r'<link rel="canonical" href="([^"]+)"', html)
    if not m:
        print("[오류] index.html 에서 canonical 을 찾지 못했습니다.")
        return 1
    old = m.group(1)
    if old == new:
        print(f"[안내] 이미 {new} 로 설정되어 있습니다.")
        return 0

    total = 0
    for name in FILES:
        path = ROOT / name
        if not path.exists():
            print(f"[주의] {name} 파일이 없어 건너뜁니다.")
            continue
        text = path.read_text(encoding="utf-8")
        count = text.count(old)
        if count:
            text = text.replace(old, new)
            if not dry:
                path.write_text(text, encoding="utf-8")
        total += count
        print(f"{'[미리보기]' if dry else '[변경]'} {name}: {count}곳")

    print(f"\n기존 주소: {old}")
    print(f"새 주소  : {new}")
    print(f"총 {total}곳을 {'바꿀 예정입니다(미리보기).' if dry else '바꿨습니다.'}")
    print("\n다음 확인:")
    print("  1) python tools/check_site.py")
    print("  2) 배포 후 네이버 서치어드바이저·구글 서치 콘솔에 새 주소로 sitemap 제출")
    return 0


if __name__ == "__main__":
    sys.exit(main())
