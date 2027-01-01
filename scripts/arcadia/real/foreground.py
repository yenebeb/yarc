"""What is close by: the terrace, Captain on its edge, and the ship leaving."""
import math
import bpy
import numpy as np
from hours import NOW
import paint
from mason import Mason, ring

LEVEL = 11.35
SEAT = (3.55, 12.0)
EDGE = (0.35, 0.937)


def holder_of(name, data, parent=None):
    holder = bpy.data.objects.new(name, data)
    holder.parent = parent
    bpy.context.collection.objects.link(holder)
    return holder


def soft(name, points, faces, made, parent, subdivide=2, thick=0.0):
    shape = bpy.data.meshes.new(name)
    shape.from_pydata([tuple(map(float, point)) for point in points], [], faces)
    shape.materials.append(made)
    shape.polygons.foreach_set('use_smooth', [True] * len(shape.polygons))
    holder = holder_of(name, shape, parent)
    if thick:
        holder.modifiers.new('thickness', 'SOLIDIFY').thickness = thick
    if subdivide:
        rounder = holder.modifiers.new('round', 'SUBSURF')
        rounder.levels = rounder.render_levels = subdivide
    return holder


def sheet(rows):
    """Faces of a grid of points, row by row."""
    columns = len(rows[0])
    faces = [(row * columns + column, row * columns + column + 1, (row + 1) * columns + column + 1, (row + 1) * columns + column) for row in range(len(rows) - 1) for column in range(columns - 1)]
    return [point for row in rows for point in row], faces


def lathe(name, profile, made, parent, place=(0, 0, 0), stretch=(1, 1), sides=32):
    rows = [[(place[0] + reach * stretch[0] * math.cos(turn), place[1] + reach * stretch[1] * math.sin(turn), place[2] + up) for turn in np.linspace(0, 2 * math.pi, sides + 1)] for reach, up in profile]
    points, faces = sheet(rows)
    holder = soft(name, points, faces, made, parent, 1)
    welded = holder.modifiers.new('weld', 'WELD')
    holder.modifiers.move(len(holder.modifiers) - 1, 0)
    welded.merge_threshold = 0.0005
    return holder


def cord(name, places, thick, made, parent):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.resolution_u, curve.use_fill_caps = '3D', 1.0, 6, 16, True
    line = curve.splines.new('NURBS')
    line.points.add(len(places) - 1)
    line.use_endpoint_u, line.order_u = True, 3
    widths = thick if isinstance(thick, (list, tuple)) else [thick] * len(places)
    for point, place, width in zip(line.points, places, widths):
        point.co, point.radius = (*place, 1), width
    curve.materials.append(made)
    return holder_of(name, curve, parent)


def ball(name, place, size, made, parent):
    return lathe(name, [(math.sin(turn), -math.cos(turn) * size[2]) for turn in np.linspace(0, math.pi, 13)], made, parent, place, size[:2])


def cloth(colour, sheen):
    def build(nodes):
        where = nodes.add('ShaderNodeTexCoord').outputs['Object']
        fuzz = nodes.noise(70, 4, where=where)
        folds = nodes.noise(5, 3, where=where)
        worn = nodes.mix(nodes.noise(9, 6, where=where), tuple(0.72 * channel for channel in colour), colour)
        relief = nodes.math('ADD', nodes.math('MULTIPLY', fuzz, 0.14), folds)
        return paint.surface(nodes, worn, 0.9, relief, 0.55, 0.05, Sheen_Weight=0.5, Sheen_Tint=(*sheen, 1), Sheen_Roughness=0.4)
    return build


def leather(nodes):
    where = nodes.add('ShaderNodeTexCoord').outputs['Object']
    grain = nodes.noise(45, 5, where=where)
    return paint.surface(nodes, nodes.mix(grain, (0.008, 0.010, 0.022), (0.022, 0.028, 0.055)), 0.42, grain, 0.35, 0.01)


