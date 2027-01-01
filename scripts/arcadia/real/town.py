"""The harbour city: terraces on arcades, lamp towers with copper roofs, a causeway to the gate."""
import math
import numpy as np
import land
import paint
from mason import Mason, across, ring
from trees import plant

random = np.random.default_rng(21)
stone, roofs, gold, dark, light = (Mason() for _ in range(5))
ground = lambda x, y: float(land.height(np.array([x]), np.array([y]))[0])


def moved(line, distance):
    """The line, each corner moved to its right by `distance`."""
    shifted = []
    for index, corner in enumerate(line):
        sides = [across(one, other) for one, other in zip(line[max(0, index - 1):index + 1], line[max(1, index):index + 2])]
        side = np.mean(sides, 0) if sides else (0, 0)
        shifted.append((corner[0] - side[0] * distance, corner[1] - side[1] * distance))
    return shifted


def railing(start, end, level):
    stone.beam(start, end, level + 0.95, level + 1.2, 0.2, 0.2)
    count = max(2, int(math.dist(start, end) / 1.1))
    for number in range(count + 1):
        share = number / count
        place = (start[0] + (end[0] - start[0]) * share, start[1] + (end[1] - start[1]) * share)
        post = number % 8 == 0
        stone.slab(ring(place, 0.38 if post else 0.15, 4, math.pi / 4), level, level + (1.5 if post else 0.95))


def terrace(line, low, high, pitch=9, deep=70, lit=0.25, arches=True, opening=0.62):
    """A level of the city: its front stands on the line, the city lies to the right of it."""
    behind = moved(line, deep)
    stone.slab(moved(line, 5 if arches else 0) + behind[::-1], low - 14, high - 0.02)
    for start, end in zip(line, line[1:]):
        if arches:
            stone.beam(start, end, low - 14, low, 0.5, 6)
            for x, y in stone.arcade(start, end, low, high - 1.2, pitch, opening):
                if random.random() < lit:
                    side = across(start, end)
                    light.slab(ring((x - side[0] * 4.3, y - side[1] * 4.3), 0.5), low + 2.5, low + 4)
        stone.beam(start, end, high - 1.2, high, 0.7, 6)
        stone.beam(start, end, high - 1.7, high - 1.2, 0.35, 5)
        railing(start, end, high)


def tower(x, y, foot, top, reach, lantern=True):
    place = (x, y)
    shaft = top - reach * 3.1
    stone.turned(place, [(reach * 1.18, foot - 40), (reach * 1.18, foot + reach), (reach, foot + reach * 1.3), (reach * 0.9, shaft)], 8, math.pi / 8)
    for share in (0.36, 0.68, 1.0):
        level = foot + (shaft - foot) * share
        stone.turned(place, [(reach * 0.9, level - 0.8), (reach * 1.12, level - 0.2), (reach * 1.12, level + 0.25), (reach * 0.86, level + 0.3)], 8, math.pi / 8)
    for share in (0.2, 0.52, 0.84):
        level = foot + (shaft - foot) * share
        for side in range(8):
            angle = math.pi * side / 4
            centre = (x + math.cos(angle) * reach * 0.9, y + math.sin(angle) * reach * 0.9)
            (light if random.random() < 0.18 else dark).slab(ring(centre, reach * 0.13, 4, angle + math.pi / 4), level, level + reach * 0.75)
    corners = ring(place, reach * 0.92)
    if lantern:
        for start, end in zip(corners, corners[1:] + corners[:1]):
            stone.arcade(end, start, shaft + 0.3, shaft + reach * 1.9, 99, 0.62, reach * 0.12, sill=0.14, crown=0.9)
        light.turned(place, [(reach * 0.3 * math.sin(turn), shaft + reach * (0.85 - 0.38 * math.cos(turn))) for turn in np.linspace(0.05, math.pi - 0.01, 14)], 20)
    eave = shaft + reach * 1.9
    stone.turned(place, [(reach * 0.9, eave - 0.2), (reach * 1.2, eave + reach * 0.12), (reach * 1.2, eave + reach * 0.2), (0.1, eave + reach * 0.2)], 8, math.pi / 8)
    bell = [(1.12, 0.2), (1.0, 0.42), (0.86, 0.72), (0.66, 1.06), (0.42, 1.36), (0.22, 1.66), (0.1, 2.05), (0.05, 2.5)]
    roofs.turned(place, [(reach * out, eave + reach * up) for out, up in bell], 16)
    gold.turned(place, [(0.02, eave + reach * 2.4), (reach * 0.1, eave + reach * 2.55), (reach * 0.03, eave + reach * 2.7), (0.01, eave + reach * 3.3)], 8)


