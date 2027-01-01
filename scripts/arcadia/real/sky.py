import math
import bpy
from hours import NOW
from paint import Nodes


def stars(nodes, direction, height):
    spots = nodes.add('ShaderNodeTexVoronoi', {'Vector': direction, 'Scale': 95.0})
    size = nodes.math('POWER', nodes.add('ShaderNodeSeparateColor', {0: spots.outputs['Color']}).outputs[0], 7.0)
    point = nodes.ramp(spots.outputs['Distance'], (0.0, 1.0), (0.085, 0.0))
    light = nodes.math('MULTIPLY', nodes.math('MULTIPLY', point, size), nodes.ramp(height, (0.03, 0.0), (0.25, 1.1)))
    return nodes.add('ShaderNodeCombineColor', {0: light, 1: light, 2: light})


def heavens(strength=1.0):
    disc_size, disc_strength, disc_colour = NOW['disc']
    glow_strength, glow_colour = NOW['glow']
    world = bpy.context.scene.world or bpy.data.worlds.new('sky')
    bpy.context.scene.world = world
    world.use_nodes = True
    nodes = Nodes(world.node_tree)
    direction = nodes.add('ShaderNodeTexCoord').outputs['Generated']
    up = nodes.add('ShaderNodeSeparateXYZ', {0: direction}).outputs['Z']
    height = nodes.math('MAXIMUM', up, 0.0)
    towards = nodes.math('MAXIMUM', nodes.towards_sun(direction), 0.0)
    air = nodes.ramp(nodes.math('POWER', height, 0.62), *NOW['air'])
    away = nodes.mix(nodes.math('POWER', towards, 2.5), NOW['away'], (1.0, 1.0, 1.0))
    air = nodes.mix(1.0, air, away, 'MULTIPLY')
    glow = nodes.math('ADD', nodes.math('MULTIPLY', nodes.math('POWER', towards, 26.0), 0.9), nodes.math('MULTIPLY', nodes.math('POWER', towards, 420.0), 3.2))
    glow = nodes.math('MULTIPLY', glow, glow_strength)
    air = nodes.mix(1.0, air, nodes.mix(1.0, glow_colour, nodes.add('ShaderNodeCombineColor', {0: glow, 1: glow, 2: glow}), 'MULTIPLY'), 'ADD')

    overhead = nodes.add('ShaderNodeVectorMath', {0: direction, 1: nodes.add('ShaderNodeCombineXYZ', {0: nodes.math('ADD', height, 0.055), 1: nodes.math('ADD', height, 0.055), 2: 1.0})}, operation='DIVIDE').outputs[0]
    bent = nodes.add('ShaderNodeVectorMath', {0: overhead, 1: nodes.add('ShaderNodeVectorMath', {0: nodes.add('ShaderNodeTexNoise', {'Vector': overhead, 'Scale': 0.5, 'Detail': 4}).outputs[1], 1: (1.6, 1.6, 0)}, operation='MULTIPLY').outputs[0]}, operation='ADD').outputs[0]
    streaks = nodes.noise(0.55, 10, where=bent, roughness=0.62, stretch=(0.42, 1.0, 0))
    wisps = nodes.noise(1.9, 10, where=bent, roughness=0.68, stretch=(0.25, 1.0, 0))
    cover = nodes.math('ADD', nodes.math('MULTIPLY', streaks, 0.72), nodes.math('MULTIPLY', wisps, 0.28))
    thick = nodes.ramp(cover, (0.47, 0.0), (0.62, 0.75), (0.74, 1.0))
    lit = nodes.ramp(nodes.math('POWER', towards, 5.0), *zip((0.0, 0.4, 0.85), NOW['cloud']))
    shaded = nodes.ramp(nodes.math('POWER', towards, 5.0), *zip((0.0, 0.6, 1.0), NOW['cloud shade']))
    clouds = nodes.mix(nodes.ramp(cover, (0.57, 0.0), (0.74, 0.85)), lit, shaded)
    if NOW['stars']:
        air = nodes.mix(1.0, air, stars(nodes, direction, height), 'ADD')
    present = nodes.math('MULTIPLY', thick, nodes.ramp(up, (0.012, 0.0), (0.09, 0.9)))
    colour = nodes.mix(present, air, clouds)

    edge, middle = math.cos(math.radians(disc_size * 1.07)), math.cos(math.radians(disc_size))
    disc = nodes.math('DIVIDE', nodes.math('SUBTRACT', nodes.towards_sun(direction), edge), middle - edge, clamp=True)
    seen = nodes.add('ShaderNodeLightPath')
    visible = nodes.math('MAXIMUM', seen.outputs['Is Camera Ray'], seen.outputs['Is Glossy Ray'])
    sun = nodes.math('MULTIPLY', nodes.math('MULTIPLY', disc, visible), disc_strength)
    colour = nodes.mix(1.0, colour, nodes.mix(1.0, disc_colour, nodes.add('ShaderNodeCombineColor', {0: sun, 1: sun, 2: sun}), 'MULTIPLY'), 'ADD')
    nodes.add('ShaderNodeOutputWorld', {'Surface': nodes.add('ShaderNodeBackground', {'Color': colour, 'Strength': strength})})


def sunlight(azimuth, height, strength, colour, size=1.5):
    lamp = bpy.data.lights.new('sun', 'SUN')
    lamp.energy, lamp.color, lamp.angle = strength, colour, math.radians(size)
    holder = bpy.data.objects.new('sun', lamp)
    holder.rotation_euler = (math.radians(90 - height), 0, math.radians(180 - azimuth))
    bpy.context.collection.objects.link(holder)