def captain():
    whole = holder_of('Captain', None)
    whole.location = (SEAT[0] + 0.1, SEAT[1], LEVEL)
    whole.rotation_euler = (0, 0, math.atan2(0.50, -0.86))
    purple = paint.material('coat', cloth((0.17, 0.055, 0.40), (0.75, 0.5, 1.0)))
    red = paint.material('scarf', cloth((0.72, 0.045, 0.025), (1.0, 0.5, 0.4)))
    black = paint.material('leather', leather)
    trim = paint.material('trim', paint.gilt)

    lathe('body', [(0.0, 0.0), (0.36, 0.0), (0.47, 0.07), (0.505, 0.2), (0.49, 0.38), (0.45, 0.56), (0.40, 0.72), (0.35, 0.86), (0.0, 0.94)], purple, whole, (-0.06, 0, 0), (1, 0.92))
    for side in (-1, 1):
        cord('sleeve', [(-0.06, 0.34 * side, 0.68), (0.02, 0.52 * side, 0.52), (0.10, 0.54 * side, 0.27), (0.34, 0.42 * side, 0.22)], [0.13, 0.15, 0.135, 0.115], purple, whole)
        cord('cuff', [(0.27, 0.455 * side, 0.225), (0.37, 0.40 * side, 0.225)], 0.135, black, whole)
        cord('cuff trim', [(0.305, 0.437 * side, 0.225), (0.33, 0.423 * side, 0.225)], 0.143, trim, whole)
        ball('hand', (0.47, 0.335 * side, 0.235), (0.105, 0.085, 0.07), purple, whole)
        knee = 0.07 if side > 0 else 0.0
        cord('leg', [(0.12, 0.21 * side, 0.13), (0.45, 0.22 * side, 0.18 + knee), (0.69 + knee, 0.22 * side, 0.12 + knee), (0.69 + knee, 0.22 * side, -0.24)], [0.17, 0.16, 0.145, 0.125], purple, whole)
        cord('boot', [(0.69 + knee, 0.22 * side, -0.13), (0.695 + knee, 0.22 * side, -0.34), (0.70 + knee, 0.22 * side, -0.47)], [0.15, 0.14, 0.145], black, whole)
        cord('boot trim', [(0.69 + knee, 0.22 * side, -0.125), (0.69 + knee, 0.22 * side, -0.165)], 0.16, trim, whole)
        ball('toe', (0.84 + knee, 0.22 * side, -0.42), (0.19, 0.125, 0.10), black, whole)
        cord('sole', [(0.58 + knee, 0.22 * side, -0.505), (0.97 + knee, 0.22 * side, -0.505)], 0.045, black, whole)

    turns = np.linspace(0, 2 * math.pi, 41)
    for lift, reach, thick in ((0.80, 0.395, 0.055), (0.875, 0.375, 0.05)):
        cord('scarf', [(-0.06 + reach * math.cos(turn), reach * 0.92 * math.sin(turn), lift - 0.04 * math.cos(turn)) for turn in turns], thick, red, whole)
    ball('knot', (-0.47, 0.02, 0.86), (0.085, 0.09, 0.085), red, whole)
    for drop, aside, length in ((0.03, 0.07, 0.62), (-0.34, -0.05, 0.48)):
        rows = []
        for share in np.linspace(0, 1, 12):
            wave = 0.05 * math.sin(share * 8 + aside * 30) * share
            centre = (-0.5 - length * share, 0.02 + aside * (1 + 2 * share) + wave, 0.86 + drop * share ** 0.8 + 0.07 * math.sin(share * 6.5))
            half = 0.045 + 0.085 * share
            rows.append([(centre[0], centre[1] + 0.02 * edge, centre[2] + half * edge + 0.03 * math.sin(share * 9 + edge)) for edge in (-1, -0.5, 0, 0.5, 1)])
        points, faces = sheet(rows)
        soft('scarf end', points, faces, red, whole, 2, 0.014)

    lathe('crown', [(0.43, 0.0), (0.43, 0.14), (0.38, 0.33), (0.25, 0.47), (0.0, 0.52)], black, whole, (-0.05, 0, 0.90), (1, 0.84))
    spread = np.linspace(-1, 1, 33)
    rise = lambda along: 0.20 + 0.50 * math.exp(-(along / 0.40) ** 2) + 0.30 * abs(along) ** 4
    for side in (-1, 1):
        belly = [math.sqrt(max(0, 1 - along ** 2)) for along in spread]
        rows = []
        for share in np.linspace(0, 1, 9):
            rows.append([(-0.05 + along * (0.52 + 0.24 * share ** 0.8), side * (wide * (0.40 + 0.09 * math.sin(share * math.pi) - 0.08 * share) + 0.006), 0.885 + 0.05 * along ** 2 + rise(along) * share) for along, wide in zip(spread, belly)])
        points, faces = sheet(rows)
        soft('brim', points, faces, black, whole, 1, 0.022)
        cord('hat trim', rows[-1], 0.034, trim, whole)


