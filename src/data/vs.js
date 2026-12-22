// Vyrobil tools/duely.mjs: souboje stejně drahých skupin ve světle i ve tmě. g = silná proti, b = slabá proti.
export const VS = {"nytar":{"g":["flazolet","requiem","jezovka","manta"],"b":["pistolnice","zelva","fuga"]},
 "topic":{"g":["hejno","jezovka","tenor","sopran"],"b":["manta","leviatan","flazolet","requiem"]},
 "beran":{"g":["zelva","kanon","pistolnice","sopran"],"b":["manta","leviatan","flazolet","requiem"]},
 "houfnice":{"g":["kanon","sopran","pistolnice","jezovka"],"b":["manta","leviatan","flazolet","requiem"]},
 "magnet":{"g":["leviatan","requiem","flazolet","manta"],"b":["hejno","jezovka","zelva","pistolnice"]},
 "vzducholod":{"g":["hejno","zelva","pistolnice","tenor"],"b":["manta","leviatan","flazolet","requiem"]},
 "vyhen":{"g":["pistolnice","fuga","hejno","sopran"],"b":["manta","leviatan","flazolet","requiem"]},
 "hejno":{"g":["magnet","sopran","beran"],"b":["vzducholod","flazolet","requiem","topic"]},
 "jezovka":{"g":["magnet","requiem","flazolet","beran"],"b":["topic","fuga","nytar","houfnice"]},
 "zelva":{"g":["magnet","houfnice","nytar","sopran"],"b":["vzducholod","flazolet","requiem","beran"]},
 "pistolnice":{"g":["magnet","tenor","nytar","topic"],"b":["vzducholod","flazolet","requiem","vyhen"]},
 "manta":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar"]},
 "leviatan":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","flazolet","nytar","sopran"]},
 "tenor":{"g":["magnet","zelva","houfnice","beran"],"b":["vzducholod","manta","leviatan","pistolnice"]},
 "sopran":{"g":["magnet","leviatan"],"b":["vyhen","zelva","beran","houfnice"]},
 "fuga":{"g":["magnet","jezovka","zelva","hejno"],"b":["vzducholod","manta","leviatan","vyhen"]},
 "kanon":{"g":["magnet"],"b":["vzducholod","manta","leviatan","beran"]},
 "flazolet":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","jezovka","manta"]},
 "requiem":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","jezovka","nytar","manta"]}};
// Celá tabulka pro soupeře: výsledek v procentech, řádek proti sloupci.
const I = ["nytar","topic","beran","houfnice","magnet","vzducholod","vyhen","hejno","jezovka","zelva","pistolnice","manta","leviatan","tenor","sopran","fuga","kanon","flazolet","requiem"], T = [[0,-51,33,-46,100,-35,-50,-18,44,-50,-60,38,30,-13,22,-39,0,74,72],[51,0,-34,-14,100,-100,-66,77,63,15,-55,-100,-100,57,37,0,16,-100,-100],[-33,34,0,100,100,-100,58,-32,-43,68,44,-100,-100,-42,43,33,60,-100,-100],[46,14,-100,0,100,-100,-24,-19,34,-80,36,-100,-100,-58,38,-51,49,-100,-100],[-100,-100,-100,-100,0,-49,-100,-100,-100,-100,-100,71,98,-100,-100,-100,-100,77,96],[35,100,100,100,49,0,100,100,16,100,100,-100,-100,100,25,100,100,-100,-100],[50,66,-58,24,100,-100,0,57,19,-43,68,-100,-100,-1,56,66,50,-100,-83],[18,-77,32,19,100,-100,-57,0,45,26,-66,-100,-100,1,32,-53,9,-100,-100],[-44,-63,43,-34,100,-16,-19,-45,0,-20,-62,15,52,-32,-17,-57,20,66,72],[50,-15,-68,80,100,-100,43,-26,20,0,58,-100,-96,-66,43,-54,39,-100,-100],[60,55,-44,-36,100,-100,-68,66,62,-58,0,-100,-100,76,29,54,-4,-100,-100],[-38,100,100,100,-71,100,100,100,-15,100,100,0,60,100,-20,100,100,32,58],[-30,100,100,100,-98,100,100,100,-52,96,100,-60,0,100,-23,100,100,-77,28],[13,-57,42,58,100,-100,1,-1,32,66,-76,-100,-100,0,8,-38,37,-100,-100],[-22,-37,-43,-38,100,-25,-56,-32,17,-43,-29,20,23,-8,0,-22,2,70,35],[39,0,-33,51,100,-100,-66,53,57,54,-54,-100,-100,38,22,0,11,-100,-100],[0,-16,-60,-49,100,-100,-50,-9,-20,-39,4,-100,-100,-37,-2,-11,0,-100,-100],[-74,100,100,100,-77,100,100,100,-66,100,100,-32,77,100,-70,100,100,0,61],[-72,100,100,100,-96,100,83,100,-72,100,100,-58,-28,100,-35,100,100,-61,0]];
export const duel = (a, b) => (T[I.indexOf(a)]?.[I.indexOf(b)] ?? 0) / 100;
