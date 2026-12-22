node tools/dev/page.mjs terrain && node tools/shot.mjs out/terrain.html out/t.png "${1}" 900 560 && python3 tools/sheet.py out/sheet.png 2 800 out/t_*.png
