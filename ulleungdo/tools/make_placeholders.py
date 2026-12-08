#!/usr/bin/env python3
"""임시 사진 자리 표시자 생성 (실제 매장 사진으로 교체 전까지 사용)."""
from PIL import Image, ImageDraw, ImageFont

FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
OUT = "/workspace/sites/ulleungdo-myeoneuri/images"

SLOTS = [
    ("photo1.jpg", "매장 외관", "초당원길 19 · 이화해변아파트 상가동 1층"),
    ("photo2.jpg", "대표 메뉴", "따개비죽 · 멍게비빔밥 · 참나물새우전"),
    ("photo3.jpg", "매장 내부", "22석 · 바 테이블 · 유아 의자"),
]

W, H = 1400, 1050
TOP = (238, 229, 214)
BOTTOM = (223, 208, 187)


def gradient(w, h):
    img = Image.new("RGB", (1, h))
    px = img.load()
    for y in range(h):
        t = y / (h - 1)
        px[0, y] = tuple(int(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3))
    return img.resize((w, h))


def main():
    title_font = ImageFont.truetype(FONT, 62)
    sub_font = ImageFont.truetype(FONT, 28)
    tag_font = ImageFont.truetype(FONT, 24)

    for name, title, sub in SLOTS:
        img = gradient(W, H)
        d = ImageDraw.Draw(img)

        # 안쪽 얇은 테두리
        d.rounded_rectangle([46, 46, W - 46, H - 46], radius=10, outline=(190, 173, 148), width=2)

        # 작은 원형 아이콘 (그릇 모양)
        cx, cy, r = W // 2, H // 2 - 120, 46
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(150, 126, 96), width=3)
        d.arc([cx - 30, cy - 8, cx + 30, cy + 38], start=0, end=180, fill=(150, 126, 96), width=3)
        d.line([cx - 34, cy - 10, cx + 34, cy - 10], fill=(150, 126, 96), width=3)

        def center(text, font, y, fill):
            tw = d.textlength(text, font=font)
            d.text(((W - tw) / 2, y), text, font=font, fill=fill)

        center(title, title_font, H // 2 - 20, (92, 74, 55))
        center(sub, sub_font, H // 2 + 70, (128, 108, 85))
        center("사진 준비 중 · 실제 매장 사진으로 교체됩니다", tag_font, H - 130, (156, 136, 112))

        img.save(f"{OUT}/{name}", quality=88, optimize=True)
        print("saved", name)


if __name__ == "__main__":
    main()
