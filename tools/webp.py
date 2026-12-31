"""Converts rendered stills to web sizes."""
import sys, glob, os
from PIL import Image
os.makedirs(sys.argv[2], exist_ok=True)
for f in glob.glob(sys.argv[1] + '/*.jpg'):
    n = os.path.basename(f)[:-4]; i = Image.open(f); i.save(f'{sys.argv[2]}/{n}.webp', quality=88, method=6); i.thumbnail((400, 156)); i.save(f'{sys.argv[2]}/{n}-s.webp', quality=78)
