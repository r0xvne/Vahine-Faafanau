#!/usr/bin/env python3
"""Régénère sw.js avec la liste de tous les fichiers du site (à relancer après chaque ajout de cours ou de jeu)."""
import os, time, json
racine = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
exts = ('.html', '.js', '.png', '.webmanifest')
fichiers = sorted(f for f in os.listdir(racine)
                  if f.endswith(exts) and f != 'sw.js' and not f.startswith('.'))
liste = ['./'] + fichiers
version = time.strftime('%Y%m%d-%H%M%S')
modele = open(os.path.join(racine, 'outils', 'sw-modele.js')).read()
sw = modele.replace('__VERSION__', version).replace('__FICHIERS__', json.dumps(liste, ensure_ascii=False, indent=1))
open(os.path.join(racine, 'sw.js'), 'w').write(sw)
print('sw.js :', version, len(liste), 'fichiers')
