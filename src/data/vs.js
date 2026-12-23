// Vyrobil tools/duely.mjs: souboje stejně drahých skupin ve světle i ve tmě. g = silná proti, b = slabá proti.
export const VS = {"nytar":{"g":["flazolet","requiem","jezovka","manta"],"b":["pistolnice","zelva","fuga","hejno"]},
 "topic":{"g":["jezovka","hejno"],"b":["manta","leviatan","flazolet","requiem"]},
 "beran":{"g":["kanon","zelva","pistolnice","sopran"],"b":["manta","leviatan","flazolet","requiem"]},
 "houfnice":{"g":["kanon","sopran","pistolnice","jezovka"],"b":["manta","leviatan","flazolet","requiem"]},
 "magnet":{"g":["requiem","leviatan","flazolet","manta"],"b":["hejno","jezovka","zelva","pistolnice"]},
 "vzducholod":{"g":["hejno","zelva","pistolnice","tenor"],"b":["manta","leviatan","flazolet","requiem"]},
 "vyhen":{"g":["fuga","sopran","kanon","hejno"],"b":["manta","leviatan","flazolet","requiem"]},
 "hejno":{"g":["magnet","houfnice","beran","sopran"],"b":["vzducholod","flazolet","requiem","fuga"]},
 "jezovka":{"g":["magnet","requiem","flazolet","beran"],"b":["fuga","nytar","topic","houfnice"]},
 "zelva":{"g":["magnet","houfnice","vyhen","nytar"],"b":["vzducholod","flazolet","requiem","tenor"]},
 "pistolnice":{"g":["magnet","tenor","topic","nytar"],"b":["vzducholod","flazolet","requiem","beran"]},
 "manta":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","sopran"]},
 "leviatan":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","flazolet"]},
 "tenor":{"g":["magnet","zelva","beran","houfnice"],"b":["vzducholod","manta","leviatan","pistolnice"]},
 "sopran":{"g":["magnet","manta"],"b":["vyhen","pistolnice","zelva","hejno"]},
 "fuga":{"g":["magnet","zelva","jezovka","houfnice"],"b":["vzducholod","manta","leviatan","vyhen"]},
 "kanon":{"g":["magnet"],"b":["vzducholod","manta","leviatan","beran"]},
 "flazolet":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","jezovka","manta"]},
 "requiem":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","jezovka","nytar","manta"]}};
// Celá tabulka pro soupeře: výsledek v procentech, řádek proti sloupci.
const I = ["nytar","topic","beran","houfnice","magnet","vzducholod","vyhen","hejno","jezovka","zelva","pistolnice","manta","leviatan","tenor","sopran","fuga","kanon","flazolet","requiem"], T = [[0,6,41,-46,100,-35,-39,-30,44,-50,-60,40,20,24,25,-40,1,75,74],[-6,0,-52,-44,100,-100,-71,28,29,-42,-81,-100,-100,-1,7,-44,-13,-100,-100],[-41,52,0,100,100,-100,59,-50,-53,53,42,-100,-100,-57,37,26,55,-100,-100],[46,44,-100,0,100,-100,-15,-56,26,-80,36,-100,-100,-51,41,-51,46,-100,-100],[-100,-100,-100,-100,0,-49,-100,-100,-100,-100,-100,71,98,-100,-100,-100,-100,77,100],[35,100,100,100,49,0,100,100,-14,100,100,-100,-100,100,24,100,100,-100,-100],[39,71,-59,15,100,-100,0,33,-2,-61,-1,-100,-100,-28,51,62,38,-100,-86],[30,-28,50,56,100,-100,-33,0,47,46,-56,-100,-100,36,43,-39,8,-100,-100],[-44,-29,53,-26,100,14,2,-47,0,7,-60,23,51,-21,3,-53,24,67,76],[50,42,-53,80,100,-100,61,-46,-7,0,58,-100,-96,-69,48,-54,49,-100,-100],[60,81,-42,-36,100,-100,1,56,60,-58,0,-100,-100,82,48,54,-4,-100,-100],[-40,100,100,100,-71,100,100,100,-23,100,100,0,60,100,-24,100,100,32,61],[-20,100,100,100,-98,100,100,100,-51,96,100,-60,0,100,-10,100,100,-74,39],[-24,1,57,51,100,-100,28,-36,21,69,-82,-100,-100,0,11,-35,46,-100,-100],[-25,-7,-37,-41,100,-24,-51,-43,-3,-48,-48,24,10,-11,0,-34,3,66,41],[40,44,-26,51,100,-100,-62,39,53,54,-54,-100,-100,35,34,0,11,-100,-100],[-1,13,-55,-46,100,-100,-38,-8,-24,-49,4,-100,-100,-46,-3,-11,0,-100,-100],[-75,100,100,100,-77,100,100,100,-67,100,100,-32,74,100,-66,100,100,0,64],[-74,100,100,100,-100,100,86,100,-76,100,100,-61,-39,100,-41,100,100,-64,0]];
export const duel = (a, b) => (T[I.indexOf(a)]?.[I.indexOf(b)] ?? 0) / 100;
