"""Collects stonework, one mesh per material. Places are (x, y) in metres, heights are z."""
import math
import bpy
import numpy as np


class Mason:
    def __init__(self):
        self.points, self.faces = [], []

    def face(self, *corners):
        first = len(self.points)
        self.points += [tuple(map(float, corner)) for corner in corners]
        self.faces.append(tuple(range(first, first + len(corners))))

    def slab(self, outline, low, high):
        self.face(*[(x, y, high) for x, y in outline])
        for (from_x, from_y), (to_x, to_y) in zip(outline, outline[1:] + outline[:1]):
            self.face((from_x, from_y, low), (to_x, to_y, low), (to_x, to_y, high), (from_x, from_y, high))

    def beam(self, start, end, low, high, front, back):
        """A straight block along start-end, reaching `front` to its left side and `back` to its right."""
        side = across(start, end)
        corner = lambda place, reach: (place[0] + side[0] * reach, place[1] + side[1] * reach)
        outline = [corner(start, front), corner(start, -back), corner(end, -back), corner(end, front)]
        self.slab(outline, low, high)
        self.face(*[(x, y, low) for x, y in outline])

    def turned(self, place, profile, sides=24, turn=0.0):
        rings = [[(place[0] + reach * math.cos(angle), place[1] + reach * math.sin(angle), up)
                  for angle in (turn + 2 * math.pi * side / sides for side in range(sides))] for reach, up in profile]
        for lower, upper in zip(rings, rings[1:]):
            for side in range(sides):
                after = (side + 1) % sides
                self.face(lower[side], lower[after], upper[after], upper[side])

    def arcade(self, start, end, low, high, pitch, opening=0.66, thick=1.6, sill=0.0, crown=0.84):
        """A wall with round arches from start to end; the openings show its thickness."""
        length = math.dist(start, end)
        bays = max(1, round(length / pitch))
        along = ((end[0] - start[0]) / length, (end[1] - start[1]) / length)
        side = across(start, end)
        bay, radius = length / bays, length / bays * opening / 2
        foot = low + (high - low) * sill
        spring = max(foot + 0.1, low + (high - low) * crown - radius)
        at = lambda distance, up, reach: (start[0] + along[0] * distance + side[0] * reach, start[1] + along[1] * distance + side[1] * reach, up)
        steps = 10
        for number in range(bays):
            left, middle, right = number * bay, (number + 0.5) * bay, (number + 1) * bay
            curve = [(middle - radius * math.cos(math.pi * step / steps), spring + radius * math.sin(math.pi * step / steps)) for step in range(steps + 1)]
            for reach in (0, -thick):
                self.face(at(left, low, reach), at(middle - radius, low, reach), at(middle - radius, spring, reach), at(left, spring, reach))
                self.face(at(middle + radius, low, reach), at(right, low, reach), at(right, spring, reach), at(middle + radius, spring, reach))
                if sill:
                    self.face(at(middle - radius, low, reach), at(middle + radius, low, reach), at(middle + radius, foot, reach), at(middle - radius, foot, reach))
                edges = [(left, spring)] + curve + [(right, spring)]
                for (from_along, from_up), (to_along, to_up) in zip(edges, edges[1:]):
                    self.face(at(from_along, from_up, reach), at(to_along, to_up, reach), at(to_along, high, reach), at(from_along, high, reach))
            jamb = [(middle - radius, foot)] + curve + [(middle + radius, foot)]
            for (from_along, from_up), (to_along, to_up) in zip(jamb, jamb[1:]):
                self.face(at(from_along, from_up, 0), at(from_along, from_up, -thick), at(to_along, to_up, -thick), at(to_along, to_up, 0))
        return [(start[0] + along[0] * (number + 0.5) * bay, start[1] + along[1] * (number + 0.5) * bay) for number in range(bays)]

    def build(self, name, material, smooth=False):
        if not self.faces:
            return None
        shape = bpy.data.meshes.new(name)
        shape.from_pydata(self.points, [], self.faces)
        shape.materials.append(material)
        if smooth:
            shape.polygons.foreach_set('use_smooth', [True] * len(shape.polygons))
        holder = bpy.data.objects.new(name, shape)
        bpy.context.collection.objects.link(holder)
        return holder


def across(start, end):
    """The unit vector to the left of the line from start to end."""
    length = math.dist(start, end)
    return (-(end[1] - start[1]) / length, (end[0] - start[0]) / length)


def ring(place, reach, sides=8, turn=math.pi / 8):
    return [(place[0] + reach * math.cos(turn + 2 * math.pi * side / sides), place[1] + reach * math.sin(turn + 2 * math.pi * side / sides)) for side in range(sides)]
