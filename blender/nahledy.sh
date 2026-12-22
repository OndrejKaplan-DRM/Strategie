#!/bin/sh
# Rychlé náhledy jemných modelů vedle sebe: sh blender/nahledy.sh soubor.jpg jméno… (AZ, EL, SIZE, NSPP z prostředí)
o=$1; shift; cd "$(dirname "$0")" || exit 1; for n in "$@"; do timeout 280 python3 -I stavba.py "$n" --jemny --size="${SIZE:-480x440}" --nspp="${NSPP:-10}" --az="${AZ:-32}" --el="${EL:-32}" 2>&1 | grep "hrubá\|Error\|File \"/home" ; done
python3 - "$o" "$@" <<'P'
import cv2, sys, numpy as np
o, *l = sys.argv[1:]; I = [cv2.imread(f'/tmp/nahled/{n}_hi.jpg') for n in l]; I = [i for i in I if i is not None]; k = min(3, len(I)) if len(I) != 4 else 2; 
while len(I) % k: I.append(np.zeros_like(I[0]))
cv2.imwrite(o, np.vstack([np.hstack(I[i:i + k]) for i in range(0, len(I), k)]), [1, 88])
P
