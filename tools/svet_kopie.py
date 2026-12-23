# Kopie příběhu z dokumentu na claude.ai do docs/SVET.md: python3 tools/svet_kopie.py <export.md>
import datetime, pathlib, re, sys

HLAVA = '''# Svět a příběh: řetěz příčin

**Stav: návrh, do hry z něj nic nešlo.** Zadání (Ondřej, 23. 12. 2026): „Udelej to tak, aby to nejdrive bylo fyzikalne a technicky co nejvic
konszistetni a realitou a pribeh sel odvypravet jako sled fyzickalnich a socialnich fenomenu fyzikovi a sociologovi pripadne biologovi a nikdo
by na nem nic nerozporoval...“ Ztroskotání přidal on (20:05): „vysvetlit nouzove podminky ztroskotanim nekde - to vysvetli proc takto vyspele
rasy valci o uzemi a zdroje takto nablizko“. Jména, texty a hlasy ve hře se změní najednou, až příběh schválí. Připomínky píše do dokumentu
[Dinferno: příběh jako řetěz příčin](https://claude.ai/artifact/8o1ioXLmFxKrdNJY1ipWiR), tady je kopie z %s.

'''
s = open(sys.argv[1]).read()
s = re.sub(r'^# .*\n+[^\n]*\n', '', s, count=1)
d = datetime.date.today()
pathlib.Path(__file__).resolve().parent.parent.joinpath('docs/SVET.md').write_text(HLAVA % f'{d.day}. {d.month}. {d.year}' + s.strip() + '\n')
