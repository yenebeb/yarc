export type Paint = Record<string, string | number>
/** Hand-picked colours for each light, and how strong the haze, stars, lamps and so on are in it. */
export const LOOKS: Record<'dawn' | 'day' | 'sunset' | 'dusk' | 'night' | 'lights' | 'golden' | 'blueHour', Paint> = {
  dawn: {
    dim0: '#bca0ca', dim1: '#8983bf', paleSnow0: '#edcbd0', paleSnow1: '#919ad0', ice0: '#ecc6d1', ice1: '#a7a3d5', mistS: 0.7, grass0: '#5a5c86',
    grass1: '#3b3a6c', turf0: '#77708c', turf1: '#4f4a7a', ochre0: '#c98a66', ochre1: '#965f62', cobble0: '#9a86b0', cobble1: '#544a80', white1: '#b5a0c6',
    pane: '#4a4580', wood0: '#a5808f', wood1: '#54436c', depthS: 0.85, ship0: '#7f4e63', ship1: '#3f2a56', band: '#7654c4', gilt: '#f9cf96', sail0: '#ffe6e0',
    sail1: '#c7a3c6', mark0: '#6d4cc0', mark1: '#553a9c', mast: '#2a2350', sky0: '#34509a', sky1: '#8a8fcd', sky2: '#efafc0', sky3: '#ffdcb8', far0: '#d9b4cf',
    far1: '#a99bcf', mid0: '#a08cc4', mid1: '#6a6cae', wall0: '#6570a8', wall1: '#3b4684', shore0: '#272551', shore1: '#3d3a70', snow0: '#ffd9d2',
    snow1: '#a3aede', tree0: '#1e1d48', tree1: '#45427c', forest: '#34306a', haze: '#f8cfd0', water1: '#8f93c8', deep: '#1f2052', rip0: '#fff0e0',
    rip1: '#2a2a60', glint: '#ffe6d0', cloud: '#e8b6cb', cloudSh: '#b49acb', cloudLit: '#ffd3c6', cabin: '#a4435a', cabinSh: '#7f3350', trim: '#f6e3e4',
    roof: '#2b2650', window: '#ffce62', deck: '#b08a93', lip: '#e4bdb7', side: '#35305f', plank: '#7a5b74', post: '#241f4c', postHi: '#4a437c',
    boatIn: '#c58f8f', hull0: '#a4687a', hull1: '#553a5f', stone0: '#806a97', stone1: '#29265a', heath: '#c583b6', beak: '#e5983f', glowC: '#ffd9a0',
    sunC: '#fff0c0', glass: '#c9b6c9', hazeS: 0.6, cloudS: 0.85, lit: 0.8, stars: 0.3, smoke: 0.5, glowS: 0.85, fall: 0.85, lampS: 0, glintS: 0, dark: 0
  },
  day: {
    dim0: '#94bcd1', dim1: '#6697b9', paleSnow0: '#e8eff4', paleSnow1: '#94b8d4', ice0: '#d4e7f1', ice1: '#96bfda', mistS: 0.5, grass0: '#4f8a74',
    grass1: '#2f6a66', turf0: '#7fa05a', turf1: '#557f52', ochre0: '#e0a03e', ochre1: '#b97a2f', cobble0: '#8fa9b0', cobble1: '#55788a', white1: '#b9cfdd',
    pane: '#3b6684', wood0: '#b08a68', wood1: '#6f5a55', depthS: 0.95, ship0: '#96594a', ship1: '#4d2e46', band: '#7249d0', gilt: '#f7c860', sail0: '#fff9ec',
    sail1: '#c0c8df', mark0: '#6d43d0', mark1: '#5233a8', mast: '#2b3150', sky0: '#1c68bd', sky1: '#4a9cdd', sky2: '#9ed3ee', sky3: '#f7f1d8', far0: '#a9cfe2',
    far1: '#82b2d0', mid0: '#7fa9c0', mid1: '#4a7da2', wall0: '#6c94ac', wall1: '#275276', shore0: '#1d4059', shore1: '#2f5a70', snow0: '#ffffff',
    snow1: '#b4d2ea', tree0: '#16364e', tree1: '#2d6170', forest: '#27506a', haze: '#e4f2f2', water1: '#3d8ea0', deep: '#0e3554', rip0: '#f4fff6',
    rip1: '#123a57', glint: '#fffbe0', cloud: '#d8edf8', cloudSh: '#a6d0ec', cloudLit: '#ffffff', cabin: '#c0392b', cabinSh: '#96281f', trim: '#fff4e3',
    roof: '#22384d', window: '#27506a', deck: '#c79a72', lip: '#ecc9a2', side: '#26536a', plank: '#8e5d42', post: '#173758', postHi: '#2f6079',
    boatIn: '#d8a678', hull0: '#a9673d', hull1: '#5c3a36', stone0: '#7f9ba3', stone1: '#1c3d57', heath: '#b673b4', beak: '#f09a1c', glowC: '#f4fbf2',
    sunC: '#fff2ac', glass: '#9fc4cf', hazeS: 0.5, cloudS: 0.85, lit: 0, stars: 0, smoke: 0.4, glowS: 0.8, fall: 0.85, lampS: 0, glintS: 0.8, dark: 0
  },
  sunset: {
    dim0: '#da8b6c', dim1: '#a05a7a', paleSnow0: '#f5c296', paleSnow1: '#9c6892', ice0: '#f8ba88', ice1: '#b9748c', mistS: 0.5, grass0: '#7d6a58',
    grass1: '#463a5c', turf0: '#b08a55', turf1: '#6b5060', ochre0: '#f0a048', ochre1: '#a8603f', cobble0: '#c08a80', cobble1: '#5e4468', white1: '#b98a9c',
    pane: '#4a3a64', wood0: '#c08660', wood1: '#5a3c58', depthS: 0.85, ship0: '#824551', ship1: '#3a2347', band: '#6c49b8', gilt: '#ffbe6e', sail0: '#ffd9b2',
    sail1: '#c98a9c', mark0: '#6541b4', mark1: '#4d3190', mast: '#271f44', sky0: '#3f5099', sky1: '#b56c9a', sky2: '#ff8d4c', sky3: '#ffd973', far0: '#f0a070',
    far1: '#c4707e', mid0: '#c47668', mid1: '#7d4474', wall0: '#a8586a', wall1: '#43305f', shore0: '#211d42', shore1: '#3d3160', snow0: '#ffd3a0',
    snow1: '#a9789f', tree0: '#1b183a', tree1: '#654062', forest: '#33284f', haze: '#ffd080', water1: '#b26c88', deep: '#1e1d4a', rip0: '#ffe9b8',
    rip1: '#2a2558', glint: '#fff0c0', cloud: '#f08c74', cloudSh: '#a8668a', cloudLit: '#ffcf7e', cabin: '#9c3b3b', cabinSh: '#74303c', trim: '#ffe3c4',
    roof: '#241f45', window: '#ffce62', deck: '#b9805f', lip: '#f0b98a', side: '#33284f', plank: '#7c4a3f', post: '#1f1b40', postHi: '#4f3b66',
    boatIn: '#d08f6c', hull0: '#a85d46', hull1: '#50304c', stone0: '#a4687c', stone1: '#241f49', heath: '#d0709a', beak: '#ec8f38', glowC: '#ffb347',
    sunC: '#fff0a4', glass: '#ffe08a', hazeS: 0.42, cloudS: 0.85, lit: 0.7, stars: 0.25, smoke: 0.45, glowS: 0.9, fall: 0.85, lampS: 0.85, glintS: 1, dark: 0
  },
  night: {
    dim0: '#2b5c82', dim1: '#173d5f', paleSnow0: '#b3cce1', paleSnow1: '#3d638a', ice0: '#7d9fba', ice1: '#30597d', mistS: 0.22, grass0: '#123248',
    grass1: '#0a2036', turf0: '#1c3f4c', turf1: '#102c3e', ochre0: '#5a4a3c', ochre1: '#3a3034', cobble0: '#2c4c68', cobble1: '#14304c', white1: '#4f6a82',
    pane: '#14283f', wood0: '#3e4860', wood1: '#1c2840', depthS: 0.8, ship0: '#302f54', ship1: '#151b3a', band: '#453d96', gilt: '#b09a78', sail0: '#8396c1',
    sail1: '#48598a', mark0: '#372f8c', mark1: '#231e62', mast: '#0a1328', sky0: '#040b22', sky1: '#0b1f45', sky2: '#173a66', sky3: '#2c578a', far0: '#2a5c80',
    far1: '#1b4567', mid0: '#2c5c84', mid1: '#143658', wall0: '#28547c', wall1: '#0b2140', shore0: '#06142b', shore1: '#0e2742', snow0: '#d2e6f6',
    snow1: '#4f78a0', tree0: '#040f20', tree1: '#122e48', forest: '#0b2139', haze: '#2f6f96', water1: '#0f2c50', deep: '#030c20', rip0: '#a9d6f0',
    rip1: '#020a1a', glint: '#fff0c0', cloud: '#2f5680', cloudSh: '#234468', cloudLit: '#5f8db4', cabin: '#552b3a', cabinSh: '#381f31', trim: '#8fa5b5',
    roof: '#081626', window: '#ffce62', deck: '#4d5a78', lip: '#8ea4c0', side: '#0a1830', plank: '#2c3855', post: '#07132a', postHi: '#22395a',
    boatIn: '#56708c', hull0: '#37456a', hull1: '#16223f', stone0: '#2f5274', stone1: '#07152c', heath: '#4c4684', beak: '#8f7448', glowC: '#ffe9a8',
    sunC: '#ffe7ad', glass: '#ffe08a', hazeS: 0.25, cloudS: 0.4, lit: 1, stars: 1, smoke: 0.35, glowS: 0, fall: 0.5, lampS: 1, glintS: 0, dark: 1
  },
  dusk: {
    sky0: '#1d2560', sky1: '#54488f', sky2: '#b96a9c', sky3: '#f8a69c', haze: '#b67f95', water1: '#4f4673', snow0: '#d8b6dc', snow1: '#7672b4',
    glowC: '#ff9a72', glowS: 0.5, stars: 0.6, lit: 1, lampS: 0.95, dark: 0.3, cloud: '#b06a9a', cloudSh: '#e88a98', cloudLit: '#8a5f9f', cloudS: 0.7,
    far0: '#c583a2', far1: '#90669e', mid0: '#86649e', mid1: '#534883', wall0: '#574b8a', wall1: '#2b2b60'
  },
  golden: {
    sky0: '#2f6fc0', sky1: '#78abe0', sky2: '#f6d3b8', sky3: '#ffe6a4', far0: '#e6c4b0', far1: '#b0aecb', mid0: '#c9a79c', mid1: '#7584ae', wall0: '#ad8f98',
    wall1: '#3b5080', snow0: '#fff0d2', snow1: '#a9bbe2', haze: '#ffe2ba', cloud: '#f3cfc0', cloudLit: '#fff0cc', cloudSh: '#b9b4d8', glowC: '#ffeab0',
    sunC: '#fff2b4', water1: '#7f97b8', stars: 0
  },
  blueHour: {
    sky0: '#101c4e', sky1: '#2b3c80', sky2: '#7566a6', sky3: '#e79bae', far0: '#8279ad', far1: '#5c5c98', mid0: '#565a94', mid1: '#353c74', wall0: '#3a4682',
    wall1: '#1b2450', snow0: '#c3bfe4', snow1: '#626cac', haze: '#a383ab', cloud: '#5b5895', cloudLit: '#7a72ac', cloudSh: '#a5719f', cloudS: 0.6,
    glowC: '#f0a0a8', glowS: 0.35, water1: '#38427c', stars: 0.75, dark: 0.55
  },
  lights: {
    dim0: '#256774', dim1: '#133d50', paleSnow0: '#a8d7cd', paleSnow1: '#3b7084', ice0: '#77adac', ice1: '#2d6274', mistS: 0.2, depthS: 0.4, ship0: '#234054',
    ship1: '#0f2338', band: '#35529a', gilt: '#93c6a4', sail0: '#8ac0b8', sail1: '#437884', mark0: '#263e86', mark1: '#1a2c62', mast: '#081a2a',
    sky1: '#0a1d3c', sky2: '#0f3a54', sky3: '#1f6a6c', far0: '#286c78', far1: '#174858', mid0: '#226270', mid1: '#103248', wall0: '#1c5263', wall1: '#0a2138',
    shore1: '#0e2a40', snow0: '#c6f2e2', snow1: '#4f8ca0', tree1: '#123245', forest: '#0b2437', haze: '#2f8f86', water1: '#0f3350', rip0: '#9ff5d0',
    cloud: '#2c5f78', cloudSh: '#1f4860', cloudLit: '#5fa99c', hazeS: 0.3
  },
}
