"""Materials: every one ends in the same haze, so far things sink into the evening light."""
import math
import bpy
from hours import NOW

SUN_AZIMUTH, SUN_HEIGHT = map(math.radians, NOW['sun'])
TO_SUN = (math.sin(SUN_AZIMUTH) * math.cos(SUN_HEIGHT), math.cos(SUN_AZIMUTH) * math.cos(SUN_HEIGHT), math.sin(SUN_HEIGHT))
HAZE = 0.00034


class Nodes:
    def __init__(self, tree):
        self.tree = tree
        tree.nodes.clear()

    def add(self, kind, inputs=None, **settings):
        node = self.tree.nodes.new(kind)
        for name, value in settings.items():
            setattr(node, name, value)
        for name, value in (inputs or {}).items():
            self.feed(node.inputs[name], value)
        return node

    def feed(self, socket, value):
        if isinstance(value, bpy.types.Node):
            value = value.outputs[0]
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, socket)
        else:
            socket.default_value = (*value, 1) if isinstance(value, tuple) and len(value) == 3 and socket.type == 'RGBA' else value

    def math(self, operation, *values, clamp=False):
        node = self.add('ShaderNodeMath', operation=operation, use_clamp=clamp)
        for index, value in enumerate(values):
            self.feed(node.inputs[index], value)
        return node.outputs[0]

    def ramp(self, value, *stops):
        node = self.add('ShaderNodeValToRGB', {'Fac': value})
        elements = node.color_ramp.elements
        while len(elements) < len(stops):
            elements.new(0.5)
        for element, (place, colour) in zip(elements, stops):
            element.position = place
            element.color = (*colour, 1) if isinstance(colour, tuple) else (colour, colour, colour, 1)
        return node.outputs[0]

    def mix(self, share, one, other, blend='MIX'):
        node = self.add('ShaderNodeMix', data_type='RGBA', blend_type=blend)
        for index, value in ((0, share), (6, one), (7, other)):
            self.feed(node.inputs[index], value)
        return node.outputs[2]

    def noise(self, scale, detail=6, where=None, roughness=0.6, stretch=None):
        where = where or self.add('ShaderNodeNewGeometry').outputs['Position']
        if stretch:
            where = self.add('ShaderNodeVectorMath', {0: where, 1: stretch}, operation='MULTIPLY').outputs[0]
        return self.add('ShaderNodeTexNoise', {'Vector': where, 'Scale': scale, 'Detail': detail, 'Roughness': roughness}).outputs[0]

    def towards_sun(self, direction):
        return self.add('ShaderNodeVectorMath', {0: direction, 1: TO_SUN}, operation='DOT_PRODUCT').outputs['Value']


def haze_colour(nodes, direction):
    near_sun = nodes.math('POWER', nodes.math('MAXIMUM', nodes.towards_sun(direction), 0.0), 22.0)
    return nodes.mix(near_sun, *NOW['haze'])


def finish(nodes, shader, haze=1.0):
    path = nodes.add('ShaderNodeLightPath')
    thickness = nodes.math('SUBTRACT', 1.0, nodes.math('EXPONENT', nodes.math('MULTIPLY', path.outputs['Ray Length'], -HAZE * haze)))
    seen = nodes.math('MAXIMUM', path.outputs['Is Camera Ray'], path.outputs['Is Glossy Ray'])
    incoming = nodes.add('ShaderNodeVectorMath', {0: nodes.add('ShaderNodeNewGeometry').outputs['Incoming'], 1: (-1, -1, -1)}, operation='MULTIPLY').outputs[0]
    air = nodes.add('ShaderNodeEmission', {'Color': haze_colour(nodes, incoming)})
    mixed = nodes.add('ShaderNodeMixShader', {0: nodes.math('MULTIPLY', thickness, seen), 1: shader, 2: air})
    nodes.add('ShaderNodeOutputMaterial', {'Surface': mixed})


def material(name, build, haze=1.0):
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    nodes = Nodes(made.node_tree)
    finish(nodes, build(nodes), haze)
    return made


def surface(nodes, colour, roughness=0.85, height=None, bump=1.0, distance=0.3, **inputs):
    given = {'Base Color': colour, 'Roughness': roughness, **{name.replace('_', ' '): value for name, value in inputs.items()}}
    if height is not None:
        given['Normal'] = nodes.add('ShaderNodeBump', {'Height': height, 'Strength': bump, 'Distance': distance})
    return nodes.add('ShaderNodeBsdfPrincipled', given)


