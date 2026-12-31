export type Paint = Record<string, string | number>

/** Hand-picked colours for each light, and how strong the haze, stars, lamps and so on are in it. */
export const LOOKS: Record<'dawn' | 'day' | 'sunset' | 'dusk' | 'night' | 'lights', Paint> = {
  dawn: {
    ship0: '#5a3f6e', ship1: '#35285a', band: '#7654c4', gilt: '#f6c98f', sail0: '#ffe6e0', sail1: '#c7a3c6', mark0: '#6d4cc0', mark1: '#553a9c',
    mast: '#2a2350', dot: '#f2a53a', sky0: '#2e2f6e', sky1: '#7d67ad', sky2: '#e79fb2', sky3: '#ffd8b5', far0: '#c9aecb', far1: '#a892be',
    mid0: '#9685b8', mid1: '#6f629c', wall0: '#5f548c', wall1: '#41396f', shore0: '#272551', shore1: '#3d3a70', snow0: '#ffd9d4', snow1: '#b9a8d8',
    tree0: '#1e1d48', tree1: '#45427c', forest: '#34306a', haze: '#f6cbd0', water0: '#f3c6c8', water1: '#9383b8', water2: '#2b2c62', deep: '#1f2052',
    rip0: '#fff0e0', rip1: '#2a2a60', glint: '#ffe6d0', cloud: '#ffd9cf', cabin: '#a4435a', cabinSh: '#7f3350', trim: '#f6e3e4', roof: '#2b2650',
    window: '#ffce62', deck: '#b08a93', lip: '#e4bdb7', side: '#35305f', plank: '#7a5b74', post: '#241f4c', postHi: '#4a437c', boat: '#31306a',
    boatIn: '#c58f8f', glowC: '#ffe0b0', sunC: '#fff0c8', glass: '#c9b6c9', hazeS: 0.6, mirror: 0.5, cloudS: 0.5, lit: 0.8, stars: 0.3, mist: 0.5,
    smoke: 0.5, glowS: 0.85, gulls: 0.7, fall: 0.85, lampS: 0, glintS: 0, dark: 0
  },
  day: {
    ship0: '#6b4a5e', ship1: '#3f2f4c', band: '#7b55d6', gilt: '#f7c860', sail0: '#fbfdff', sail1: '#bfd2e4', mark0: '#6f48d2', mark1: '#5638ad',
    mast: '#2b3150', dot: '#f5a623', sky0: '#3f7fc6', sky1: '#74aee0', sky2: '#bcdcee', sky3: '#f3ecd6', far0: '#b9d3e1', far1: '#9bbdd2',
    mid0: '#86abc4', mid1: '#6790ae', wall0: '#4f7c9c', wall1: '#345f82', shore0: '#1d4059', shore1: '#2f5a70', snow0: '#ffffff', snow1: '#cfe1ee',
    tree0: '#16364e', tree1: '#2d6170', forest: '#27506a', haze: '#eaf4f4', water0: '#a6dad4', water1: '#3d8ea0', water2: '#12405f', deep: '#0e3554',
    rip0: '#f4fff6', rip1: '#123a57', glint: '#fffbe0', cloud: '#ffffff', cabin: '#c0392b', cabinSh: '#96281f', trim: '#fff4e3', roof: '#22384d',
    window: '#27506a', deck: '#c79a72', lip: '#ecc9a2', side: '#26536a', plank: '#8e5d42', post: '#173758', postHi: '#2f6079', boat: '#1f4a66',
    boatIn: '#d8a678', glowC: '#fff3b8', sunC: '#fff6c8', glass: '#9fc4cf', hazeS: 0.5, mirror: 0.55, cloudS: 0.6, lit: 0, stars: 0, mist: 0.2,
    smoke: 0, glowS: 0.8, gulls: 0, fall: 0.85, lampS: 0, glintS: 0.8, dark: 0
  },
  sunset: {
    ship0: '#5b3a5c', ship1: '#33244a', band: '#6c49b8', gilt: '#ffbe6e', sail0: '#ffdcbc', sail1: '#bd8fae', mark0: '#6541b4', mark1: '#4d3190',
    mast: '#271f44', dot: '#f09a2e', sky0: '#2c4585', sky1: '#8068a6', sky2: '#f0875c', sky3: '#ffd18c', far0: '#dc9079', far1: '#c0768a',
    mid0: '#a86680', mid1: '#7d4d76', wall0: '#62406f', wall1: '#40305c', shore0: '#211d42', shore1: '#3d3160', snow0: '#ffc9a0', snow1: '#bf8ca6',
    tree0: '#1b183a', tree1: '#4a3560', forest: '#33284f', haze: '#ffb98a', water0: '#ffb47c', water1: '#b26c88', water2: '#2a2a5c', deep: '#1e1d4a',
    rip0: '#ffe9b8', rip1: '#2a2558', glint: '#fff0c0', cloud: '#ffd0a0', cabin: '#9c3b3b', cabinSh: '#74303c', trim: '#ffe3c4', roof: '#241f45',
    window: '#ffce62', deck: '#b9805f', lip: '#f0b98a', side: '#33284f', plank: '#7c4a3f', post: '#1f1b40', postHi: '#4f3b66', boat: '#2c2550',
    boatIn: '#d08f6c', glowC: '#ffb060', sunC: '#ffe7ad', glass: '#ffe08a', hazeS: 0.5, mirror: 0.5, cloudS: 0.6, lit: 0.7, stars: 0.25, mist: 0.25,
    smoke: 0.45, glowS: 0.9, gulls: 0.7, fall: 0.85, lampS: 0.85, glintS: 1, dark: 0
  },
  night: {
    ship0: '#1c2748', ship1: '#101a34', band: '#353a80', gilt: '#7f86a8', sail0: '#6c80ac', sail1: '#41547e', mark0: '#2c2f74', mark1: '#20225a',
    mast: '#0a1328', dot: '#8a7a52', sky0: '#040a1f', sky1: '#0a1b3c', sky2: '#122f56', sky3: '#1d486a', far0: '#1f4a6c', far1: '#153a58',
    mid0: '#183c5c', mid1: '#102c4b', wall0: '#112e4e', wall1: '#0a1f3b', shore0: '#06142b', shore1: '#0e2742', snow0: '#b9d6ea', snow1: '#56809f',
    tree0: '#040f20', tree1: '#122e48', forest: '#0b2139', haze: '#2f6f96', water0: '#1d4c6c', water1: '#0f2c50', water2: '#040e24', deep: '#030c20',
    rip0: '#a9d6f0', rip1: '#020a1a', glint: '#fff0c0', cloud: '#5f8fb0', cabin: '#3a2636', cabinSh: '#2a1c2c', trim: '#8fa5b5', roof: '#081626',
    window: '#ffce62', deck: '#4d5a78', lip: '#8ea4c0', side: '#0a1830', plank: '#2c3855', post: '#07132a', postHi: '#22395a', boat: '#0d2238',
    boatIn: '#56708c', glowC: '#ffe9a8', sunC: '#ffe7ad', glass: '#ffe08a', hazeS: 0.25, mirror: 0.55, cloudS: 0.18, lit: 1, stars: 1, mist: 0.12,
    smoke: 0.35, glowS: 0, gulls: 0, fall: 0.5, lampS: 1, glintS: 0, dark: 1
  },
  dusk: {
    sky0: '#101a48', sky1: '#33376f', sky2: '#94638c', sky3: '#f0a184', haze: '#b67f95', water0: '#c98a92', water1: '#4f4673', snow0: '#cfb4d2', snow1: '#7c74a6',
    glowC: '#ff9a72', glowS: 0.5, stars: 0.6, lit: 1, lampS: 0.95, gulls: 0, dark: 0.3
  },
  lights: {
    ship0: '#17304a', ship1: '#0d2136', band: '#2f4a86', gilt: '#7fc0b0', sail0: '#78b0aa', sail1: '#3f7480', mark0: '#274078', mark1: '#1b2e5c',
    mast: '#081a2a', dot: '#7fa67a', sky1: '#0a1d3c', sky2: '#103652', sky3: '#1a5560', far0: '#1e5068', far1: '#153c56', mid0: '#184059',
    mid1: '#102e49', wall0: '#11314c', wall1: '#0a213a', shore1: '#0e2a40', snow0: '#c4ece2', snow1: '#5f95aa', tree1: '#123245', forest: '#0b2437',
    haze: '#2f8f86', water0: '#1e6068', water1: '#0f3350', rip0: '#9ff5d0', cloud: '#5fa0a8', hazeS: 0.3
  },
}
