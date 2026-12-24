// Vyrobil tools/duely.mjs: souboje stejně drahých skupin ve světle i ve tmě. g = silná proti, b = slabá proti.
export const VS = {"nytar":{"g":["flazolet","requiem","jezovka","manta"],"b":["pistolnice","zelva","kanon","fuga"]},
 "topic":{"g":["hejno","jezovka","tenor"],"b":["manta","leviatan","flazolet","requiem"]},
 "beran":{"g":["zelva","kanon","pistolnice","fuga"],"b":["manta","leviatan","flazolet","requiem"]},
 "houfnice":{"g":["pistolnice","kanon","jezovka"],"b":["manta","leviatan","flazolet","requiem"]},
 "magnet":{"g":["requiem","leviatan","flazolet","manta"],"b":["hejno","jezovka","zelva","pistolnice"]},
 "vzducholod":{"g":["hejno","zelva","pistolnice","tenor"],"b":["manta","leviatan","flazolet","requiem"]},
 "vyhen":{"g":["fuga","hejno","sopran","kanon"],"b":["manta","leviatan","flazolet","requiem"]},
 "hejno":{"g":["magnet","houfnice","beran","sopran"],"b":["vzducholod","flazolet","requiem","topic"]},
 "jezovka":{"g":["magnet","requiem","flazolet","beran"],"b":["fuga","nytar","topic","houfnice"]},
 "zelva":{"g":["magnet","houfnice","vyhen","nytar"],"b":["vzducholod","flazolet","requiem","tenor"]},
 "pistolnice":{"g":["magnet","tenor","topic","nytar"],"b":["vzducholod","flazolet","requiem","beran"]},
 "manta":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","sopran"]},
 "leviatan":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","flazolet","nytar"]},
 "tenor":{"g":["magnet","zelva","beran","houfnice"],"b":["vzducholod","manta","leviatan","pistolnice"]},
 "sopran":{"g":["magnet","manta"],"b":["zelva","pistolnice","vyhen","hejno"]},
 "fuga":{"g":["magnet","zelva","jezovka","houfnice"],"b":["vzducholod","manta","leviatan","vyhen"]},
 "kanon":{"g":["magnet","nytar"],"b":["vzducholod","manta","leviatan","beran"]},
 "flazolet":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","jezovka","manta"]},
 "requiem":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","jezovka","nytar","manta"]}};
// Celá tabulka pro soupeře: výsledek v procentech, řádek proti sloupci.
const I = ["nytar","topic","beran","houfnice","magnet","vzducholod","vyhen","hejno","jezovka","zelva","pistolnice","manta","leviatan","tenor","sopran","fuga","kanon","flazolet","requiem"], T = [[0,-17,25,-46,100,-35,-39,-17,44,-53,-60,40,22,24,25,-40,-40,75,71],[17,0,-51,-46,100,-100,-66,52,35,-34,-80,-100,-100,23,-16,-40,-9,-100,-100],[-25,51,0,100,100,-100,64,-40,-49,60,46,-100,-100,-51,30,36,59,-100,-100],[46,46,-100,0,100,-100,-7,-50,31,-79,37,-100,-100,-45,16,-48,35,-100,-100],[-100,-100,-100,-100,0,-49,-100,-100,-100,-100,-100,71,98,-100,-100,-100,-100,77,100],[35,100,100,100,49,0,100,100,-14,100,100,-100,-100,100,-10,100,100,-100,-100],[39,66,-64,7,100,-100,0,40,-2,-62,-1,-100,-100,-28,37,62,35,-100,-86],[17,-52,40,50,100,-100,-40,0,45,38,-63,-100,-100,-17,37,-46,-15,-100,-100],[-44,-35,49,-31,100,14,2,-45,0,-8,-60,23,51,-21,3,-53,20,67,75],[53,34,-60,79,100,-100,62,-38,8,0,60,-100,-94,-69,49,-64,49,-100,-100],[60,80,-46,-37,100,-100,1,63,60,-60,0,-100,-100,82,48,54,-5,-100,-100],[-40,100,100,100,-71,100,100,100,-23,100,100,0,60,100,-24,100,100,32,61],[-22,100,100,100,-98,100,100,100,-51,94,100,-60,0,100,-5,100,100,-70,40],[-24,-23,51,45,100,-100,28,17,21,69,-82,-100,-100,0,11,-35,42,-100,-100],[-25,16,-30,-16,100,10,-37,-37,-3,-49,-48,24,5,-11,0,-34,-4,66,38],[40,40,-36,48,100,-100,-62,46,53,64,-54,-100,-100,35,34,0,-5,-100,-100],[40,9,-59,-35,100,-100,-34,15,-20,-49,5,-100,-100,-42,4,5,0,-100,-100],[-75,100,100,100,-77,100,100,100,-67,100,100,-32,70,100,-66,100,100,0,64],[-71,100,100,100,-100,100,86,100,-75,100,100,-61,-40,100,-38,100,100,-64,0]];
export const duel = (a, b) => (T[I.indexOf(a)]?.[I.indexOf(b)] ?? 0) / 100;
