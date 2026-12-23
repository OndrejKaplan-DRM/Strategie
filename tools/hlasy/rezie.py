"""Obsazení a režie. Kdo mluví (hlas z knihovny ElevenLabs) a jak má která hláška znít.

Molot mluví česky, Benthos latinsky, Pluton anglicky; poradci a tažení česky. Značky v hranatých závorkách čte model
jako pokyn herci, nahlas se nečtou. Značka platí, dokud nepřijde další, proto se píše jen při změně nálady.
Pořadí: v výběr, r rozkaz, s stavba, z zrození, o když do jednotky klikáš moc, u útok (křik až nakonec, ať nenakazí zbytek).
"""

PORADI = 'vrszou'

# role: (hlas, jméno v knihovně, {druh: pokyn}). Obsazení schválil Ondřej 23. 12. 2026 poslechem; Mater je v poradci i v příběhu tatáž.
OBSAZENI = {
    # ── Molot ──
    'kovar': ('9OYSTw2TCCg2wyE2GaOb', 'Ales', dict(v='calm, workmanlike', r='brisk', s='focused, workmanlike', z='satisfied', o='annoyed, dry', u='determined, loud')),
    'nytar': ('vJgbDlz9CHkac60MKS9e', 'Martin – Calm, Confident', dict(v='calm, alert', r='brisk', z='firm', o='tired, dry', u='shouting, aggressive')),
    'topic': ('A4QaWrc6j9wnj1l191pm', 'Jiri – Deep, Reflective and Husky', dict(v='low, menacing', r='low, determined', z='dark, pleased', o='dark, amused', u='shouting, manic')),
    'beran': ('vP4R9CqQI4q0HlVrXJWj', 'Zdeněk', dict(v='booming, confident', r='loud, determined', z='proud', o='deadpan', u='shouting, powerful')),
    'houfnice': ('74AN1miXRSagO1nasQXA', 'Romáro', dict(v='old, gruff', r='gruff, busy', z='proud, gruff', o='loud, gruff', u='shouting')),
    'magnet': ('SZXidiHhq5QYe3jRboSZ', 'Anet – Low, Soft', dict(v='cool, precise', r='brisk, precise', z='satisfied', o='dry, ironic', u='intense, loud')),
    'vzducholod': ('jkvvAerr12ZKAeEkKcVp', 'Chroust – Deep Narrator', dict(v='noble, calm', r='calm, firm', z='proud, calm', o='weary, reflective', u='commanding, loud')),
    'dural': ('wNYzYiprejHCPi4voSeA', 'Karel – Czech Broadcast Reporter', dict(v='relaxed, radio pilot', r='brisk, relaxed', z='satisfied', o='deadpan, dry', u='shouting over engines')),
    'vyhen': ('NHv5TpkohJlOhwlTCzJk', 'Pawel – Cinematic, Deep', dict(v='very deep, slow, calm', r='deep, slow', z='deep, solemn', o='deep, warning', u='powerful, slow')),
    'por_hut': ('Nr9bRiFsgPeaoVggMD2V', 'Marketa', {}),
    'berta': ('euwLQkcrNloJcqW5i9Mz', 'vlastní hlas z účtu', {}),
    'rez': ('Q16Hf1Sk644IbyStCac3', 'Nabucandesar', {}),
    'vypravec': ('4LBcBR6e10X5RU1Ehwbp', 'Alex – Deep, Resonant', {}),
    # ── Benthos ──
    'poustevnik': ('507tTFX0IPtqFzGd1CAL', 'Rusty Malone', dict(v='shy, hoarse', r='muttering', s='hushed, reverent', z='awakening, hoarse', o='offended, hoarse', u='angry, growling')),
    'hejno': ('xYWUvKNK6zWCgsdAK7Wi', 'Matthew Schmitz – Hissing', dict(v='hissing, hungry', r='hissing, fast', z='hissing, awakening', o='sinister', u='snarling, shouting')),
    'jezovka': ('RO2BvjCY3XHTRsIYByXn', 'Sable', dict(v='whispering', r='whispering, quick', z='whispering', o='whispering, cold', u='sharp, sudden')),
    'zelva': ('G0q9AYE8QsarSbMtaIEu', 'Elettra', dict(v='ancient, slow, deep', r='slow, weary', z='awakening, slow, deep', o='ancient, slow', u='growling, heavy')),
    'pistolnice': ('J098KweijcPPrlgo1irz', 'Corrado Noventa', dict(v='tense, quiet', r='quick, tense', z='powerful', o='menacing', u='shouting, explosive')),
    'sirena': ('fNmw8sukfGuvWVOp33Ge', 'Tosca', dict(v='seductive, breathy', r='soft, flowing', z='mysterious', o='seductive, amused', u='hypnotic, soft')),
    'manta': ('M5mITjm8KFJFc03w0SfY', 'Aurelio', dict(v='airy, calm', r='airy, gliding', z='airy, awed', o='dreamy', u='fierce, loud')),
    'nautilus': ('XaXO3jDm0fAd9aCZy5yN', 'Elena V. – Warm Storyteller', dict(v='warm, slow, floating', r='warm, gentle', z='awakening, warm', o='amused, warm', u='loud, urgent')),
    'leviatan': ('rgL0xVDlz05Kid06YUgx', 'Luca Brasi – Deep', dict(v='immense, very deep, slow', r='deep, slow', z='deep, solemn', o='deep, ominous', u='thunderous, slow')),
    'por_priliv': ('5X9RNTolMyrt8ydmPsWe', 'Nikol – Charismatic, Mystical', {}),
    'matka': ('5X9RNTolMyrt8ydmPsWe', 'Nikol – Charismatic, Mystical', {}),
    'hejno_cs': ('xYWUvKNK6zWCgsdAK7Wi', 'Matthew Schmitz – Hissing', {}),
    # ── Pluton ──
    'stripek': ('weA4Q36twV5kwSaTEL0Q', 'Eva – Futuristic Robot', dict(v='neutral, light', r='neutral, quick', s='focused, light', z='awakening, neutral', o='polite, cold', u='alarmed')),
    'tenor': ('V33LkP9pVLdcjeB2y5Na', 'Maverick – Commanding', dict(v='cold, precise', r='cold, brisk', z='cold', o='cold, distant', u='commanding')),
    'sopran': ('flHkNRp1BlvT73UL6gyz', 'Jessica Anne Bogart', dict(v='cold, elegant', r='calm, precise', z='pleased, cold', o='contemptuous', u='commanding, sharp')),
    'fuga': ('jAUCvi11wHjVRQNQdT4W', 'Hydranaga', dict(v='fast, sharp', r='fast', z='eager', o='disdainful', u='aggressive, fast')),
    'kanon': ('bAq8AI9QURijOtmeFFqT', 'Sigma Centauri', dict(v='monotone, deep', r='monotone', z='monotone, solemn', o='deadpan', u='powerful')),
    'flazolet': ('Qnp3tqhQHIbPOCt45v0T', 'Giles', dict(v='composed', r='composed, brisk', z='pleased', o='dry wit', u='focused, loud')),
    'tesseract': ('EaCGZNIZYoLgxVzmLOPI', 'David – Airline Captain', dict(v='calm, airline captain', r='calm, routine', z='calm, pleased', o='deadpan, polite', u='commanding, loud')),
    'kantor': ('D2jw4N9m4xePLTQ3IHjU', 'Ian – Distorted Alien', dict(v='ancient, calm, unsettling', r='calm, eerie', z='solemn', o='patient, eerie', u='commanding, dark')),
    'requiem': ('ksryVoNAGZT8GxWCTiVm', 'Elariel X', dict(v='majestic, solemn', r='majestic, soft', z='solemn', o='ominous, soft', u='powerful, final')),
    'por_chor': ('6cRTgsxIM2vjQneUzTWb', 'Jordan – Steady', {}),
    'ut': ('Fpj3lp9mRnYq6RZpHq9D', 'Erich', {}),
}

