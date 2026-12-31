import { angular, fill, HORIZON, slab } from './draw.mjs'

const FOOT = HORIZON + 10

const SHOULDER = [[1112, 396], [1138, 370], [1196, 358]]
const STEP = [[1196, 358], [1222, 306], [1264, 282]]
const BRINK = [[1264, 282], [1322, 268], [1384, 240], [1452, 232]]
const FAR_BRINK = [[1452, 232], [1520, 206], [1600, 212]]

const GAP_SIDE = [[1112, 396], [1080, 424], [1066, 490], [1030, 530], [1016, 590], [984, 616], [970, FOOT]]
const END_CREST = [[1112, 396], [1122, 460], [1096, 540], [1118, FOOT]]
const STEP_GULLY = [[1196, 358], [1206, 430], [1176, 520], [1190, FOOT]]
const STEP_CREST = [[1264, 282], [1250, 350], [1276, 440], [1258, 530], [1270, FOOT]]
const LONG_GULLY = [[1452, 232], [1446, 346], [1426, 420], [1420, 500], [1400, FOOT]]
const EDGE = [[1600, 212], [1600, FOOT]]

const SNOW_TOP = [[1196, 358], [1222, 302], [1264, 262], [1326, 244], [1390, 210], [1456, 199], [1520, 172], [1600, 178]]
const SNOW_EDGE = [[1196, 366], [1218, 338], [1240, 306], [1268, 304], [1300, 276], [1328, 290], [1362, 252], [1404, 256], [1432, 290], [1441, 322], [1437, 356], [1446, 352], [1463, 310], [1470, 276], [1492, 250], [1508, 228], [1548, 214], [1600, 232]]

export const BROAD_WALL = [...SHOULDER, ...STEP, ...BRINK, ...FAR_BRINK, [1600, FOOT], ...GAP_SIDE.toReversed()]

export const broadWall = () => fill('wall0/wall1/50', angular(BROAD_WALL)) +
  slab('wall', [-5, 4, 4], GAP_SIDE, END_CREST) +
  slab('wall', [2, 3, 6], END_CREST, [...SHOULDER, ...STEP_GULLY]) +
  slab('wall', [-5, 3, 5], STEP_GULLY, [...STEP, ...STEP_CREST]) +
  slab('wall', [-1, 3, 7], STEP_CREST, [...BRINK, ...LONG_GULLY]) +
  slab('wall', [-5, 3, 4], LONG_GULLY, [...FAR_BRINK, ...EDGE]) +
  slab('snow', [-2, 6, 3], SNOW_TOP, SNOW_EDGE)