def rock(nodes):
    layers = nodes.noise(0.09, 8, stretch=(0.35, 0.35, 2.6))
    grain = nodes.noise(0.55, 12, roughness=0.72)
    cracks = nodes.add('ShaderNodeTexVoronoi', {'Vector': nodes.add('ShaderNodeNewGeometry').outputs['Position'], 'Scale': 0.16}, feature='DISTANCE_TO_EDGE').outputs[0]
    stone = nodes.mix(0.55, nodes.ramp(layers, (0.3, (0.24, 0.185, 0.14)), (0.5, (0.44, 0.355, 0.27)), (0.68, (0.60, 0.50, 0.39))), nodes.ramp(grain, (0.35, 0.2), (0.65, 0.85)), 'MULTIPLY')
    upwards = nodes.add('ShaderNodeSeparateXYZ', {0: nodes.add('ShaderNodeNewGeometry').outputs['Normal']}).outputs['Z']
    growth = nodes.math('ADD', upwards, nodes.math('MULTIPLY', nodes.math('SUBTRACT', nodes.noise(0.06, 6), 0.5), 1.3))
    moss = nodes.ramp(nodes.noise(0.8, 8), (0.35, (0.045, 0.065, 0.018)), (0.65, (0.15, 0.165, 0.05)))
    above = nodes.add('ShaderNodeSeparateXYZ', {0: nodes.add('ShaderNodeNewGeometry').outputs['Position']}).outputs['Z']
    colour = nodes.mix(nodes.ramp(growth, (0.46, 0.0), (0.64, 1.0)), stone, moss)
    colour = nodes.mix(nodes.ramp(nodes.math('DIVIDE', above, 6.0), (0.1, 1.0), (0.5, 0.0)), colour, (0.035, 0.032, 0.026))
    relief = nodes.math('ADD', nodes.math('MULTIPLY', grain, 1.0), nodes.math('MULTIPLY', nodes.ramp(cracks, (0.0, 0.0), (0.12, 1.0)), 0.35))
    return surface(nodes, colour, 0.92, nodes.math('ADD', relief, layers), 1.0, 2.2)


def sea(nodes):
    swell = nodes.noise(0.16, 3, stretch=(0.55, 1.0, 1))
    ripple = nodes.noise(0.9, 5, stretch=(0.6, 1.0, 1), roughness=0.55)
    calm = nodes.ramp(nodes.noise(0.012, 3, stretch=(0.5, 1.6, 1)), (0.38, 0.25), (0.62, 1.0))
    waves = nodes.math('ADD', nodes.math('MULTIPLY', swell, 1.0), nodes.math('MULTIPLY', nodes.math('MULTIPLY', ripple, 0.30), calm))
    return surface(nodes, (0.004, 0.040, 0.050), 0.05, waves, 1.0, 0.42, IOR=1.33)


def masonry(nodes):
    where = nodes.add('ShaderNodeSeparateXYZ', {0: nodes.add('ShaderNodeNewGeometry').outputs['Position']})
    flat = nodes.add('ShaderNodeCombineXYZ', {0: nodes.math('ADD', where.outputs['X'], where.outputs['Y']), 1: where.outputs['Z']})
    blocks = nodes.add('ShaderNodeTexBrick', {'Vector': flat, 'Color1': (0.62, 0.53, 0.42), 'Color2': (0.50, 0.42, 0.33), 'Mortar': (0.34, 0.28, 0.22), 'Scale': 1.0, 'Mortar Size': 0.02, 'Brick Width': 1.5, 'Row Height': 0.6})
    weather = nodes.ramp(nodes.noise(0.22, 9, stretch=(1, 1, 0.3), roughness=0.7), (0.34, 0.42), (0.6, 1.0))
    colour = nodes.mix(0.85, blocks, weather, 'MULTIPLY')
    damp = nodes.ramp(nodes.math('DIVIDE', where.outputs['Z'], 5.0), (0.12, 1.0), (0.6, 0.0))
    colour = nodes.mix(nodes.math('MULTIPLY', damp, 0.8), colour, (0.07, 0.07, 0.05))
    relief = nodes.math('ADD', nodes.math('MULTIPLY', blocks.outputs[1], -0.5), nodes.noise(1.6, 8))
    return surface(nodes, colour, 0.85, relief, 0.7, 0.25)


def copper(nodes):
    patina = nodes.noise(0.5, 9, stretch=(1, 1, 0.25), roughness=0.7)
    colour = nodes.ramp(patina, (0.32, (0.07, 0.055, 0.04)), (0.48, (0.09, 0.20, 0.17)), (0.7, (0.19, 0.36, 0.30)))
    return surface(nodes, colour, 0.55, patina, 0.5, 0.2, Metallic=0.25)


def gilt(nodes):
    return surface(nodes, (0.95, 0.60, 0.20), 0.28, Metallic=1.0)


def gloom(nodes):
    return surface(nodes, (0.03, 0.024, 0.022), 0.95)


def lamplight(nodes):
    return nodes.add('ShaderNodeEmission', {'Color': (1.0, 0.50, 0.16), 'Strength': NOW['lamps']})


def leaves(dark, light):
    def build(nodes):
        tone = nodes.add('ShaderNodeObjectInfo').outputs['Random']
        colour = nodes.mix(nodes.math('ADD', nodes.math('MULTIPLY', tone, 0.5), nodes.math('MULTIPLY', nodes.noise(0.9, 4), 0.5)), dark, light)
        through = nodes.add('ShaderNodeBsdfTranslucent', {'Color': nodes.mix(0.5, colour, (0.30, 0.26, 0.04))})
        return nodes.add('ShaderNodeMixShader', {0: 0.35, 1: surface(nodes, colour, 0.6), 2: through})
    return build


def bark(nodes):
    grain = nodes.noise(6, 8, stretch=(1, 1, 0.25))
    return surface(nodes, nodes.ramp(grain, (0.35, (0.05, 0.03, 0.02)), (0.65, (0.20, 0.13, 0.09))), 0.9, grain, 1.0, 0.08)


def timber(nodes):
    return surface(nodes, (0.10, 0.045, 0.02), 0.45)


def sailcloth(nodes):
    weave = nodes.noise(1.2, 6)
    cloth = nodes.mix(weave, (0.86, 0.72, 0.52), (0.95, 0.86, 0.70))
    return nodes.add('ShaderNodeMixShader', {0: 0.6, 1: surface(nodes, cloth, 0.9), 2: nodes.add('ShaderNodeBsdfTranslucent', {'Color': cloth})})
