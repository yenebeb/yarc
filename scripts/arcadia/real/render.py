"""HOUR=sunset|day|night python render.py out.png [width] [samples] [left,right,bottom,top of the part to render, 0 to 1]: renders Arcadia with Cycles."""
import os
import sys
import time
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hours
import land
import paint
import sky

out = sys.argv[1]
width = int(sys.argv[2]) if len(sys.argv) > 2 else 800
samples = int(sys.argv[3]) if len(sys.argv) > 3 else 24
crop = [float(share) for share in sys.argv[4].split(',')] if len(sys.argv) > 4 else None
WIDTH, HEIGHT, HORIZON = 1586, 992, 640


def mesh(name, points, faces, made):
    shape = bpy.data.meshes.new(name)
    shape.from_pydata(points.tolist(), [], faces.tolist())
    shape.materials.append(made)
    holder = bpy.data.objects.new(name, shape)
    bpy.context.collection.objects.link(holder)
    return holder


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
started = time.time()

stone = paint.material('rock', paint.rock)
mesh('near land', *land.grid(-460, 480, 170, 820, 1.6), stone)
mesh('far land', *land.grid(-1000, 1100, 1150, 2050, 9), stone)
far = 30000
mesh('sea', np.array([[-far, -50, 0], [far, -50, 0], [far, far, 0], [-far, far, 0]]), np.array([[0, 1, 2, 3]]), paint.material('sea', paint.sea))

for name in ('town', 'foreground'):
    __import__(name).build()

sky.heavens()
for (azimuth, above), strength, colour, size in hours.NOW['lights']:
    sky.sunlight(azimuth, above, strength, colour, size)

camera = bpy.data.cameras.new('camera')
camera.lens_unit, camera.angle = 'FOV', 0.96
camera.shift_y = (HORIZON - HEIGHT / 2) / WIDTH
camera.clip_end = 60000
holder = bpy.data.objects.new('camera', camera)
holder.location, holder.rotation_euler = (0, 0, 13), (np.pi / 2, 0, 0)
scene.collection.objects.link(holder)
scene.camera = holder

scene.render.engine = 'CYCLES'
scene.cycles.samples, scene.cycles.use_denoising = samples, True
scene.cycles.max_bounces, scene.cycles.diffuse_bounces, scene.cycles.glossy_bounces = 5, 2, 3
scene.cycles.sample_clamp_indirect, scene.cycles.sample_clamp_direct = 4, 12
scene.render.resolution_x, scene.render.resolution_y = width, round(width * HEIGHT / WIDTH)
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Punchy'
scene.view_settings.exposure = hours.NOW['exposure']
if crop:
    scene.render.use_border = scene.render.use_crop_to_border = True
    scene.render.border_min_x, scene.render.border_max_x, scene.render.border_min_y, scene.render.border_max_y = crop
scene.render.filepath = out
print('built', round(time.time() - started, 1))
bpy.ops.render.render(write_still=True)
print('done', round(time.time() - started, 1))
