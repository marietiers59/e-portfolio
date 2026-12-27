# Salles aménagées de « Mon univers » (#464)

Murs, sols et meubles du grenier et des huit salles des étages, modélisés et calculés en 3D avec Blender
(module Python `bpy`). Le site, lui, n'affiche que des images WebP : `medias/univers/salles/`.

| Fichier | Rôle |
|---|---|
| `lib.py` | formes, matières (bois, enduit, tissu…), lumière et rendus |
| `textures.py` | images posées sur les objets : affiches, carte, planning, partition… |
| `salles.py` | une fonction par salle : ce qu'elle contient et où |
| `apercu.py` | vue d'ensemble rapide d'une ou plusieurs salles |
| `exporter.py` | détoure les meubles, écrit les WebP et leurs places dans `scripts/univers.js` (entre `<mobilier>` et `</mobilier>`) |

```sh
python3 -m venv ~/bl && ~/bl/bin/pip install bpy pillow
cd outils/salles && mkdir -p tex
SAE_BYCLOWATT=/chemin/SAE1.5-6 ~/bl/bin/python textures.py
~/bl/bin/python apercu.py atelier 190 20               # dans ap/
~/bl/bin/python salles.py toutes 230 36                # dans rendus230/ : une minute par salle environ
~/bl/bin/python exporter.py rendus230 ../../medias/univers/salles ../../scripts/univers.js
```

Repères : une salle d'étage mesure 2,60 m de haut et 4,33 m de large (5 sur 3) ; `x` part du mur de gauche, `d` du mur du
fond. Sur téléphone (4 sur 3), la partie droite du mur est coupée : les meubles restent à gauche de 2,34 m, sauf le groupe
« appoint », réservé aux grands écrans. La porte occupe la droite du mur du fond : ne rien poser devant.

Papier peint de la salle de jeux : `gouttelettes()` dans `textures.py` (motif original) ; `exporter.py` en garde le fond blanc pur.
