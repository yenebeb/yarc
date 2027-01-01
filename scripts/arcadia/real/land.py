"""The rock of Arcadia as one height field. All lengths are metres; the camera stands at the origin and looks along +y."""
import numpy as np

random = np.random.default_rng(7)
LATTICE = random.random((256, 256))


def value_noise(across, along):
    left, near = np.floor(across).astype(int), np.floor(along).astype(int)
    right_share, far_share = across - left, along - near
    right_share = right_share ** 3 * (right_share * (right_share * 6 - 15) + 10)
    far_share = far_share ** 3 * (far_share * (far_share * 6 - 15) + 10)
    corner = lambda column, row: LATTICE[(left + column) % 256, (near + row) % 256]
    front = corner(0, 0) * (1 - right_share) + corner(1, 0) * right_share
    back = corner(0, 1) * (1 - right_share) + corner(1, 1) * right_share
    return front * (1 - far_share) + back * far_share


def layered(across, along, octaves=5, ridged=False):
    total, strength, weight = 0, 0.5, 0
    for octave in range(octaves):
        layer = value_noise(across * 2 ** octave + 17.3 * octave, along * 2 ** octave + 9.1 * octave)
        total = total + strength * (1 - np.abs(2 * layer - 1) if ridged else layer)
        weight += strength
        strength *= 0.5
    return total / weight


def smooth(value, start, end):
    share = np.clip((value - start) / (end - start), 0, 1)
    return share * share * (3 - 2 * share)


# centre x, centre y, half width, half depth, height, how sheer (0 to 1)
MASSES = [
    (-118, 575, 62, 92, 132, 0.60),
    (-78, 556, 40, 50, 92, 0.62),
    (-50, 575, 24, 40, 46, 0.55),
    (-150, 540, 44, 44, 66, 0.55),
    (-182, 590, 40, 60, 40, 0.4),
    (100, 612, 46, 78, 96, 0.60),
    (70, 592, 30, 42, 60, 0.60),
    (50, 600, 18, 30, 26, 0.5),
    (140, 590, 40, 46, 44, 0.45),
    (-265, 330, 105, 170, 74, 0.55),
    (-330, 480, 150, 200, 165, 0.35),
    (262, 330, 140, 150, 62, 0.45),
    (330, 430, 170, 190, 150, 0.35),
    (-520, 1500, 330, 300, 190, 0.2),
    (560, 1700, 380, 300, 230, 0.2),
]


def height(across, along):
    bend_x = (layered(across / 46, along / 46, 5) - 0.5) * 46
    bend_y = (layered(across / 46 + 40, along / 46 + 7, 5) - 0.5) * 46
    ridges = layered(across / 60, along / 60, 6, ridged=True)
    gullies = layered((across + bend_x) / 15, (along + bend_y) / 15, 4, ridged=True)
    ground = np.full(np.shape(across), -14.0)
    for centre_x, centre_y, half_width, half_depth, top, sheer in MASSES:
        reach = np.hypot((across + bend_x - centre_x) / half_width, (along + bend_y - centre_y) / half_depth) + 0.30 * (0.62 - gullies)
        cliff = 1 - smooth(reach, sheer, 1.02)
        crown = 1 - 0.45 * np.clip(reach, 0, 1) ** 2
        ground = np.maximum(ground, -14 + (top + 14) * cliff * crown * (0.72 + 0.5 * ridges * (0.4 + reach.clip(0, 1))))
    ledge = 9.0
    level = ground + 5 * (layered(across / 30, along / 30, 3) - 0.5)
    stepped = ledge * (np.floor(level / ledge) + smooth(level / ledge % 1, 0.55, 0.95))
    on_land = smooth(ground, 0, 12)
    return ground + (stepped - level) * 0.55 * on_land + (layered(across / 7, along / 7, 4) - 0.5) * 5 * on_land


def grid(from_x, to_x, from_y, to_y, step):
    columns, rows = np.arange(from_x, to_x, step), np.arange(from_y, to_y, step)
    across, along = np.meshgrid(columns, rows)
    points = np.stack([across, along, height(across, along)], -1).reshape(-1, 3)
    index = np.arange(points.shape[0]).reshape(len(rows), len(columns))
    faces = np.stack([index[:-1, :-1], index[:-1, 1:], index[1:, 1:], index[1:, :-1]], -1).reshape(-1, 4)
    above_water = points[faces][:, :, 2].max(1) > -3
    return points, faces[above_water]
