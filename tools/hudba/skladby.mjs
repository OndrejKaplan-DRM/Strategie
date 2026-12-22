// Zadání skladeb pro Suno. Jediný zdroj: stránka i docs/HUDBA_SUNO.md se vyrábějí odtud.
export const SPOLECNE = [
  ['Model', 'v6 (nebo novější v6.x), ne v6-wild'],
  ['Režim', 'Advanced, přepínač Instrumental zapnutý'],
  ['Variety', '0'],
  ['Style Influence', '85 %'],
  ['Weirdness', '35 % (Anomálie 60 %)'],
  ['Personalize', 'vypnout'],
  ['Max Mode', 'vypnuto; zapni jen na poslední verzi, která už sedí'],
];
const V = 'vocals, singing, choir, humming, spoken word, lyrics';
export const ODDILY = [
  {
    id: 'menu',
    name: 'Nabídka a klid',
    text: 'Slyší je nejdéle ze všech, proto žádné náhlé rány a nic, co by po deseti minutách otravovalo.',
    s: [
      {
        slot: 'menu', cz: 'Inferno d', en: 'Inferno d', kdy: 'Hlavní nabídka a úvod misí. Hlavní motiv celé hry.', t: '3:20',
        style: 'Cinematic dark sci-fi score, 72 BPM, D minor, slow and monumental. A low bowed double-bass drone and a distant foundry pulse open together. A lonely cello states a falling four-note motif (D, A, F, E), answered by glass harmonica. Halfway, low brass and a cathedral-size pipe organ lift the same motif while slow steel-anvil hits mark the beat, then everything thins back to cello, glass and wind. Vast, cold and dignified: a planet without a sun, crossed by a single band of light. Analog warmth, deep sub bass, natural hall reverb, wide film-score dynamics, patient pacing.',
        ex: V + ', drum kit, pop, EDM, trailer booms, guitar solo, cheerful',
        ly: ['Instrumental', 'Intro: bass drone and distant foundry pulse', 'Theme: solo cello motif, glass harmonica answers', 'Build: low brass and pipe organ join', 'Peak: full orchestra, slow anvil hits', 'Return: cello and glass alone', 'End'],
        ucho: 'Zapamatuješ si po jednom poslechu ten sestupný motiv? Když ne, generuj znovu; stojí na něm všechno ostatní.',
      },
      {
        slot: 'pauza', cz: 'Pohotovostní režim', en: 'Standby', kdy: 'Pauza, nastavení, načítání, uložené hry.', t: '2:30',
        style: 'Minimal dark ambient, 72 BPM felt as slow breathing, D minor. A warm analog synth pad, soft bowed vibraphone notes placed far apart, faint steam-pipe resonance and a quiet electrical hum as texture. A fragment of a falling four-note motif appears on muted felt piano and dissolves into tape haze. Constant level from start to end, very soft attack on every sound, intimate and patient, easy to leave running for ten minutes. Gentle tape saturation, short dark reverb, warm low mids.',
        ex: V + ', drums, percussion, beat, risers, loud hits, bright lead',
        ly: ['Instrumental', 'Steady ambient texture, one continuous mood', 'Middle: felt piano fragment', 'End'],
        ucho: 'Musí jít přeslechnout. Jakmile na sebe upozorní, je to špatně.',
      },
    ],
  },
  {
    id: 'molot',
    name: 'Molot, litina a velké ráže',
    text: 'Těžký průmysl, hrubá síla. Rytmus nedělají bubny, ale dílna: buchar, řetěz, ventil.',
    s: [
      {
        slot: 'molot_klid', cz: 'Noční směna', en: 'Night Shift', kdy: 'Stavba základny a těžba.', t: '3:30',
        style: 'Industrial noir score with the weight of an old Eastern Bloc steelworks, 96 BPM, D minor, heavy mid-tempo march swing. A baritone electric guitar with spring reverb plays a sparse, weary riff over distorted bass, while the rhythm section is a working foundry: steam hammer on beat one, chain rattle and ratchet as the hi-hat, valve hiss on the off-beat. Low brass swells every eight bars. Gritty, confident, tired but unbreakable: a night shift in an iron city on a dead planet. Dry close percussion made of metal, tube saturation, thick low end, steady even energy.',
        ex: V + ', guitar shredding, country, funk, EDM, bright synth lead, orchestral trailer',
        ly: ['Instrumental', 'Intro: foundry rhythm alone, two bars', 'Main groove: baritone guitar riff', 'Middle: guitar rests, hammer and bass continue', 'Main groove returns with low brass', 'End'],
        ucho: 'Kývá se ti hlava, ale nepřekřikuje to hru? Kov má znít jako stroj, ne jako bicí souprava.',
      },
      {
        slot: 'molot_boj', cz: 'Tavba', en: 'Meltdown', kdy: 'Vypukl boj, hraješ za Molot.', t: '3:00',
        style: 'Industrial metal battle score, 144 BPM, D minor, full force from the first second. Down-tuned palm-muted guitars in a tight machine-gun rhythm, distorted bass synth, pounding kick with anvil and sheet-metal snare, hydraulic press hits on the bar lines, low brass stabs shouting a falling four-note motif. One short breakdown where only bass, steam hiss and the hammer remain, then the whole engine returns harder. Relentless, disciplined, armored. Punchy modern mix, tight low end, dry and close.',
        ex: V + ', screaming, growls, guitar solo, slow intro, fade in, dubstep, EDM drop',
        ly: ['Instrumental', 'Full band from the first beat', 'Main riff', 'Breakdown: bass, steam and hammer only', 'Main riff returns harder', 'End'],
        ucho: 'Do dvou vteřin od začátku musí hrát naplno, jinak zaspí začátek bitvy.',
      },
    ],
  },
  {
    id: 'benthos',
    name: 'Benthos, živá technologie',
    text: 'Kolonie z oceánu pod ledem. Všechno zní jako pod vodou a jako živé, nic není elektronicky čisté.',
    s: [
      {
        slot: 'benthos_klid', cz: 'Pod hladinou', en: 'Below the Surface', kdy: 'Růst útesu a sběr surovin.', t: '3:30',
        style: 'Deep-sea organic ambient score, 72 BPM, D Phrygian, weightless. Very low whale-like glissando drones from bowed contrabass and fretless bass, waterphone and bowed-cymbal shimmer, bubbling granular textures, a slow muffled heartbeat drum heard as if through water. A bass clarinet breathes a falling four-note motif, echoed by a detuned kalimba. Alien, alive, beautiful and predatory: an abyss that listens. Dark wet reverb, softly filtered highs, huge sub bass, slowly evolving layers.',
        ex: V + ', new age, spa, relaxing, piano ballad, bright bells, drum kit, EDM',
        ly: ['Instrumental', 'Intro: whale-like bass drones', 'Motif: bass clarinet and kalimba', 'Descent: darker, heartbeat drum closer', 'Drift: drones and waterphone', 'End'],
        ucho: 'Krásné, ale nesmí to uklidňovat jako hudba na masáž. Máš mít pocit, že se něco dívá.',
      },
      {
        slot: 'benthos_boj', cz: 'Hladový proud', en: 'Feeding Current', kdy: 'Vypukl boj, hraješ za Benthos.', t: '3:00',
        style: 'Savage organic battle score, 144 BPM with a rolling 12/8 feel, D Phrygian, full intensity from the first second. Massive low taiko and frame drums like a heartbeat gone wild, bone and shell rattles, distorted contrabass slides, snarling bass clarinet and low brass growls, bowed-metal shrieks as accents, sub-bass surges breaking like waves. A falling four-note motif in barbaric unison. One short dive where everything sounds muffled underwater, then it bursts back. Primal, fast, swarming. Dark saturated mix, huge low drums.',
        ex: V + ', chanting, tribal chant, electric guitar, EDM, synth lead, slow intro, epic trailer',
        ly: ['Instrumental', 'Full drums from the first beat', 'Main surge', 'Dive: muffled, underwater, eight bars', 'Main surge returns', 'End'],
        ucho: 'Žádný „kmenový“ pokřik. Zvířata, ne lidé.',
      },
    ],
  },
  {
    id: 'pluton',
    name: 'Pluton, mysl v krystalu',
    text: 'Vrtná posádka z pláště planety. Přesnost, tlak a chladné světlo. Sbor schválně zakazuju, zněl by jako kostel.',
    s: [
      {
        slot: 'pluton_klid', cz: 'Geometrie světla', en: 'Geometry of Light', kdy: 'Stavba základny a výzkum.', t: '3:30',
        style: 'Minimalist futuristic score, 108 BPM, D minor, precise and cold. Interlocking glass marimba and bowed vibraphone arpeggios in shifting patterns, glass harmonica pads, a clean analog sequencer pulse, slow seismic sub pulses and pipe-organ pedal notes rising from far below. A falling four-note motif hides inside the pattern and slowly comes forward. Crystalline, intelligent, calm but distant: minds of crystal grown under impossible pressure. Pristine wide stereo, long clear reverb tails, delicate transients, one gradual evolution.',
        ex: V + ', acoustic drums, guitar, jazz, lounge, trance, house beat, vocoder',
        ly: ['Instrumental', 'Pattern begins immediately', 'Second pattern interlocks', 'Motif emerges from the pattern', 'Pattern thins out', 'End'],
        ucho: 'Má to být chytré, ne roztomilé. Když ti připomene hrací skříňku, zahoď.',
      },
      {
        slot: 'pluton_boj', cz: 'Nulová odchylka', en: 'Zero Error', kdy: 'Vypukl boj, hraješ za Pluton.', t: '3:00',
        style: 'Cold futuristic battle score, 144 BPM, D minor, full intensity from the first second. Razor-sharp sequenced glass and metal arpeggios over a hard electronic drum machine with gated snares, distorted analog bass, staccato pipe-organ chords like a verdict, high tremolo strings. A falling four-note motif fires in canon between organ and glass. One brief moment where only a pure glass tone hangs in the air, then the machine resumes in perfect order. Merciless, elegant, mathematical. Crisp, tightly controlled mix with a deep clean sub.',
        ex: V + ', electric guitar, rock drums, trance supersaw, dubstep, slow intro, vocoder, happy',
        ly: ['Instrumental', 'Full machine from the first beat', 'Main sequence', 'Suspension: single glass tone, four bars', 'Main sequence returns with organ', 'End'],
        ucho: 'Chladné a neúprosné. Pozor na diskotéku: rovný taneční rytmus je chyba.',
      },
    ],
  },
  {
    id: 'krajiny',
    name: 'Krajiny',
    text: 'Hrají při průzkumu, když jsi daleko od základny a nikdo nebojuje. Jedna na mapu, všechny bez bicí soupravy.',
    s: [
      {
        slot: 'mapa_prehrada', cz: 'Suché koryto', en: 'Dry Riverbed', kdy: 'Mapa s vyschlou přehradou.', t: '3:00',
        style: 'Desolate desert ambient score, 72 BPM, D minor, spacious. Dry wind, a low breathy wooden flute, sparse resonator-guitar harmonics, a dusty frame drum barely touched, and a deep concrete-hall drone as if standing inside an empty dam. Long stretches of air with a distant metal creak. Low strings swell slowly about once a minute. Lonely, sun-scorched, abandoned engineering. Warm dusty tape tone, wide stereo, quiet even level.',
        ex: V + ', drum kit, spaghetti western, whistle, middle eastern melody, EDM, loud percussion',
        ly: ['Instrumental', 'Wind and concrete drone', 'Flute phrase, long pause', 'Low strings swell', 'Wind returns', 'End'],
        ucho: 'Prázdno a velikost. Jakmile to připomene western, generuj znovu.',
      },
      {
        slot: 'mapa_sul', cz: 'Solné zrcadlo', en: 'Salt Mirror', kdy: 'Bílá solná pláň.', t: '3:00',
        style: 'Frozen glassy ambient score, 72 BPM, D minor with open fifths, a motionless surface with something underneath. High bowed glass and sine-like tones that shimmer and beat against each other, single felt-piano notes with very long reverb, faint cracking of salt crust as texture, a slow deep drone that rises and sinks. Blinding, silent, immaculate, slightly unreal. Extremely wide and clean, sparkling highs balanced by a soft sub, tones appear and dissolve slowly.',
        ex: V + ', drums, beat, guitar, new age flute, christmas bells, warm strings',
        ly: ['Instrumental', 'Glass tones appear one by one', 'Felt piano, very sparse', 'Deep drone rises, then sinks', 'Glass alone', 'End'],
        ucho: 'Chlad na zátylku. Nesmí to znít jako Vánoce.',
      },
      {
        slot: 'mapa_ossarium', cz: 'Ossarium', en: 'Ossuary', kdy: 'Pohřebiště obrů, žebra trčící ze země.', t: '3:00',
        style: 'Dark ritual ambient score, 72 BPM, D Phrygian, solemn and ancient. Hollow bone and wood percussion in a slow irregular pattern, very low contrabass flute, bowed prepared-piano strings, stone-cave resonance, a sub drone like breath inside a ribcage. A broken falling four-note motif on a cracked low horn. Reverent and uneasy: a burial ground of giants. Dark cavernous reverb with dry close percussion against it, earthy low mids.',
        ex: V + ', throat singing, chanting, drum kit, synth lead, horror screams, jump scare',
        ly: ['Instrumental', 'Bone percussion and breath-like drone', 'Contrabass flute phrase', 'Low horn, broken motif', 'Percussion alone', 'End'],
        ucho: 'Úcta a neklid, ne laciný horor.',
      },
      {
        slot: 'mapa_kaldera', cz: 'Kaldera', en: 'Caldera', kdy: 'Sopka, láva a popel.', t: '3:00',
        style: 'Volcanic drone score, 72 BPM, D minor, immense slow pressure. Rumbling sub bass like moving magma, distorted low-brass clusters swelling and collapsing, molten feedback textures, slow deep gran cassa hits like distant eruptions, a high metallic crackle of embers, and a smouldering cello line that keeps climbing. Oppressive, hot, majestic. Saturated dark mix, heavy low end with clear space on top, continuous tension at a steady level.',
        ex: V + ', drum kit, EDM, guitar riff, heroic theme, trailer booms',
        ly: ['Instrumental', 'Magma rumble and embers', 'Low brass clusters swell', 'Cello climbs', 'Rumble returns', 'End'],
        ucho: 'Tlak v hrudníku. Sluchátka nebo pořádné repro, na notebooku basy neuslyšíš.',
      },
    ],
  },
  {
    id: 'zlom',
    name: 'Zlomové chvíle',
    text: 'Hra je spustí sama podle toho, co se děje. Začátek musí být hned, bez dlouhého náběhu.',
    s: [
      {
        slot: 'nebezpeci', cz: 'Blíží se', en: 'Approach', kdy: 'Nepřátelé míří k tobě, ale ještě se nestřílí. Odtud přechází do boje.', t: '2:30',
        style: 'Tension underscore, 144 BPM felt in half-time, D Phrygian, starts immediately. A ticking muted-string ostinato and a low synth pulse on every eighth note, a deep heartbeat drum on the half bar, slowly tightening tremolo strings, far metallic impacts like something huge walking closer, short low-brass warnings on a falling four-note motif. The pressure climbs in small steps and then holds. Focused, alert, predatory. Dry close pulse, dark background, strong low mids, even loudness suitable for looping.',
        ex: V + ', drum kit, big climax, trailer booms, EDM, guitar, heroic melody',
        ly: ['Instrumental', 'Ostinato from the first beat', 'Heartbeat drum joins', 'Low brass warnings', 'Pressure holds', 'End'],
        ucho: 'Nutí tě to podívat se na minimapu? Pak je to ono.',
      },
      {
        slot: 'anomalie', cz: 'Anomálie', en: 'Anomaly', kdy: 'Děje se něco divného: zahalená místa, vraky, probuzené věci.', t: '2:30', w: 60,
        style: 'Uncanny experimental score, free time around 72 BPM, drifting around D, starts at once. Reversed piano and reversed bells, slowly detuning glass tones, a clockwork figure that keeps skipping one note, sub-bass pulses in the wrong places, radio static that almost forms a rhythm, sudden pockets of near silence filled with low room tone. Curious, wrong, intelligent, as if the landscape had noticed you. Intimate close sounds against a very distant space, subtle tape flutter, delicate and unsettling.',
        ex: V + ', whispering, speech, jump scare, screams, drum kit, beat, heroic melody, orchestra hits',
        ly: ['Instrumental', 'Reversed piano and static', 'Clockwork figure skips a note', 'Near silence, room tone', 'Everything returns slightly detuned', 'End'],
        ucho: 'Má tě to zneklidnit, i když nevíš proč. Žádné lekačky.',
      },
      {
        slot: 'vitezstvi', cz: 'První svítání', en: 'First Dawn', kdy: 'Vyhraná bitva a závěr tažení.', t: '1:30',
        style: 'Triumphant but restrained cinematic cue, 96 BPM, starts immediately in D minor and opens into D major. Noble low brass and horns play a rising four-note motif (E, F, A, D), warm strings and pipe organ open beneath, steel anvil and timpani mark broad steps, glass harmonica catches the light on top. One single rise, one wide summit, then a calm golden afterglow. Earned and dignified: sunrise over iron and ice. Rich orchestral room, natural dynamics, clean final chord.',
        ex: V + ', pop drums, EDM, cheerful, comedic, fade out, marching band',
        ly: ['Instrumental', 'Brass motif at once', 'Rise: strings and organ', 'Summit', 'Afterglow, final chord', 'End'],
        ucho: 'Úleva po dřině, ne fanfára z cirkusu.',
      },
      {
        slot: 'porazka', cz: 'Zhasnutí', en: 'Lights Out', kdy: 'Prohraná bitva.', t: '1:30',
        style: 'Elegiac cinematic cue, 72 BPM, D minor, starts immediately. A solo cello plays a falling four-note motif (D, A, F, E) over a slowly failing machine rhythm that loses one beat after another. Low strings and organ sustain, a single distant anvil hit sounds like a closing gate, and wind takes over the room. Grave, honorable, quiet strength after loss. Intimate cello up close, huge dark space behind, gentle tape warmth, the final note decays naturally.',
        ex: V + ', drum kit, piano ballad, sentimental, EDM, fade out',
        ly: ['Instrumental', 'Cello motif over failing machine', 'Machine stops', 'Low strings and organ', 'Wind, final cello note', 'End'],
        ucho: 'Důstojné. Chceš si dát odvetu, ne brečet.',
      },
    ],
  },
];
