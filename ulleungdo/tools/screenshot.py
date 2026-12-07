#!/usr/bin/env python3
"""로컬 미리보기 스크린샷 (Playwright 필요).

    pip install playwright && playwright install chromium
    python tools/screenshot.py

결과: downloads/ulleungdo-myeoneuri-<날짜>/v2-desktop.png, v2-mobile.png
콘솔 오류와 가로 스크롤 여부도 함께 확인합니다.
"""
import datetime
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT.parent.parent / "downloads" / f"ulleungdo-myeoneuri-{datetime.date.today().isoformat()}"
URL = (ROOT / "index.html").as_uri()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    problems = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for label, width, height, name in (
            ("데스크톱", 1440, 980, "v2-desktop.png"),
            ("모바일", 390, 844, "v2-mobile.png"),
        ):
            ctx = browser.new_context(viewport={"width": width, "height": height},
                                      device_scale_factor=1)
            page = ctx.new_page()
            errors = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(URL, wait_until="load")
            page.wait_for_timeout(400)

            metrics = page.evaluate(
                """() => ({
                    scrollWidth: document.documentElement.scrollWidth,
                    innerWidth: window.innerWidth,
                    status: (document.getElementById('open-status') || {}).textContent,
                    h1: (document.querySelector('h1') || {}).textContent,
                })"""
            )
            shot = OUT / name
            page.screenshot(path=str(shot), full_page=True)

            small = page.evaluate(
                """() => Array.from(document.querySelectorAll('a, button'))
                    .filter(el => {
                        const r = el.getBoundingClientRect();
                        return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 24);
                    })
                    .map(el => (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30))
                    .slice(0, 10)"""
            )
            print(f"[{label}] {shot}")
            print(f"  가로 스크롤: {'있음' if metrics['scrollWidth'] > metrics['innerWidth'] else '없음'}"
                  f" ({metrics['scrollWidth']} / {metrics['innerWidth']})")
            print(f"  영업 상태: {metrics['status'].strip()}")
            if metrics["scrollWidth"] > metrics["innerWidth"]:
                problems.append(f"{label}: 가로 스크롤 발생")
            if errors:
                problems.append(f"{label}: 콘솔 오류 {errors}")
                print("  콘솔 오류:", errors)
            if small:
                print("  작은 터치 요소(참고):", small)
            ctx.close()
        browser.close()

    print()
    if problems:
        for p in problems:
            print("[문제]", p)
        return 1
    print("가로 스크롤·콘솔 오류 없음.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
