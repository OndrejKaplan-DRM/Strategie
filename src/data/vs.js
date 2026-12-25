// Vyrobil tools/duely.mjs: souboje stejně drahých skupin ve světle i ve tmě. g = silná proti, b = slabá proti.
export const VS = {"nytar":{"g":["flazolet","requiem","jezovka","manta"],"b":["pistolnice","zelva","kanon","fuga"]},
 "topic":{"g":["hejno","jezovka","tenor"],"b":["manta","leviatan","flazolet","requiem"]},
 "beran":{"g":["zelva","kanon","pistolnice","sopran"],"b":["manta","leviatan","flazolet","requiem"]},
 "houfnice":{"g":["jezovka","pistolnice","kanon"],"b":["manta","leviatan","flazolet","requiem"]},
 "magnet":{"g":["requiem","leviatan","flazolet","manta"],"b":["hejno","jezovka","zelva","pistolnice"]},
 "vzducholod":{"g":["hejno","zelva","pistolnice","tenor"],"b":["manta","leviatan","flazolet","requiem"]},
 "vyhen":{"g":["fuga","hejno"],"b":["manta","leviatan","flazolet","requiem"]},
 "hejno":{"g":["magnet","houfnice","beran","sopran"],"b":["vzducholod","flazolet","requiem","topic"]},
 "jezovka":{"g":["magnet","requiem","flazolet","beran"],"b":["fuga","houfnice","nytar","topic"]},
 "zelva":{"g":["magnet","houfnice","vyhen","nytar"],"b":["vzducholod","flazolet","requiem","beran"]},
 "pistolnice":{"g":["magnet","tenor","topic","nytar"],"b":["vzducholod","flazolet","requiem","beran"]},
 "manta":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","sopran"]},
 "leviatan":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","flazolet","sopran","nytar"]},
 "tenor":{"g":["magnet","zelva","houfnice","beran"],"b":["vzducholod","manta","leviatan","pistolnice"]},
 "sopran":{"g":["magnet","leviatan","jezovka","manta"],"b":["beran","zelva","hejno","nytar"]},
 "fuga":{"g":["magnet","zelva","jezovka","houfnice"],"b":["vzducholod","manta","leviatan","vyhen"]},
 "kanon":{"g":["magnet","nytar"],"b":["vzducholod","manta","leviatan","beran"]},
 "flazolet":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","jezovka","manta"]},
 "requiem":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","jezovka","nytar","manta"]}};
// Celá tabulka pro soupeře: výsledek v procentech, řádek proti sloupci.
const I = ["nytar","topic","beran","houfnice","magnet","vzducholod","vyhen","hejno","jezovka","zelva","pistolnice","manta","leviatan","tenor","sopran","fuga","kanon","flazolet","requiem"], T = [[0,-17,25,-46,100,-35,-40,-28,44,-50,-56,40,22,24,25,-40,-40,75,72],[17,0,-51,-46,100,-100,-63,49,35,-27,-73,-100,-100,23,-16,-40,-9,-100,-100],[-25,51,0,100,100,-100,67,-40,-26,71,50,-100,-100,-40,47,47,67,-100,-100],[46,46,-100,0,100,-100,-7,-52,49,-78,39,-100,-100,-45,16,-48,35,-100,-100],[-100,-100,-100,-100,0,-49,-100,-100,-100,-100,-100,71,98,-100,-100,-100,-100,77,100],[35,100,100,100,49,0,100,100,21,100,100,-100,-100,100,-10,100,100,-100,-100],[40,63,-67,7,100,-100,0,25,13,-54,1,-100,-100,-35,-7,60,11,-100,-78],[28,-49,40,52,100,-100,-25,0,46,43,-56,-100,-100,35,35,-46,0,-100,-100],[-44,-35,26,-49,100,-21,-13,-46,0,-31,-60,23,39,-21,-28,-53,16,67,73],[50,27,-71,78,100,-100,54,-43,31,0,62,-100,-96,-69,36,-54,32,-100,-100],[56,73,-50,-39,100,-100,-1,56,60,-62,0,-100,-100,74,22,50,-9,-100,-100],[-40,100,100,100,-71,100,100,100,-23,100,100,0,60,100,-27,100,100,32,64],[-22,100,100,100,-98,100,100,100,-39,96,100,-60,0,100,-50,100,100,-70,45],[-24,-23,40,45,100,-100,35,-35,21,69,-74,-100,-100,0,-8,-35,42,-100,-100],[-25,16,-47,-16,100,10,7,-35,28,-36,-22,27,50,8,0,-24,9,69,71],[40,40,-47,48,100,-100,-60,46,53,54,-50,-100,-100,35,24,0,-5,-100,-100],[40,9,-67,-35,100,-100,-11,0,-16,-32,9,-100,-100,-42,-9,5,0,-100,-100],[-75,100,100,100,-77,100,100,100,-67,100,100,-32,70,100,-69,100,100,0,66],[-72,100,100,100,-100,100,78,100,-73,100,100,-64,-45,100,-71,100,100,-66,0]];
export const duel = (a, b) => (T[I.indexOf(a)]?.[I.indexOf(b)] ?? 0) / 100;
