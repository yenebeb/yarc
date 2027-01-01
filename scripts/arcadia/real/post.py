"""python post.py in.png out.png: what a camera adds to a picture: bloom around lights, a little colour, darker corners, fine grain."""
import sys
import numpy as np
from PIL import Image, ImageFilter

source = Image.open(sys.argv[1]).convert('RGB')
picture = np.asarray(source, float) / 255
height, width = picture.shape[:2]
bright = Image.fromarray((np.clip((picture - 0.72) / 0.28, 0, 1) * picture * 255).astype('uint8'))
for share, strength in ((0.004, 0.16), (0.016, 0.16), (0.055, 0.20)):
    glow = np.asarray(bright.filter(ImageFilter.GaussianBlur(width * share)), float) / 255
    picture = 1 - (1 - picture) * (1 - glow * strength)
grey = picture @ [0.2126, 0.7152, 0.0722]
picture = grey[..., None] + (picture - grey[..., None]) * 1.16
picture = np.clip(picture, 0, 1)
picture += 0.10 * (picture * picture * (3 - 2 * picture) - picture)
across, down = np.meshgrid(np.linspace(-1, 1, width), np.linspace(-1, 1, height))
picture *= (1 - 0.13 * np.clip(np.hypot(across, down) - 0.55, 0, 1) ** 1.5)[..., None]
picture += np.random.default_rng(1).normal(0, 0.006, (height, width, 1))
Image.fromarray((np.clip(picture, 0, 1) * 255).round().astype('uint8')).save(sys.argv[2])
