// Vyrobil tools/duely.mjs: souboje stejně drahých skupin ve světle i ve tmě. g = silná proti, b = slabá proti.
export const VS = {"nytar":{"g":["manta","flazolet","jezovka","sopran"],"b":["zelva","pistolnice","fuga","tenor"]},
 "topic":{"g":["hejno","tenor","jezovka","sopran"],"b":["leviatan","flazolet","requiem","pistolnice"]},
 "beran":{"g":["kanon","zelva","sopran","pistolnice"],"b":["leviatan","flazolet","requiem","tenor"]},
 "houfnice":{"g":["sopran"],"b":["leviatan","flazolet","requiem","zelva"]},
 "vzducholod":{"g":["hejno","zelva","pistolnice","tenor"],"b":["manta","leviatan","flazolet","requiem"]},
 "vyhen":{"g":["fuga","pistolnice","sopran","hejno"],"b":["leviatan","flazolet","requiem","zelva"]},
 "hejno":{"g":["houfnice","sopran","beran","nytar"],"b":["vzducholod","flazolet","requiem","topic"]},
 "jezovka":{"g":["vzducholod","flazolet","requiem","beran"],"b":["topic","fuga","tenor","nytar"]},
 "zelva":{"g":["houfnice","nytar","sopran","kanon"],"b":["vzducholod","flazolet","requiem","tenor"]},
 "pistolnice":{"g":["tenor","nytar","fuga","sopran"],"b":["vzducholod","flazolet","requiem","vyhen"]},
 "manta":{"g":["vzducholod"],"b":["nytar","sopran","requiem","flazolet"]},
 "leviatan":{"g":["topic","beran","houfnice","vzducholod"],"b":["flazolet"]},
 "tenor":{"g":["houfnice","zelva","jezovka","beran"],"b":["vzducholod","leviatan","topic","pistolnice"]},
 "sopran":{"g":["manta","vzducholod"],"b":["zelva","topic","vyhen","beran"]},
 "fuga":{"g":["houfnice","jezovka","hejno","zelva"],"b":["vzducholod","leviatan","vyhen","pistolnice"]},
 "kanon":{"g":[],"b":["vzducholod","leviatan","beran","zelva"]},
 "flazolet":{"g":["topic","beran","houfnice","vzducholod"],"b":["nytar","jezovka"]},
 "requiem":{"g":["topic","beran","houfnice","vzducholod"],"b":["jezovka","nytar"]}};
// Celá tabulka pro soupeře: výsledek v procentech, řádek proti sloupci.
const I = ["nytar","topic","beran","houfnice","vzducholod","vyhen","hejno","jezovka","zelva","pistolnice","manta","leviatan","tenor","sopran","fuga","kanon","flazolet","requiem"], T = [[0,-71,7,-11,50,-58,-28,54,-76,-64,100,-26,-29,38,-41,0,78,25],[71,0,38,42,-100,-48,89,78,34,-34,0,-100,83,64,46,39,-100,-100],[-7,-38,0,100,-100,58,-32,-32,55,39,0,-100,-53,52,17,59,-100,-100],[11,-42,-100,0,-100,-48,-65,1,-83,10,0,-100,-74,24,-62,-4,-100,-100],[-50,100,100,100,0,100,100,-72,100,100,-100,-100,100,-29,100,100,-100,-100],[58,48,-58,48,-100,0,62,33,-54,63,0,-100,-20,63,64,51,-100,-100],[28,-89,32,65,-100,-62,0,53,-18,-70,0,-100,-10,36,-51,-15,-100,-100],[-54,-78,32,-1,72,-33,-53,0,-51,-71,100,8,-55,-17,-61,15,66,36],[76,-34,-55,83,-100,54,18,51,0,49,0,-100,-56,70,-46,54,-100,-100],[64,34,-39,-10,-100,-63,70,71,-49,0,0,-100,76,52,62,-2,-100,-100],[-100,0,0,0,100,0,0,-100,0,0,0,-32,0,-100,0,0,-60,-61],[26,100,100,100,100,100,100,-8,100,100,32,0,100,40,100,100,-47,1],[29,-83,53,74,-100,20,10,55,56,-76,0,-100,0,39,-24,40,-100,-100],[-38,-64,-52,-24,29,-63,-36,17,-70,-52,100,-40,-39,0,-34,-8,71,-36],[41,-46,-17,62,-100,-64,51,61,46,-62,0,-100,24,34,0,11,-100,-100],[0,-39,-59,4,-100,-51,15,-15,-54,2,0,-100,-40,8,-11,0,-100,-100],[-78,100,100,100,100,100,100,-66,100,100,60,47,100,-71,100,100,0,6],[-25,100,100,100,100,100,100,-36,100,100,61,-1,100,36,100,100,-6,0]];
export const duel = (a, b) => (T[I.indexOf(a)]?.[I.indexOf(b)] ?? 0) / 100;
