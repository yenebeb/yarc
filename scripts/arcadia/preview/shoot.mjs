// node scripts/arcadia/preview/shoot.mjs <scene> <out folder> [hours, comma separated] [x,y,width,height to zoom in on] : needs the preview server running
import { createRequire } from 'node:module'
import { join } from 'node:path'

const { chromium } = createRequire(import.meta.url)('playwright')
const [scene, out, hours = '13,18.4,22.5', crop] = process.argv.slice(2)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1586, height: 992 }, deviceScaleFactor: crop ? 2 : 1 })
page.on('pageerror', (error) => console.error(error.message))
page.on('console', (message) => message.type() === 'error' && console.error(message.text()))
for (const hour of hours.split(',')) {
  await page.goto(`http://localhost:5198/?scene=${scene}&hour=${hour}${crop ? '&bare' : ''}`)
  await page.locator('.fjord-layer').first().waitFor()
  await page.waitForTimeout(900)
  const path = join(out, `${scene}-${hour}${crop ? '-zoom' : ''}.png`)
  const [x, y, width, height] = (crop ?? '').split(',').map(Number)
  await page.screenshot({ path, clip: crop ? { x, y, width, height } : undefined })
  console.log(path)
}
await browser.close()
