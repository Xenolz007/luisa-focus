#!/bin/bash
# Rendert alles neu. Voraussetzung: Blender 4.4, Python mit numpy, scipy, Pillow.
cd "$(dirname "$0")"; mkdir -p bilder; python plan.py
python boden.py; ( ./b.sh garten.py 144 72 karte; ./b.sh garten.py 1024 128 symbol; ./b.sh garten.py 190 96 alle ) & 
( ./b.sh blumen.py 200 128; ./b.sh tiere.py 180 72 taube_weiss; ./b.sh tiere.py 180 72 taube_grau; ./b.sh tiere.py 200 32 falter_x ) &
( for k in rot grau schwarz; do ./b.sh tiere.py 190 72 katze_$k; done; for k in knoedel kruemel; do ./b.sh freunde.py 190 72 $k; done ) & wait
python packen.py
