// Vyrobil tools/duely.mjs: souboje stejně drahých skupin ve světle i ve tmě. g = silná proti, b = slabá proti.
export const VS = {"nytar":{"g":["flazolet","requiem","jezovka","manta"],"b":["pistolnice","zelva","fuga","hejno"]},
 "topic":{"g":["hejno","jezovka"],"b":["manta","leviatan","flazolet","requiem"]},
 "beran":{"g":["zelva","kanon","pistolnice","sopran"],"b":["manta","leviatan","flazolet","requiem"]},
 "houfnice":{"g":["kanon","sopran","pistolnice","jezovka"],"b":["manta","leviatan","flazolet","requiem"]},
 "magnet":{"g":["leviatan","requiem","flazolet","manta"],"b":["hejno","jezovka","zelva","pistolnice"]},
 "vzducholod":{"g":["hejno","zelva","pistolnice","tenor"],"b":["manta","leviatan","flazolet","requiem"]},
 "vyhen":{"g":["pistolnice","fuga","sopran","kanon"],"b":["manta","leviatan","flazolet","requiem"]},
 "hejno":{"g":["magnet","houfnice","beran","sopran"],"b":["vzducholod","flazolet","requiem","topic"]},
 "jezovka":{"g":["magnet","requiem","flazolet","beran"],"b":["fuga","nytar","houfnice","topic"]},
 "zelva":{"g":["magnet","houfnice","nytar","sopran"],"b":["vzducholod","flazolet","requiem","beran"]},
 "pistolnice":{"g":["magnet","tenor","topic","nytar"],"b":["vzducholod","flazolet","requiem","vyhen"]},
 "manta":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","sopran"]},
 "leviatan":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","flazolet","nytar"]},
 "tenor":{"g":["magnet","zelva","houfnice","beran"],"b":["vzducholod","manta","leviatan","pistolnice"]},
 "sopran":{"g":["magnet","manta"],"b":["vyhen","pistolnice","zelva","houfnice"]},
 "fuga":{"g":["magnet","topic","zelva","jezovka"],"b":["vzducholod","manta","leviatan","vyhen"]},
 "kanon":{"g":["magnet"],"b":["vzducholod","manta","leviatan","beran"]},
 "flazolet":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","jezovka","manta"]},
 "requiem":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","jezovka","nytar","manta"]}};
// Celá tabulka pro soupeře: výsledek v procentech, řádek proti sloupci.
const I = ["nytar","topic","beran","houfnice","magnet","vzducholod","vyhen","hejno","jezovka","zelva","pistolnice","manta","leviatan","tenor","sopran","fuga","kanon","flazolet","requiem"], T = [[0,6,33,-46,100,-35,-49,-29,44,-50,-60,40,32,24,25,-40,1,75,72],[-6,0,-55,-44,100,-100,-74,44,29,-42,-81,-100,-100,-18,-16,-58,-19,-100,-100],[-33,55,0,100,100,-100,59,-45,-49,68,44,-100,-100,-46,39,33,60,-100,-100],[46,44,-100,0,100,-100,-21,-55,32,-80,36,-100,-100,-53,41,-51,49,-100,-100],[-100,-100,-100,-100,0,-49,-100,-100,-100,-100,-100,71,98,-100,-100,-100,-100,77,96],[35,100,100,100,49,0,100,100,1,100,100,-100,-100,100,24,100,100,-100,-100],[49,74,-59,21,100,-100,0,38,7,-47,67,-100,-100,-1,56,65,47,-100,-87],[29,-44,45,55,100,-100,-38,0,47,45,-57,-100,-100,35,41,-41,6,-100,-100],[-44,-29,49,-32,100,-1,-7,-47,0,-8,-60,23,51,-21,3,-53,24,67,73],[50,42,-68,80,100,-100,47,-45,8,0,58,-100,-96,-63,48,-54,39,-100,-100],[60,81,-44,-36,100,-100,-67,57,60,-58,0,-100,-100,82,48,54,-4,-100,-100],[-40,100,100,100,-71,100,100,100,-23,100,100,0,60,100,-24,100,100,32,58],[-32,100,100,100,-98,100,100,100,-51,96,100,-60,0,100,-19,100,100,-77,28],[-24,18,46,53,100,-100,1,-35,21,63,-82,-100,-100,0,11,-35,34,-100,-100],[-25,16,-39,-41,100,-24,-56,-41,-3,-48,-48,24,19,-11,0,-34,3,66,39],[40,58,-33,51,100,-100,-65,41,53,54,-54,-100,-100,35,34,0,11,-100,-100],[-1,19,-60,-49,100,-100,-47,-6,-24,-39,4,-100,-100,-34,-3,-11,0,-100,-100],[-75,100,100,100,-77,100,100,100,-67,100,100,-32,77,100,-66,100,100,0,61],[-72,100,100,100,-96,100,87,100,-73,100,100,-58,-28,100,-39,100,100,-61,0]];
export const duel = (a, b) => (T[I.indexOf(a)]?.[I.indexOf(b)] ?? 0) / 100;
