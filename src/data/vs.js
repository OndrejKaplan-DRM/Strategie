// Vyrobil tools/duely.mjs: souboje stejně drahých skupin ve světle i ve tmě. g = silná proti, b = slabá proti.
export const VS = {"nytar":{"g":["requiem","flazolet","jezovka","manta"],"b":["pistolnice","zelva","fuga","hejno"]},
 "topic":{"g":["hejno","jezovka"],"b":["manta","leviatan","flazolet","requiem"]},
 "beran":{"g":["zelva","kanon","sopran","fuga"],"b":["manta","leviatan","flazolet","requiem"]},
 "houfnice":{"g":["jezovka","kanon","pistolnice"],"b":["manta","leviatan","flazolet","requiem"]},
 "magnet":{"g":["requiem","leviatan","flazolet","manta"],"b":["hejno","jezovka","zelva","pistolnice"]},
 "vzducholod":{"g":["hejno","zelva","pistolnice","tenor"],"b":["manta","leviatan","flazolet","requiem"]},
 "vyhen":{"g":["fuga","hejno"],"b":["manta","leviatan","flazolet","requiem"]},
 "hejno":{"g":["magnet","houfnice","beran","sopran"],"b":["vzducholod","flazolet","requiem","topic"]},
 "jezovka":{"g":["magnet","requiem","flazolet","beran"],"b":["fuga","houfnice","nytar","topic"]},
 "zelva":{"g":["magnet","houfnice","vyhen","nytar"],"b":["vzducholod","flazolet","requiem","beran"]},
 "pistolnice":{"g":["magnet","tenor","topic","fuga"],"b":["vzducholod","flazolet","requiem","beran"]},
 "manta":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","sopran"]},
 "leviatan":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","flazolet","sopran","nytar"]},
 "tenor":{"g":["magnet","zelva","houfnice","vyhen"],"b":["vzducholod","manta","leviatan","pistolnice"]},
 "sopran":{"g":["magnet","leviatan","manta"],"b":["beran","zelva","hejno","pistolnice"]},
 "fuga":{"g":["magnet","zelva","jezovka","hejno"],"b":["vzducholod","manta","leviatan","vyhen"]},
 "kanon":{"g":["magnet"],"b":["vzducholod","manta","leviatan","beran"]},
 "flazolet":{"g":["topic","beran","houfnice","vzducholod"],"b":["magnet","nytar","jezovka","manta"]},
 "requiem":{"g":["topic","houfnice","vzducholod","hejno"],"b":["magnet","nytar","jezovka","manta"]}};
// Celá tabulka pro soupeře: výsledek v procentech, řádek proti sloupci.
const I = ["nytar","topic","beran","houfnice","magnet","vzducholod","vyhen","hejno","jezovka","zelva","pistolnice","manta","leviatan","tenor","sopran","fuga","kanon","flazolet","requiem"], T = [[0,-17,25,-46,100,-35,-40,-28,44,-50,-56,40,22,24,23,-40,1,75,78],[17,0,-51,-46,100,-100,-63,49,35,-27,-73,-100,-100,21,-18,-40,-4,-100,-100],[-25,51,0,100,100,-100,67,-40,-26,71,50,-100,-100,-33,53,52,69,-100,-99],[46,46,-100,0,100,-100,-7,-52,49,-78,39,-100,-100,-45,21,-40,47,-100,-100],[-100,-100,-100,-100,0,-49,-100,-100,-100,-100,-100,71,98,-100,-100,-100,-100,79,100],[35,100,100,100,49,0,100,100,21,100,100,-100,-100,100,3,100,100,-100,-100],[40,63,-67,7,100,-100,0,25,13,-54,1,-100,-100,-34,-3,64,15,-100,-70],[28,-49,40,52,100,-100,-25,0,46,43,-56,-100,-100,36,37,-41,6,-100,-100],[-44,-35,26,-49,100,-21,-13,-46,0,-31,-60,23,39,-20,3,-53,19,67,75],[50,27,-71,78,100,-100,54,-43,31,0,62,-100,-96,-69,42,-58,36,-100,-100],[56,73,-50,-39,100,-100,-1,56,60,-62,0,-100,-100,76,23,58,-18,-100,-100],[-40,100,100,100,-71,100,100,100,-23,100,100,0,60,100,-24,100,100,33,66],[-22,100,100,100,-98,100,100,100,-39,96,100,-60,0,100,-49,100,100,-71,50],[-24,-21,33,45,100,-100,34,-36,20,69,-76,-100,-100,0,6,-42,46,-100,-100],[-23,18,-53,-21,100,-3,3,-37,-3,-42,-23,24,49,-6,0,-33,7,70,68],[40,40,-52,40,100,-100,-64,41,53,58,-58,-100,-100,42,33,0,-10,-100,-100],[-1,4,-69,-47,100,-100,-15,-6,-19,-36,18,-100,-100,-46,-7,10,0,-100,-100],[-75,100,100,100,-79,100,100,100,-67,100,100,-33,71,100,-70,100,100,0,63],[-78,100,99,100,-100,100,70,100,-75,100,100,-66,-50,100,-68,100,100,-62,0]];
export const duel = (a, b) => (T[I.indexOf(a)]?.[I.indexOf(b)] ?? 0) / 100;
