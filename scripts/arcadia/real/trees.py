"""Trees made of small leaves, and where they grow."""
import math
import bpy
import numpy as np
import land
import paint

random = np.random.default_rng(5)


def leafy(name, clumps, leaves, size, material, trunk, trunk_material):
    """clumps: centre x, y, z, reach sideways, reach upwards. Leaves lie in the outer shell of each clump."""
    clumps = np.array(clumps)
    share = clumps[:, 3] ** 2 / (clumps[:, 3] ** 2).sum()
    chosen = clumps[random.choice(len(clumps), leaves, p=share)]
    direction = random.normal(size=(leaves, 3))
    direction /= np.linalg.norm(direction, axis=1, keepdims=True)
    depth = random.uniform(0.55, 1.0, (leaves, 1)) ** 0.5
    centre = chosen[:, :3] + direction * depth * chosen[:, [3, 3, 4]]
    along = random.normal(size=(leaves, 3))
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    beside = np.cross(along, direction)
    beside /= np.linalg.norm(beside, axis=1, keepdims=True) + 1e-6
    scale = size * random.uniform(0.6, 1.3, (leaves, 1))
    corners = np.stack([centre - along * scale, centre + beside * scale * 0.45, centre + along * scale, centre - beside * scale * 0.45], 1).reshape(-1, 3)
    faces = np.arange(leaves * 4).reshape(-1, 4)
    points, sides = corners.tolist(), faces.tolist()
    for start, end, thick, thin in trunk:
        first = len(points)
        for place, reach in ((start, thick), (end, thin)):
            points += [(place[0] + reach * math.cos(math.pi * side / 4), place[1] + reach * math.sin(math.pi * side / 4), place[2]) for side in range(8)]
        sides += [[first + side, first + (side + 1) % 8, first + 8 + (side + 1) % 8, first + 8 + side] for side in range(8)]
    shape = bpy.data.meshes.new(name)
    shape.from_pydata(points, [], sides)
    shape.materials.append(material)
    shape.materials.append(trunk_material)
    shape.polygons.foreach_set('material_index', [0] * leaves + [1] * (len(sides) - leaves))
    return shape


def kinds():
    wood = paint.material('bark', paint.bark)
    green = paint.material('broadleaf', paint.leaves((0.03, 0.055, 0.012), (0.11, 0.13, 0.03)))
    dusk_green = paint.material('cypress', paint.leaves((0.012, 0.03, 0.012), (0.035, 0.06, 0.02)))
    shapes = {'broad': [], 'cypress': [], 'pine': []}
    for number in range(4):
        clumps = [(*random.normal(0, 1.7, 2), random.uniform(3.2, 6.6), random.uniform(1.2, 2.3), random.uniform(0.9, 1.7)) for _clump in range(13)]
        shapes['broad'].append(leafy(f'broad{number}', clumps, 5200, 0.3, green, [((0, 0, -3), (0.2, 0, 4.5), 0.35, 0.16)], wood))
        slim = [(*random.normal(0, 0.1, 2), 1 + up * 0.95, 0.95 * math.sin(math.pi * min(1, (up + 1.5) / 11.5)) ** 0.7 + 0.12, 0.95) for up in range(11)]
        shapes['cypress'].append(leafy(f'cypress{number}', slim, 4200, 0.2, dusk_green, [((0, 0, -3), (0, 0, 3), 0.2, 0.12)], wood))
        flat = [(4.2 * math.sqrt(random.random()) * math.cos(turn), 4.2 * math.sqrt(random.random()) * math.sin(turn), random.uniform(8.1, 9.3), random.uniform(1.3, 2.0), random.uniform(0.5, 0.9)) for turn in random.uniform(0, 2 * math.pi, 15)]
        limbs = [((0, 0, -3), (0.5, 0.2, 5.5), 0.34, 0.24)] + [((0.5, 0.2, 5.5), (place[0] * 0.8, place[1] * 0.8, place[2]), 0.17, 0.05) for place in flat[:7]]
        shapes['pine'].append(leafy(f'pine{number}', flat, 7000, 0.26, green, limbs, wood))
    return shapes


def put(shapes, x, y, z, size):
    holder = bpy.data.objects.new('tree', shapes[random.integers(len(shapes))])
    holder.location, holder.rotation_euler = (x, y, z), (0, 0, random.uniform(0, 6.3))
    holder.scale = (size, size, size * random.uniform(0.9, 1.15))
    bpy.context.collection.objects.link(holder)


def wild(shapes):
    x, y = random.uniform(-420, 440, 42000), random.uniform(180, 760, 42000)
    level = land.height(x, y)
    slope = np.hypot(land.height(x + 2, y) - level, land.height(x, y + 2) - level) / 2
    grows = land.layered(x / 50, y / 50, 4) + random.uniform(-0.12, 0.12, x.size)
    for place in np.flatnonzero((level > 4) & (slope < 0.95) & (grows > 0.44) & (np.abs(x) < y * 0.62))[:5200]:
        kind = 'broad' if random.random() < 0.8 else 'cypress' if random.random() < 0.5 else 'pine'
        put(shapes[kind], x[place], y[place], level[place] - 0.4, random.uniform(0.55, 1.25))


def plant(right_quay, left_quay, moved, _ground):
    shapes = kinds()
    wild(shapes)
    for quay, rows in ((right_quay, ((24.5, 31), (49, 42), (69, 57))), (left_quay, ((28, 34), (51, 47)))):
        for distance, level in rows:
            line = moved(quay, distance)
            for start, end in zip(line, line[1:]):
                for share in random.uniform(0.02, 0.98, int(math.dist(start, end) / 11)):
                    place = [start[axis] + (end[axis] - start[axis]) * share for axis in (0, 1)]
                    kind = random.choice(['cypress', 'cypress', 'pine', 'broad'])
                    put(shapes[kind], place[0] + random.uniform(-2, 2), place[1], level, random.uniform(0.7, 1.15))