# Poradci: pořadí a nálada. Křik nakonec.
PORADCE = [
    ('start', 'calm, professional'), ('stavba', ''), ('vyzkum', ''), ('zazemi', 'businesslike'), ('malorudy', ''), ('malovody', ''), ('ztrata', 'quiet, grave, calm'), ('ztrataStavby', 'quiet, grave, calm'),
    ('svetlo', 'calm'), ('tma', ''), ('nalez', 'pleased'), ('anomalie', 'uneasy, quiet'), ('strazce', 'alarmed, quiet'), ('blizko', 'tense'),
    ('boj', 'alert'), ('porazka', 'defeated, quiet'), ('vitezstvi', 'relieved, proud'), ('zakladna', 'urgent, loud'), ('delnici', ''), ('vysadek', ''),
]

# Tažení: každá replika má svou náladu, uprostřed repliky se může změnit (text před | dostane první pokyn, za ním druhý).
TAZENI = {
    'm1a': 'tired, firm', 'm1b': 'encouraged', 'm1c': 'firm', 'm1d': 'tense, quiet|urgent, loud', 'm1e': 'worried, low', 'm1f': 'practical, dry',
    'm1g': 'firm', 'm1h': 'hopeful, urgent', 'm1i': 'relieved|uneasy',
    'm2a': 'deep, pained', 'm2b': 'mysterious, calm', 'm2c': 'hissing, eager', 'm2d': 'quiet, mysterious', 'm2e': 'calm, pleading', 'm2f': 'bitter',
    'm2g': 'calm, serious', 'm2h': 'suspicious', 'm2i': 'quiet, grave', 'm2j': 'satisfied, deep',
    'm3a': 'calm, thoughtful', 'm3b': 'calm, firm', 'm3c': 'focused', 'm3d': 'quiet, awed', 'm3e': 'cold, arrogant', 'm3f': 'calm, sad', 'm3g': 'focused',
    'm3h': 'angry, commanding', 'm3i': 'grave',
    'm4a': 'bitter, tired', 'm4b': 'solemn', 'm4c': 'nostalgic, quiet', 'm4d': 'arrogant, wounded', 'm4e': 'cold, firm', 'm4f': 'shouting', 'm4g': 'urgent, calm',
    'm1z0': 'deep, calm, ominous', 'm1z1': 'deep, calm', 'm2z0': 'deep, ominous', 'm2z1': 'deep, urgent', 'm3z0': 'deep, mysterious', 'm3z1': 'deep, grave',
    'm4z0': 'deep, ominous', 'm4z1': 'deep, solemn, determined',
    'm4h': 'shouting, furious', 'm4i': 'awed, quiet', 'm4j': 'relieved, firm', 'm4k': 'shouting, urgent',
}
ZLOM = {'m1d': 'Všichni zpátky', 'm1i': 'Ale to světlo'}  # kde se nálada mění

# Mluvené znění, když se liší od titulku (jen pro namlouvání).
VYSLOVNOST_CS = [('Thermit', 'Termit'), ('Daystar', 'Dejstár'), ('Benthos', 'Bentos'), ('Seven,', 'Sevn,')]
VYSLOVNOST_LA = [('Tenebrae', 'Tenebre'), ('Caelum', 'Celum'), ('caelum', 'celum'), ('Spinae', 'Spine')]