def terrace():
    floor, rail, lamp = Mason(), Mason(), Mason()
    near, far = [(SEAT[0] + EDGE[0] * step, SEAT[1] + EDGE[1] * step) for step in (-14, 4.6)]
    end = (46, 27)
    floor.slab([near, (60, near[1]), end, far], -6, LEVEL - 0.16)
    floor.slab([(near[0] - 0.14, near[1]), (60, near[1]), (46, 27.2), (far[0] - 0.14, far[1] + 0.14)], LEVEL - 0.2, LEVEL)
    along = np.array(end, float) - far
    length = np.linalg.norm(along)
    along /= length
    inward = np.array([along[1], -along[0]])
    place = lambda distance: tuple(np.array(far) + along * (distance + 1.9) + inward * 0.45)
    rail.beam(place(0), place(30), LEVEL, LEVEL + 0.16, 0.2, 0.2)
    rail.beam(place(0), place(30), LEVEL + 0.92, LEVEL + 1.10, 0.23, 0.23)
    profile = [(0.085, 0.16), (0.085, 0.22), (0.05, 0.26), (0.10, 0.42), (0.085, 0.54), (0.045, 0.72), (0.08, 0.80), (0.085, 0.92)]
    for number in range(90):
        if number % 9:
            rail.turned(place(number * 0.33), [(reach, LEVEL + up) for reach, up in profile], 12)
        else:
            rail.slab(ring(place(number * 0.33), 0.36, 4, math.atan2(along[1], along[0]) + math.pi / 4), LEVEL, LEVEL + 1.16)
            rail.turned(place(number * 0.33), [(0.27, LEVEL + 1.16), (0.27, LEVEL + 1.22), (0.12, LEVEL + 1.27), (0.12, LEVEL + 1.33)], 40)
            (rail if number else lamp).turned(place(number * 0.33), [(0.235 * math.sin(turn), LEVEL + 1.53 - 0.235 * math.cos(turn)) for turn in np.linspace(0.05, math.pi - 0.01, 24)], 40)

    def paving(nodes):
        where = nodes.add('ShaderNodeNewGeometry').outputs['Position']
        parts = nodes.add('ShaderNodeSeparateXYZ', {0: where})
        turned = nodes.add('ShaderNodeMapping', {'Vector': where, 'Rotation': (0, 0, 0.36)})
        flags = nodes.add('ShaderNodeTexBrick', {'Vector': turned, 'Color1': (0.50, 0.41, 0.32), 'Color2': (0.38, 0.31, 0.245), 'Mortar': (0.10, 0.085, 0.06), 'Scale': 1.0, 'Mortar Size': 0.014, 'Mortar Smooth': 0.3, 'Brick Width': 1.25, 'Row Height': 0.72})
        stains = nodes.ramp(nodes.noise(1.1, 11, roughness=0.72), (0.32, 0.30), (0.62, 1.0))
        pits = nodes.noise(16, 9, roughness=0.75)
        relief = nodes.math('ADD', nodes.math('MULTIPLY', flags.outputs[1], -0.9), nodes.math('MULTIPLY', pits, 0.55))
        return paint.surface(nodes, nodes.mix(0.9, flags, stains, 'MULTIPLY'), nodes.ramp(pits, (0.3, 0.45), (0.7, 0.9)), relief, 0.9, 0.035)

    def carved(nodes):
        stains = nodes.ramp(nodes.noise(2.2, 11, roughness=0.72), (0.34, (0.16, 0.125, 0.09)), (0.62, (0.52, 0.44, 0.35)))
        pits = nodes.noise(28, 9, roughness=0.75)
        return paint.surface(nodes, stains, 0.85, pits, 0.8, 0.02)

    def globe(nodes):
        glass = paint.surface(nodes, (0.9, 0.85, 0.75), 0.25)
        return nodes.add('ShaderNodeAddShader', {0: glass, 1: nodes.add('ShaderNodeEmission', {'Color': (1.0, 0.55, 0.20), 'Strength': NOW['lamps'] * 1.3})})

    if NOW['lamps']:
        flame = bpy.data.lights.new('lamp', 'POINT')
        flame.energy, flame.color, flame.shadow_soft_size = 190, (1.0, 0.52, 0.20), 0.25
        holder_of('lamp', flame).location = (*place(-0.25), LEVEL + 2.0)
    lamp.build('globe', paint.material('globe', globe), smooth=True)
    floor.build('terrace', paint.material('paving', paving))
    rail.build('railing', paint.material('carved stone', carved), smooth=False)


