// Loaded into an app that starts while another test still runs: its window stays hidden until the app's own test begins, so it can't take that test's focus.
const { BrowserWindow } = require('electron')

const { show } = BrowserWindow.prototype
const held = new Set()
BrowserWindow.prototype.show = function () {
  held.add(this)
}
globalThis.showHeldWindows = () => {
  BrowserWindow.prototype.show = show
  for (const window of held) window.show()
}
