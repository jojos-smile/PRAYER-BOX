# Fabrication du modèle 3D des avatars

À relancer seulement pour changer le corps, les textures, les coiffures ou les vêtements ; l'appli n'utilise que les fichiers de `assets/avatar/`.

Les données viennent de MakeHuman / MPFB (CC0), telles que redistribuées dans le paquet Python `anny` (dossiers `data/mpfb2` et `data/faceunits01`).

```bash
pip install numpy scipy pillow matplotlib trimesh embreex
mkdir -p /tmp/avatar3d/out && pip download --no-deps anny==0.6.2 -d /tmp/avatar3d
unzip -q /tmp/avatar3d/anny-*.whl 'anny/data/*' -d /tmp/avatar3d && mv /tmp/avatar3d/anny/data/* /tmp/avatar3d/

# depuis la racine du dépôt
python3 scripts/avatar3d/export_body.py   # corps, mannequin des vêtements, déformations
python3 scripts/avatar3d/pack.py          # repère de texture
python3 scripts/avatar3d/tex2.py          # masques et textures
python3 scripts/avatar3d/pack.py          # corps.bin définitif (utilise les masques)
python3 scripts/avatar3d/hair.py          # cheveux.bin
python3 scripts/avatar3d/vetements.py     # vetements.bin (avec un nom de modèle : essai sans écrire)
npm i --no-save esbuild playwright && node scripts/avatar3d/miniatures.mjs   # vignettes de l'éditeur
npm test
```