def ship():
    whole = holder_of('ship', None)
    whole.location, whole.rotation_euler, whole.scale = (-7.5, 215, 0), (0.02, math.radians(-3), math.radians(72)), (1.05, 1.05, 1.05)
    wood, cloth_made, gold = paint.material('timber', paint.timber), paint.material('sailcloth', paint.sailcloth), paint.material('ship trim', paint.gilt)
    stations = np.linspace(-1, 1, 21)
    beam = lambda along: 2.7 * max(0.0, 1 - abs(along) ** 2.6) ** 0.8 + 0.04
    sheer = lambda along: 1.7 + 3.0 * abs(along) ** 2.6 + (0.5 if along < -0.5 else 0)
    rows = [[(along * 11 * (0.8 + 0.2 * up), side * beam(along) * (up ** 0.55), -1.0 + 0.7 * along ** 4 + (sheer(along) + 1.0 - 0.7 * along ** 4) * up) for along in stations] for side, heights in ((-1, np.linspace(1, 0, 8)), (1, np.linspace(0, 1, 8)[1:])) for up in heights]
    points, faces = sheet(rows)
    soft('hull', points, faces, wood, whole, 1, 0.15)
    points, faces = sheet([[(along * 9.6, side * beam(along) * 0.9, 1.1) for along in stations] for side in (-1, 1)])
    soft('deck', points, faces, wood, whole, 0)
    for row in (rows[0], rows[-1]):
        cord('rail', row, 0.11, gold, whole)
    for foot, high, size in ((2.2, 19, 1.0), (-5.6, 14, 0.72)):
        cord('mast', [(foot, 0, 0.5), (foot + 0.3, 0, high)], [0.2, 0.08], wood, whole)
        low, top, tack = np.array((foot + 6.8 * size, -0.6, 4.2)), np.array((foot - 5.6 * size, 0.6, high + 2.4)), np.array((foot - 6.6 * size, 2.6, 3.4))
        bow = lambda share: low + (top - low) * share + np.array((0.5, 0, 1.0)) * math.sin(share * math.pi) * 1.1 * size
        rows = []
        for share in np.linspace(0, 1, 15):
            foot_place = low + (tack - low) * share
            rows.append([bow(share) * (1 - down) + foot_place * down + np.array((0.4, 2.3 * size, 0)) * math.sin(down * math.pi * 0.9) * math.sin(share * math.pi * 0.85 + 0.25) for down in np.linspace(0, 1, 13)])
        points, faces = sheet(rows)
        soft('sail', points, faces, cloth_made, whole, 1)
        cord('yard', [bow(share) for share in np.linspace(-0.05, 1.06, 9)], 0.11, wood, whole)


def build():
    terrace()
    captain()
    if NOW['ship']:
        ship()
