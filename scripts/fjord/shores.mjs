import { angular, fill, HORIZON, stop } from './draw.mjs'
import { village, farm } from './village.mjs'
import { FIR, firs, wood } from './woods.mjs'

const FOOT = HORIZON + 6
const DEFS = `<defs><radialGradient id="shores-glow">${stop(0, '#ffcf73', 0.28)}${stop(0.45, '#ffcf73', 0.09)}${stop(1, '#ffcf73', 0)}</radialGradient>${FIR}</defs>`

const leftShore = () =>
  wood('tree/rock1/62', [[0, 531], [70, 542], [150, 540], [214, 562], [280, 572], [340, 598], [412, 606], [480, 626], [584, 640]], FOOT, 0.9, 3) +
  fill('grass', angular([[200, FOOT], [262, 616], [330, 606], [400, 618], [470, 634], [520, FOOT]])) + farm() +
  wood('tree', [[0, 577], [70, 582], [130, 598], [206, 600], [256, 624], [310, 634]], FOOT, 1.2, 6) +
  firs([[290, 634, 58], [309, 637, 38], [430, 634, 44]]) +
  wood('tree/rock1/40', [[622, 639], [660, 632], [712, 640]], FOOT, 0.8, 9) +
  fill('shore', angular([[-20, 622], [120, 626], [250, 632], [330, 630], [372, 635], [452, 633], [520, 638], [640, 637], [724, FOOT], [-20, FOOT]]))

const rightShore = () =>
  wood('tree/wall1/68', [[1030, 640], [1076, 624], [1120, 598], [1186, 590], [1240, 558], [1296, 548], [1340, 508], [1404, 498], [1452, 464], [1506, 456], [1552, 418], [1600, 404]], FOOT, 1, 11) +
  wood('tree/wall1/36', [[1130, 640], [1190, 622], [1236, 594], [1310, 584], [1360, 556], [1424, 546], [1480, 510], [1540, 506], [1600, 478]], FOOT, 1.15, 0) +
  fill('grass', angular([[1150, FOOT], [1212, 626], [1284, 612], [1350, 588], [1420, 572], [1500, 562], [1600, 566], [1600, FOOT]])) +
  fill('grass/shore/30', angular([[1230, FOOT], [1330, 614], [1420, 606], [1500, 592], [1600, 594], [1600, FOOT]])) +
  village() +
  fill('shore', angular([[1050, FOOT], [1096, 637], [1160, 634], [1214, 630], [1270, 633], [1340, 629], [1440, 632], [1520, 627], [1600, 630], [1600, FOOT]]))

export const draw = () => DEFS + leftShore() + rightShore()
