// Vyrobil tools/duely.mjs: souboje stejně drahých skupin ve světle i ve tmě. g = silná proti, b = slabá proti.
export const VS = {"nytar":{"g":["flazolet","requiem","jezovka","manta"],"b":["pistolnice","zelva","fuga","kanon"]},
 "topic":{"g":["hejno","tenor","jezovka","zelva"],"b":["manta","leviatan","flazolet","requiem"]},
 "beran":{"g":["zelva","kanon","pistolnice","sopran"],"b":["manta","leviatan","flazolet","requiem"]},
 "houfnice":{"g":["kanon","jezovka","sopran","pistolnice"],"b":["manta","leviatan","flazolet","requiem"]},
 "magnet":{"g":["leviatan","requiem","flazolet","manta"],"b":["hejno","jezovka","zelva","pistolnice"]},
 "vzducholod":{"g":["hejno","zelva","pistolnice","tenor"],"b":["manta","leviatan","flazolet","requiem"]},
 "vyhen":{"g":["pistolnice","fuga","hejno","sopran"],"b":["manta","leviatan","flazolet","requiem"]},
 "hejno":{"g":["magnet","sopran","beran"],"b":["vzducholod","flazolet","requiem","topic"]},
 "jezovka":{"g":["magnet","requiem","flazolet","beran"],"b":["topic","fuga","tenor","nytar"]},
 "zelva":{"g":["magnet","houfnice","nytar","sopran"],"b":["vzducholod","flazolet","requiem","beran"]},
 "pistolnice":{"g":["magnet","tenor","nytar","fuga"],"b":["vzducholod","flazolet","requiem","vyhen"]},
 "manta":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar"]},
 "leviatan":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","flazolet","sopran"]},
 "tenor":{"g":["magnet","zelva","houfnice","jezovka"],"b":["vzducholod","manta","leviatan","topic"]},
 "sopran":{"g":["magnet","jezovka","leviatan"],"b":["topic","vyhen","zelva","beran"]},
 "fuga":{"g":["magnet","jezovka","zelva","hejno"],"b":["vzducholod","manta","leviatan","vyhen"]},
 "kanon":{"g":["magnet","nytar"],"b":["vzducholod","manta","leviatan","beran"]},
 "flazolet":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","jezovka","manta"]},
 "requiem":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","jezovka","nytar","manta"]}};
// Celá tabulka pro soupeře: výsledek v procentech, řádek proti sloupci.
const I = ["nytar","topic","beran","houfnice","magnet","vzducholod","vyhen","hejno","jezovka","zelva","pistolnice","manta","leviatan","tenor","sopran","fuga","kanon","flazolet","requiem"], T = [[0,-68,31,-51,100,-34,-56,-18,41,-54,-61,28,9,-12,16,-49,-42,71,64],[68,0,36,25,100,-100,-49,89,74,61,-30,-100,-100,82,61,34,39,-100,-100],[-31,-36,0,100,100,-100,58,-32,-32,68,44,-100,-100,-42,43,33,60,-100,-100],[51,-25,-100,0,100,-100,-24,-19,38,-80,36,-100,-100,-58,38,-51,49,-100,-100],[-100,-100,-100,-100,0,-49,-100,-100,-100,-100,-100,71,98,-100,-100,-100,-100,77,96],[34,100,100,100,49,0,100,100,24,100,100,-100,-100,100,25,100,100,-100,-100],[56,49,-58,24,100,-100,0,57,23,-43,68,-100,-100,-1,56,66,50,-100,-83],[18,-89,32,19,100,-100,-57,0,51,26,-66,-100,-100,1,32,-53,9,-100,-100],[-41,-74,32,-38,100,-24,-23,-51,0,-28,-66,-4,37,-45,-33,-61,16,62,71],[54,-61,-68,80,100,-100,43,-26,28,0,58,-100,-96,-66,43,-54,39,-100,-100],[61,30,-44,-36,100,-100,-68,66,66,-58,0,-100,-100,76,29,54,-4,-100,-100],[-28,100,100,100,-71,100,100,100,4,100,100,0,60,100,-20,100,100,32,58],[-9,100,100,100,-98,100,100,100,-37,96,100,-60,0,100,-23,100,100,-77,28],[12,-82,42,58,100,-100,1,-1,45,66,-76,-100,-100,0,8,-38,37,-100,-100],[-16,-61,-43,-38,100,-25,-56,-32,33,-43,-29,20,23,-8,0,-22,2,70,35],[49,-34,-33,51,100,-100,-66,53,61,54,-54,-100,-100,38,22,0,11,-100,-100],[42,-39,-60,-49,100,-100,-50,-9,-16,-39,4,-100,-100,-37,-2,-11,0,-100,-100],[-71,100,100,100,-77,100,100,100,-62,100,100,-32,77,100,-70,100,100,0,61],[-64,100,100,100,-96,100,83,100,-71,100,100,-58,-28,100,-35,100,100,-61,0]];
export const duel = (a, b) => (T[I.indexOf(a)]?.[I.indexOf(b)] ?? 0) / 100;
