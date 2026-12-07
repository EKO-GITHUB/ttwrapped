"""
Cuts Noto Sans SC, TC, JP and KR down to the letters of the Chinese, Japanese and Korean messages, because the whole fonts
have 9 to 17 MB.
Run it in the project's folder when those messages changed. Until then, new letters are shown in a font of the system.

    pip install fonttools brotli
    python scripts/subset_fonts.py <folder with NotoSansSC.ttf, NotoSansTC.ttf and so on, the variable fonts from Google Fonts>
"""

import json
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

FONTS = {"zh": "NotoSansSC", "zh-hant": "NotoSansTC", "ja": "NotoSansJP", "ko": "NotoSansKR"}
# Dates, times, lists and quotes that the browser or the code adds.
EXTRA = "年月日时時分秒点午前後上下中夜朝晚晨凌星期周週一二三四五六七八九十火水木金土曜万億亿約约、。，！？：；（）「」『』“”‘’…·・％〜～—"
MORE = {"ko": "년월일오전후시분초화수목금토요", "zh-hant": "點號清早"}

for language, name in FONTS.items():
    letters = set(EXTRA + MORE.get(language, ""))
    for path in Path("src/messages", language).glob("*.json"):
        for message in json.loads(path.read_text(encoding="utf-8")).values():
            letters |= set(message)
    # TikTok Sans has the Latin letters and digits.
    codes = [ord(letter) for letter in letters if ord(letter) >= 0x2000 or letter == "·"]

    font = TTFont(Path(sys.argv[1], f"{name}.ttf"))
    options = subset.Options()
    options.layout_features = ["kern", "palt", "locl", "ccmp", "mark", "mkmk"]
    options.name_IDs = [0, 1, 2, 13, 14]
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=codes)
    subsetter.subset(font)
    font.flavor = "woff2"
    target = Path("src/fonts", f"{name}.woff2")
    font.save(target)
    print(f"{target}: {len(codes)} letters, {target.stat().st_size // 1024} KB")
