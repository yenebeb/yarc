export type Paint = Record<string, string | number>
export const LOOKS: Record<'dawn' | 'day' | 'sunset' | 'dusk' | 'night' | 'lights' | 'golden' | 'blueHour', Paint> = {
  dawn: {
    sky0: '#7683b8', sky1: '#a8a2cb', sky2: '#e3c0cb', sky3: '#fae0cc', haze: '#f3d6d0', cloud: '#f4d3d0', cloudS: 0.34, stars: 0, dark: 0,
    glowC: '#ffe3bd', glowS: 0.8, sunC: '#fff3d3', glint: '#ffeedd', glintS: 0, far: '#cbb7d0', spur0: '#bfabc6', spur1: '#9790bd', rock0: '#8f8cb8', rock1: '#5a5c90', wall0: '#8f8cb8', wall1: '#7072a3',
    snow0: '#f2dbdd', snow1: '#bcb5d6', fall: 0.6, grass: '#6d7099', shore: '#474b78', tree: '#3b3f6b', water1: '#a3a0c8', deep: '#4a5188', rip0: '#fdeee6',
    cabin: '#a45a68', ochre: '#b98d78', trim: '#ead7dc', roof: '#454670', pane: '#54557f', window: '#ffd27a', lit: 0.5, lampS: 0, deck: '#b39298', lip: '#dcbcb9',
    side: '#4c4e7c', plank: '#866a80', post: '#393d69', postHi: '#626591', beak: '#d99a5a', hull0: '#a0707f', hull1: '#65507a',
    ship0: '#7f5a70', ship1: '#544568', band: '#7a62b4', gilt: '#e6c59f', sail: '#f5e0dc', mark: '#7459b4', mast: '#444370'
  },
  day: {
    sky0: '#7fb0d6', sky1: '#9fc8e0', sky2: '#c9e1e6', sky3: '#f3eeda', haze: '#ebecec', cloud: '#ffffff', cloudS: 0.36, stars: 0, dark: 0,
    glowC: '#fff0d4', glowS: 0.75, sunC: '#fff6cf', glint: '#fffbe8', glintS: 0.5, far: '#bcd4dc', spur0: '#b4c9d2', spur1: '#8aaec2', rock0: '#8ba5b6', rock1: '#48698a', wall0: '#9ab2bd', wall1: '#6d8ca6',
    snow0: '#fdf9ef', snow1: '#b8cfe3', fall: 0.7, grass: '#648f82', shore: '#3f6c78', tree: '#33606d', water1: '#76b1ba', deep: '#1c506d', rip0: '#f4fbf4',
    cabin: '#b5554a', ochre: '#d3a45c', trim: '#f4eee2', roof: '#3f5b6b', pane: '#507486', window: '#ffd27a', lit: 0, lampS: 0, deck: '#c7a17e', lip: '#e8ceae',
    side: '#3f6878', plank: '#9a755c', post: '#2d5264', postHi: '#557c8b', beak: '#e3a04c', hull0: '#a9745a', hull1: '#6b5257',
    ship0: '#8f655a', ship1: '#5a4657', band: '#7a62be', gilt: '#ebc981', sail: '#fbf6ea', mark: '#7459c0', mast: '#40506a'
  },
  sunset: {
    sky0: '#66709f', sky1: '#a98ca9', sky2: '#e6ad94', sky3: '#f9d9a2', haze: '#f6cfa4', cloud: '#f5c0a4', cloudS: 0.34, stars: 0.1, dark: 0,
    glowC: '#ffcf8e', glowS: 0.8, sunC: '#fff0c4', glint: '#ffeac2', glintS: 0.75, far: '#d3a096', spur0: '#d6a08f', spur1: '#9b7488', rock0: '#946c84', rock1: '#483f6a', wall0: '#94708a', wall1: '#6c5a7f',
    snow0: '#f0cdb4', snow1: '#b195aa', fall: 0.55, grass: '#6f5f78', shore: '#433f63', tree: '#383659', water1: '#b98b98', deep: '#454071', rip0: '#ffe9cb',
    cabin: '#974e54', ochre: '#b17f58', trim: '#ecccb7', roof: '#3e3a5d', pane: '#544c70', window: '#ffd27a', lit: 0.75, lampS: 0.8, deck: '#b08373', lip: '#deb090',
    side: '#453f64', plank: '#835d62', post: '#35325a', postHi: '#5f547c', beak: '#d8924f', hull0: '#9b6560', hull1: '#5d465f',
    ship0: '#80565f', ship1: '#4d3d58', band: '#7056a6', gilt: '#eebd84', sail: '#f7d9bb', mark: '#694fa4', mast: '#3f3a5e'
  },
  night: {
    sky0: '#0d1735', sky1: '#152549', sky2: '#213a60', sky3: '#3f5f80', haze: '#3d5b7b', cloud: '#5b7796', cloudS: 0.15, stars: 1, dark: 1,
    glowC: '#ffe9b4', glowS: 0, sunC: '#ffe9b4', glint: '#ffecc4', glintS: 0, far: '#38547a', spur0: '#3a5577', spur1: '#263d60', rock0: '#243b5c', rock1: '#13243f', wall0: '#2c4467', wall1: '#1d3350',
    snow0: '#8098b4', snow1: '#4c6785', fall: 0.3, grass: '#182c45', shore: '#0f1f36', tree: '#0c1a2f', water1: '#1b3253', deep: '#0c1833', rip0: '#a5bfd4',
    cabin: '#4a3442', ochre: '#54493f', trim: '#6e8093', roof: '#223653', pane: '#1c3049', window: '#ffcb70', lit: 1, lampS: 1, deck: '#4b566c', lip: '#76879c',
    side: '#13233b', plank: '#333f57', post: '#0f1d34', postHi: '#2d4059', beak: '#8c7655', hull0: '#38435f', hull1: '#1f2b45',
    ship0: '#333853', ship1: '#1e2440', band: '#4a4684', gilt: '#a5957c', sail: '#8696b4', mark: '#403c80', mast: '#17233b'
  },
  dusk: {
    sky0: '#3b4478', sky1: '#6d6798', sky2: '#b090a8', sky3: '#e6b8a8', haze: '#c39aa4', cloud: '#c090a6', cloudS: 0.28, stars: 0.4, dark: 0.3,
    glowC: '#ffba94', glowS: 0.4, far: '#a5839c', rock0: '#5f5884', rock1: '#393b66', wall0: '#655f88', wall1: '#4c4b74', snow0: '#c3abc0', snow1: '#837ea4',
    water1: '#776f98', deep: '#353962', lit: 1, lampS: 0.95
  },
  golden: {
    sky0: '#7aa3cc', sky1: '#adbdd8', sky2: '#efd8cd', sky3: '#fce3c6', haze: '#f3ddcb', cloud: '#fdebd6', far: '#d3c3bd', spur0: '#d0bcb3', spur1: '#9ca3b4', rock0: '#b7a5a0', rock1: '#535f86', wall0: '#bbadab',
    wall1: '#747f99', snow0: '#faeeda', snow1: '#c8cad8', water1: '#a5aec4', glowC: '#ffe6cc', sunC: '#fff4cb', stars: 0
  },
  blueHour: {
    sky0: '#26325f', sky1: '#424f80', sky2: '#75749d', sky3: '#b49bae', haze: '#8d83a2', cloud: '#8a80a4', cloudS: 0.22, stars: 0.7, dark: 0.6,
    glowC: '#eab3ac', glowS: 0.25, far: '#737198', rock0: '#445079', rock1: '#293358', wall0: '#48537d', wall1: '#353f66', snow0: '#9d9dbd', snow1: '#646d95',
    water1: '#4c5580', deep: '#20294d'
  },
  lights: {
    sky1: '#142a47', sky2: '#1f4458', sky3: '#3f7674', haze: '#3a6c6b', far: '#32616b', spur0: '#356069', spur1: '#1f414f', rock0: '#234856', rock1: '#122c3c', wall0: '#29505f', wall1: '#1b384c',
    snow0: '#83a8ac', snow1: '#4a727f', water1: '#1c3e50', rip0: '#a6d0c4'
  }
}