def hall(x, y, foot, wide, deep, high, turn=0.0, dome=True, storeys=1):
    along = (math.cos(turn), math.sin(turn))
    corner = lambda right, far: (x + along[0] * right - along[1] * far, y + along[1] * right + along[0] * far)
    outline = [corner(-wide / 2, -deep / 2), corner(wide / 2, -deep / 2), corner(wide / 2, deep / 2), corner(-wide / 2, deep / 2)]
    stone.slab(outline, foot - 30, foot + 0.5)
    inner = [corner(right * (wide / 2 - 1.4), far * (deep / 2 - 1.4)) for right, far in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    dark.slab(inner, foot, foot + high - 0.5)
    for storey in range(storeys):
        low, top = foot + high * storey / storeys, foot + high * (storey + 1) / storeys
        for start, end in zip(outline, outline[1:] + outline[:1]):
            for window_x, window_y in stone.arcade(end, start, low, top, 5.2, 0.42, 1.0, sill=0.22, crown=0.78):
                if random.random() < 0.3:
                    side = across(end, start)
                    light.slab(ring((window_x - side[0] * 1.1, window_y - side[1] * 1.1), 0.9, 4, turn + math.pi / 4), low + high / storeys * 0.3, low + high / storeys * 0.62)
            stone.beam(end, start, top - 0.5, top + 0.1, 0.45, 1)
    top = foot + high
    stone.slab(outline, top - 0.4, top)
    reach = min(wide, deep) * 0.38
    if dome:
        stone.turned((x, y), [(reach, top), (reach, top + reach * 0.5), (reach * 1.08, top + reach * 0.55), (reach * 1.08, top + reach * 0.65), (0, top + reach * 0.65)], 24)
        roofs.turned((x, y), [(reach * math.cos(angle), top + reach * (0.65 + 1.02 * math.sin(angle))) for angle in np.linspace(0, math.pi / 2 - 0.06, 14)], 32)
        gold.turned((x, y), [(reach * 0.1, top + reach * 1.62), (reach * 0.12, top + reach * 1.8), (0.02, top + reach * 2.3)], 10)
    else:
        ridge = [corner(-wide / 2, 0), corner(wide / 2, 0)]
        for start, end in ((outline[0], outline[1]), (outline[2], outline[3])):
            one, other = (ridge if start == outline[0] else ridge[::-1])
            roofs.face((*start, top), (*end, top), (*other, top + deep * 0.3), (*one, top + deep * 0.3))
        for start, end, peak in ((outline[1], outline[2], ridge[1]), (outline[3], outline[0], ridge[0])):
            stone.face((*start, top), (*end, top), (*peak, top + deep * 0.3))


RIGHT_QUAY = [(104, 170), (99, 238), (116, 318), (121, 410), (140, 500)]
LEFT_QUAY = [(-152, 455), (-116, 330), (-104, 262), (-116, 170)]


def right_city():
    terrace(RIGHT_QUAY, 2.5, 17, 11, 210, 0.4)
    second = moved(RIGHT_QUAY, 20)
    terrace(second, 17, 31, 7, 180, 0.3)
    third = moved(RIGHT_QUAY, 44)
    terrace(third, 31, 42, 9, 150, arches=False)
    fourth = moved(RIGHT_QUAY, 62)
    terrace(fourth, 42, 57, 8, 120, 0.3)
    tower(99, 240, 2, 47, 4.6)
    tower(123, 408, 2, 46, 4.4)
    tower(142, 500, 2, 40, 4.0)
    tower(149, 305, 31, 104, 6.4)
    tower(171, 400, 42, 108, 6.0)
    hall(196, 330, 57, 42, 36, 20, 1.45, storeys=2)
    hall(148, 352, 31, 24, 15, 11, 1.5, dome=False)
    hall(168, 452, 31, 22, 14, 11, 1.4, dome=False)
    hall(143, 262, 31, 18, 15, 12, 1.4)
    hall(185, 420, 57, 24, 18, 14, 1.4)


def left_city():
    terrace(LEFT_QUAY, 2.5, 19, 11, 150, 0.35)
    terrace(moved(LEFT_QUAY, 24), 19, 34, 8, 120, 0.3)
    terrace(moved(LEFT_QUAY, 46), 34, 47, 8, 95, arches=False)
    tower(-117, 330, 2, 55, 5.0)
    tower(-150, 300, 34, 102, 6.4)
    hall(-142, 268, 34, 24, 18, 14, 1.7)
    hall(-172, 345, 47, 30, 22, 16, 1.7, storeys=2)


def causeway():
    start, end = (-117, 335), (-84, 500)
    stone.arcade(start, end, -3, 23, 16.5, 0.72, 8, crown=0.86)
    stone.beam(start, end, 22.9, 24.2, 0.8, 8.8)
    railing(start, end, 24.2)
    tower(-85, 503, 0, 50, 4.2)


def gate():
    for x, y, tall, reach in ((-96, 545, 62, 8.5), (-128, 530, 36, 5.5), (-70, 556, 26, 4.2), (88, 590, 52, 7.0), (116, 585, 28, 4.6)):
        level = ground(x, y)
        tower(x, y, level - 3, level + tall, reach)
    level = ground(-112, 550)
    hall(-112, 548, level - 4, 26, 18, 16, 0.2)
    level = ground(102, 592)
    hall(103, 592, level - 4, 20, 16, 13, -0.2)
    tower(-27, 560, -1, 22, 2.6)
    tower(44, 560, -1, 20, 2.4)


def build():
    right_city()
    left_city()
    causeway()
    gate()
    stone.build('stonework', paint.material('masonry', paint.masonry))
    roofs.build('roofs', paint.material('copper', paint.copper), smooth=True)
    gold.build('finials', paint.material('gilt', paint.gilt), smooth=True)
    dark.build('inside', paint.material('gloom', paint.gloom))
    light.build('lamps', paint.material('lamplight', paint.lamplight))
    plant(RIGHT_QUAY, LEFT_QUAY, moved, ground)
