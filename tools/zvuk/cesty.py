# Kde leží data zvuků (mimo repo, proměnná ZVUK) a kořen repa.
import os, sys
Z = os.environ.get('ZVUK', '/home/claude/zvuk').rstrip('/') + '/'
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')) + '/'
