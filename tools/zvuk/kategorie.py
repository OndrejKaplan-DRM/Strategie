# Rozdělení databáze zvuků. Každá řádka: kód, český název, kolik kusů, délka od–do (s), hledání v názvu a štítcích (regulární výraz),
# popis pro neuronovou síť (podle něj se kontroluje, jestli zvuk opravdu zní, jak se jmenuje), smyčka/prostředí.
N = r'voice|speech|vocal|talk|say|song|melod|music|beat|remix|drum ?loop|guitar|piano|podcast|interview|crowd|laugh|baby|toilet|fart|burp|kick drum|snare|hi-?hat|bpm|ringtone|jingle|cartoon|funny|dub|trap |techno|radio play|narrat|asmr|synth lead|chord|arp|bass ?line'
K = [
# ── zbraně ──
('zbrane/vystrel_puska', 'Výstřel z pušky a pistole', 26, .2, 3.5, r'gun ?shot|rifle|pistol|gunfire|sniper|musket|carbine|\bak-?47|revolver', ['a loud single gunshot from a rifle', 'a pistol shot'], ''),
('zbrane/kulomet', 'Kulomet, dávky', 20, .4, 6, r'machine ?gun|burst fire|automatic (gun|rifle|weapon)|minigun|gatling|\bmg42|\bmg-?\d|submachine|chaingun', ['machine gun burst fire', 'rapid automatic gunfire'], ''),
('zbrane/brokovnice', 'Brokovnice', 10, .3, 3, r'shotgun', ['a shotgun blast'], ''),
('zbrane/delo', 'Dělo, houfnice, tank', 30, .5, 8, r'cannon|howitzer|artillery|tank (fire|shot|gun|fir)|mortar|big gun|naval gun|explosive shot|heavy gun', ['a heavy artillery cannon firing', 'a tank gun shot with a deep boom'], ''),
('zbrane/raketa', 'Raketa, granátomet', 18, .4, 8, r'rocket|missile|\brpg\b|bazooka|grenade launch|launcher', ['a rocket launching with a loud whoosh', 'a missile launch'], ''),
('zbrane/plamenomet', 'Plamenomet, zážeh', 14, .3, 8, r'flame ?thrower|fire ?ball|ignit|flamethrow|fire whoosh|torch|gas burner|blow ?torch|fire burst', ['a flamethrower burst of fire', 'fire igniting with a whoosh'], ''),
('zbrane/laser', 'Laser, paprsek', 32, .1, 4, r'laser|blaster|ray ?gun|phaser|beam|sci-?fi (gun|weapon|shot)', ['a science fiction laser gun shot', 'an energy beam weapon firing'], ''),
('zbrane/plazma', 'Plazma, energetická zbraň', 26, .2, 5, r'plasma|energy (weapon|gun|shot|blast|cannon|ball)|railgun|rail gun|ion cannon|charge(d)? shot|weapon charg|disintegrat', ['a charged plasma cannon shot', 'a futuristic railgun firing'], ''),
('zbrane/vyboj', 'Elektrický výboj', 18, .2, 6, r'electric (arc|spark|shock|zap)|tesla|\bzap|spark|high voltage|electrocut|lightning bolt|arcing|taser', ['an electric arc zapping and crackling', 'a high voltage electric discharge'], ''),
('zbrane/cepel', 'Čepel, meč, švih', 26, .1, 2.5, r'sword|blade|katana|knife|slash|unsheath|swish|swoosh|sword (clash|swing)|slice', ['a sword blade slashing through the air', 'metal sword clash'], ''),
('zbrane/mechanika', 'Nabíjení, závěr, mechanika zbraně', 22, .1, 3, r'reload|gun ?cock|cocking|bolt action|magazine|gun (load|click|handl)|weapon (load|foley)|shell (drop|casing)|bullet (casing|shell)|breech', ['reloading a gun, metallic mechanical clicks', 'a gun bolt being pulled'], ''),
('zbrane/prulet', 'Průlet střely, hvizd', 14, .15, 3, r'whiz|fly ?by|ricochet|bullet (pass|by|whiz|impact)|incoming|shell whistle|bomb (fall|drop|whistle)|whistling bomb|arrow', ['a bullet ricochet', 'an incoming artillery shell whistling'], ''),
# ── výbuchy ──
('vybuchy/velky', 'Velký výbuch', 28, 1.5, 10, r'explosion|explode|detonat|\bbomb\b|blast|big boom|huge boom|tnt|dynamite', ['a huge powerful explosion with deep rumble', 'a massive bomb detonation'], ''),
('vybuchy/maly', 'Malý a střední výbuch', 26, .2, 3, r'explosion|small explosion|grenade|firecracker|blast|burst|petard|firework', ['a short sharp explosion', 'a grenade exploding'], ''),
('vybuchy/vzdaleny', 'Vzdálený výbuch, dunění', 16, 1, 12, r'distant (explosion|boom|thunder|artillery|battle|gun|cannon)|explosion far|far explosion|muffled explosion|rumble|distant war', ['a distant explosion rumbling far away', 'far artillery fire'], ''),
('vybuchy/energie', 'Energetický výbuch', 18, .4, 6, r'sci-?fi explosion|energy explosion|plasma explosion|shockwave|shock wave|implosion|emp\b|electro explosion|magic explosion|reactor', ['a science fiction energy explosion', 'an electric implosion and shockwave'], ''),
('vybuchy/zriceni', 'Zřícení stavby, sutiny', 24, .6, 10, r'collaps|debris|rubble|rock ?(slide|fall)|demolish|demolition|crumbl|avalanche|building fall|crash|falling rocks|wreck|landslide', ['a building collapsing with falling rubble', 'rocks and debris falling'], ''),
('vybuchy/sklo', 'Tříštění skla a krystalu', 26, .2, 4, r'glass (break|smash|shatter|crash|fall|crack)|shatter|broken glass|breaking glass|smash(ing)? glass|window break|crystal break|ice (break|crack|shatter)', ['glass shattering into pieces', 'a crystal breaking'], ''),
('vybuchy/ohen', 'Oheň, hoření', 14, 4, 30, r'fire (burn|crackl|loop)|burning|camp ?fire|bonfire|fireplace|crackling fire|big fire|wildfire|flames', ['a large fire burning and crackling'], 'smycka'),
# ── zásahy ──
('zasahy/kov_tezky', 'Těžký úder do kovu', 24, .2, 4, r'metal (hit|impact|bang|clang|slam|crash|door slam)|anvil|heavy metal impact|clank|iron (hit|bang)|steel (hit|impact)|container (hit|bang|slam)|dumpster', ['a heavy metal impact, large steel object struck', 'a loud metallic clang'], ''),
('zasahy/kov_lehky', 'Lehký náraz kovu', 20, .1, 2, r'metal (ping|tap|click|tick|drop|small|hit)|small metal|metallic (hit|tap)|pipe (hit|drop)|wrench|chain|bolt drop|coin', ['a small metal object hit, short metallic ping', 'a metal tool dropping'], ''),
('zasahy/kamen', 'Kámen a beton', 16, .1, 3, r'(rock|stone|brick|concrete)[ -]?(hit|impact|drop|break|smash|throw|fall|crack|crush)|boulder|gravel (impact|hit|fall)', ['a stone impact on rock', 'concrete breaking'], ''),
('zasahy/hlina', 'Hlína, písek', 14, .1, 3, r'dirt|sand (impact|hit|fall|throw|pour)|earth (impact|hit)|mud|soil|body fall|thud|ground impact', ['a dull thud on dirt', 'an impact on sand and soil'], ''),
('zasahy/maso', 'Maso, krunýř, kosti', 26, .1, 2.5, r'flesh|bone (break|crack|crunch|snap)|gore|stab|squish|splat|meat|crunch|carapace|guts|slice|blood|insect crush|celery', ['a squishy gore flesh impact', 'bones cracking and crunching'], ''),
('zasahy/drevo', 'Dřevo', 12, .1, 3, r'wood(en)? (hit|impact|break|crack|smash|snap|crash|plank)|plank|tree (fall|crack)|branch (break|snap)|timber', ['wood breaking and cracking', 'an impact on a wooden plank'], ''),
('zasahy/stit', 'Zásah štítu, energie', 18, .1, 3, r'shield|force ?field|deflect|energy (hit|impact)|barrier|electric (hit|impact)|absorb', ['an energy shield being hit, electric impact', 'a force field deflecting a shot'], ''),
('zasahy/voda', 'Voda, cákanec', 16, .2, 4, r'splash|water (hit|drop|impact|throw|plunge)|plunge|dive|plop|stone (in|into) water|bubbl', ['a big water splash', 'an object plunging into water'], ''),
# ── stroje ──
('stroje/motor', 'Motory a pásová vozidla', 26, 2, 30, r'tank (engine|drive|move|idle|track|pass)|bulldozer|excavator|diesel|truck (engine|idle)|tractor|caterpillar|engine (idle|loop|start|rev)|heavy machin|generator|locomotive', ['a heavy tank engine and tracks driving', 'a diesel engine running'], 'smycka'),
('stroje/hydraulika', 'Hydraulika, serva, písty', 28, .2, 8, r'hydraul|servo|piston|pneumatic|robot (arm|move|motion|leg|joint)|mechanical arm|actuator|mech(anical)? (move|motion|walk)|stepper|winch', ['a hydraulic piston moving', 'a robotic servo motor movement'], ''),
('stroje/para', 'Pára, ventily, tlak', 20, .3, 12, r'steam|air (release|pressure|brake|compress|leak|hiss)|valve|hiss|pressure release|compressed air|gas (leak|release)', ['a burst of steam released from a valve', 'compressed air hiss'], ''),
('stroje/dilna', 'Kovárna, vrtání, svařování', 26, .3, 12, r'blacksmith|hammer|weld|grinder|angle grind|drill|forge|saw(ing)?\b|metal ?work|jackhammer|impact wrench|ratchet|rivet|press machine|foundry|factory machine|stamping|sharpen', ['a blacksmith hammer striking an anvil', 'welding sparks', 'industrial drilling'], ''),
('stroje/huceni', 'Generátory, transformátory', 20, 3, 30, r'transformer|electric(al)? hum|generator|power (hum|station|plant)|machine (hum|room)|server room|turbine|reactor|ventilat|industrial (hum|fan)|substation|engine room|60 ?hz|50 ?hz', ['an electrical transformer humming', 'an industrial generator room hum'], 'smycka'),
('stroje/mechanismus', 'Vrata, výtahy, mechanismy', 22, .3, 10, r'(metal|garage|hangar|industrial|sci-?fi|space|airlock|vault|bunker|heavy|elevator|sliding)[ -]?(door|gate|lift)|airlock|elevator|gears?\b|cog|mechanism|lever|switch(gear)?|latch|clockwork|conveyor|crank', ['a heavy industrial metal door opening', 'a science fiction airlock door', 'mechanical gears turning'], ''),
('stroje/letadlo', 'Trysky, vrtule, lodě', 20, 1, 20, r'jet (engine|fly|pass|take)|helicopter|propell|airplane|aircraft|space ?ship|spacecraft|thruster|drone (fly|pass|motor)|fighter jet|zeppelin|airship|biplane|ufo|engine whoosh', ['a jet engine flying past', 'a spaceship engine', 'a propeller aircraft'], ''),
# ── tvorové ──
('tvorove/rev', 'Řev velkého tvora', 32, .6, 7, r'roar|dragon|dinosaur|t-?rex|beast|kaiju|giant (monster|creature)|bear|lion|monster (roar|scream|growl)|demon', ['a huge monster roaring', 'a deep terrifying creature roar'], ''),
('tvorove/vrceni', 'Vrčení, dýchání', 26, .3, 6, r'growl|snarl|creature (breath|idle|growl)|monster (breath|growl|idle|grunt)|grunt|zombie|gurgl|beast breath|alien (breath|growl|idle)', ['a creature growling quietly', 'a monster breathing'], ''),
('tvorove/skrek', 'Skřek, výkřik', 28, .2, 4, r'screech|shriek|creature (scream|attack|cry)|alien (scream|cry|attack|call|voice|creature)|monster (scream|attack|screech)|raptor|bird of prey|pterodactyl|squeal|banshee|bat\b', ['an alien creature screeching', 'a monster attack shriek'], ''),
('tvorove/hmyz', 'Hmyz, chitin, cvakání', 24, .2, 8, r'insect|chitin|cockroach|beetle|spider|scorpion|centipede|crab|bug (crawl|walk|move)|skitter|scuttl|cricket|cicada|swarm|mandible|clicking (creature|monster|alien)|wasp|bee\b|locust', ['an insect clicking and chittering', 'a large spider skittering'], ''),
('tvorove/sliz', 'Sliz, líhnutí, růst', 26, .2, 6, r'slime|slim(e|y)|goo\b|squelch|ooz|hatch|egg (crack|break|hatch)|tentacle|wet (creature|sound|squish)|slurp|mucus|organic|gloop', ['slimy squelching organic movement', 'an alien egg hatching'], ''),
('tvorove/hlubina', 'Velryby, podmořské hlasy', 20, .8, 20, r'whale|dolphin|orca|seal\b|walrus|sea (lion|creature|monster)|under ?water (creature|call|monster|ambien)|hydrophone|sonar|sea elephant|humpback', ['a whale song underwater', 'a strange deep sea creature call'], ''),
('tvorove/smrt', 'Umírání tvora', 18, .4, 5, r'(monster|creature|alien|beast|zombie|animal|demon|dragon)[ -]?(death|die|dying|dead|hurt|pain)|death (scream|cry|growl)|dying', ['a monster dying with a painful cry', 'a creature death scream'], ''),
('tvorove/pohyb', 'Křídla, plazení', 14, .2, 6, r'wing|flap|crawl|slither|creature (move|walk|step)|monster (step|walk|foot)|gallop|burrow|dig(ging)?\b', ['large wings flapping', 'a creature crawling and slithering'], ''),
# ── energie a neznámo ──
('energie/stit', 'Štít, nabíjení, vypnutí', 24, .3, 6, r'power ?(up|down|on|off)|charg(e|ing) up|energy (charge|up|field|shield)|shield (up|on|activ|charge)|force ?field|recharge|activate|boot ?up|shut ?down', ['a science fiction power up charging sound', 'an energy shield activating', 'a machine powering down'], ''),
('energie/teleport', 'Teleport, materializace', 20, .3, 6, r'teleport|warp|portal|materiali[sz]|transport(er)? beam|dimension|phase|spawn|summon', ['a teleportation effect', 'a portal opening'], ''),
('energie/pole', 'Hučení energie', 18, 3, 30, r'energy (hum|loop|field|drone|beam loop)|force ?field (loop|hum)|electric field|electromagnetic|plasma (loop|hum|ball)|tesla coil|laser (loop|hum)|light ?sabre|beam loop', ['a humming energy field loop', 'an electric plasma hum'], 'smycka'),
('energie/anomalie', 'Anomálie, neznámé jevy', 28, 1, 20, r'anomal|alien (signal|transmission|ambien|artifact|tech|device|machine)|strange|unknown|eerie|unsettl|weird (noise|sound|drone)|glitch|distort|reversed?|mysterious|paranormal|uncanny|signal', ['an eerie unknown alien signal', 'a strange unsettling anomaly', 'reversed glitching sound'], ''),
('energie/krystal', 'Krystal, skleněné tóny', 22, .3, 12, r'crystal|glass (harmon|tone|ring|bowl|chime|bow|hum)|wine ?glass|singing bowl|chime|bowed (glass|cymbal|metal|vibra)|glassy|shimmer|sparkle|resonan', ['a crystalline glass tone ringing', 'a shimmering crystal sound'], ''),
# ── prostředí ──
('prostredi/vitr', 'Vítr, poušť', 18, 8, 60, r'wind\b|desert|howling|windy|storm wind|sand ?storm|gust|blizzard', ['strong wind howling in a desert', 'cold wind blowing'], 'smycka'),
('prostredi/podzemi', 'Jeskyně, prázdné haly', 12, 8, 60, r'cave|cavern|tunnel|bunker|underground|abandoned|empty (hall|room|factory|building)|sewer|dungeon|mine\b', ['a dark cave ambience with echoes', 'an empty underground bunker ambience'], 'smycka'),
('prostredi/voda', 'Voda, kapky, oceán', 16, 4, 60, r'water (drip|flow|stream|lap)|drip|ocean|sea wave|waves|under ?water|stream|river|swamp|bubbl', ['water dripping in a cave', 'ocean waves', 'underwater ambience'], 'smycka'),
('prostredi/bourka', 'Bouřka, hrom, déšť', 16, 2, 60, r'thunder|lightning|storm|heavy rain|rain\b', ['loud thunder', 'a thunderstorm with rain'], ''),
('prostredi/sopka', 'Láva, sopka, země', 14, 2, 40, r'lava|volcan|magma|earthquake|geyser|mud (pot|bubble)|boil|tremor|seismic', ['bubbling lava', 'an earthquake rumble'], 'smycka'),
('prostredi/noc', 'Noc, neznámá divočina', 12, 8, 60, r'night (ambien|atmos|insect|forest|cricket)|jungle|alien (planet|jungle|world|landscape)|crickets|frogs|marsh', ['an alien jungle at night', 'night insects ambience'], 'smycka'),
('prostredi/prumysl', 'Továrna, přístav, dvůr', 14, 8, 60, r'factory|industrial (ambien|atmos|area|noise)|steel ?(mill|work|plant)|ship ?yard|warehouse|construction site|power plant|refinery|train yard|quarry|workshop ambien', ['a noisy industrial factory ambience', 'a steel mill'], 'smycka'),
('prostredi/dron', 'Zlověstné pozadí', 16, 8, 60, r'drone|dark (ambien|atmos|drone)|ominous|horror (ambien|atmos|drone)|dystop|space (ambien|atmos|drone)|sinister|dread|tension', ['a dark ominous drone', 'a deep space ambience'], 'smycka'),
# ── rozhraní ──
('rozhrani/klik', 'Kliknutí, přepínače', 26, .02, .8, r'click|button|ui\b|interface|toggle|switch|key ?press|tick\b|tap\b|menu|select', ['a short user interface click', 'a button press'], ''),
('rozhrani/potvrzeni', 'Potvrzení, výběr', 22, .08, 2, r'confirm|accept|select|notification|positive|success|beep|blip|bleep|ui (tone|sound)|computer (beep|sound)|interface', ['a futuristic interface confirmation beep', 'a positive notification tone'], ''),
('rozhrani/chyba', 'Chyba, odmítnutí', 12, .08, 2, r'error|denied|wrong|negative|fail|invalid|buzzer|reject|cancel', ['an error buzzer', 'an access denied sound'], ''),
('rozhrani/poplach', 'Poplach, siréna', 20, .5, 12, r'alarm|siren|alert|warning|klaxon|horn|emergency|air raid|red alert', ['an emergency alarm siren', 'a warning klaxon'], ''),
('rozhrani/radio', 'Vysílačka, šum, data', 20, .08, 8, r'radio (static|noise|tun|click|squelch|beep|interference)|walkie|static|morse|telemetry|data (transfer|noise|burst)|modem|white noise|transmission|squelch|roger|cb radio|tuning', ['radio static and squelch', 'a digital data transmission'], ''),
('rozhrani/odmena', 'Splněno, odměna', 12, .4, 6, r'level ?up|achievement|reward|unlock|complete|fanfare|win\b|victory|power ?up|upgrade|discover', ['an achievement unlocked sound', 'an upgrade completed sound'], ''),
# ── pohyb ──
('pohyb/kroky', 'Kroky v botách a pancíři', 20, .1, 3, r'foot ?step|boots?|walk(ing)? on (gravel|metal|sand|concrete|snow|dirt)|marching|armor (walk|move|foley)|steps?\b', ['footsteps in heavy boots', 'a footstep on gravel'], ''),
('pohyb/stroj', 'Kroky strojů a obrů', 16, .2, 4, r'mech(a)? (step|walk|foot)|robot (step|walk|foot)|giant (step|foot)|heavy (step|foot|stomp)|stomp|metal (step|foot)|titan', ['a giant robot footstep', 'a heavy stomp shaking the ground'], ''),
('pohyb/posun', 'Tažení, šoupání, řetězy', 12, .3, 8, r'drag(ging)?\b|scrap(e|ing)|slid(e|ing)|chain(s)?\b|creak|squeak|metal (scrape|drag|creak|stress|groan)|rope', ['heavy metal scraping and creaking', 'a chain rattling'], ''),
# ── filmové prvky ──
('film/uder', 'Úder, dramatický dopad', 22, .6, 9, r'cinematic (hit|impact|boom)|trailer (hit|impact)|impact|braam|boom|slam|epic hit|deep hit|low hit|sub (hit|boom|impact)', ['a deep cinematic impact boom', 'a dramatic trailer hit'], ''),
('film/stoupani', 'Stoupání, napětí', 14, 1.5, 14, r'riser|rise\b|build ?up|uplifter|tension|suspense|ascending|crescendo|cinematic rise|swell', ['a rising tension riser', 'a cinematic build up'], ''),
('film/svist', 'Přechodový svist', 16, .3, 5, r'whoosh|woosh|swoosh|transition|pass ?by|sweep|flyby', ['a cinematic whoosh transition', 'a deep fast whoosh'], ''),
('film/hloubka', 'Podprahové basy, pády', 12, .8, 10, r'sub ?(drop|bass|boom)|bass drop|downer|low rumble|deep rumble|low freq|infrasound|pitch drop|down ?lifter', ['a deep sub bass drop', 'a low frequency rumble'], ''),
]
if __name__ == '__main__':
    print(len(K), 'skupin', sum(k[2] for k in K), 'kusů'); o = {}
    for k in K: o[k[0].split('/')[0]] = o.get(k[0].split('/')[0], 0) + k[2]
    print(o)
