var FjordLight = {
  stops: [[0, 'night'], [4.6, 'night'], [6.3, 'dawn'], [9.2, 'day'], [15.2, 'day'], [18.2, 'sunset'], [20.6, 'night'], [24, 'night']],
  linear: function (channel) { channel /= 255; return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4) },
  gamma: function (channel) { channel = channel <= 0.0031308 ? 12.92 * channel : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(channel * 255))) },
  oklab: function (hex) {
    var number = parseInt(hex.slice(1), 16), r = this.linear(number >> 16), g = this.linear(number >> 8 & 255), b = this.linear(number & 255)
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
  },
  hex: function (lab) {
    var l = Math.pow(lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2], 3), m = Math.pow(lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2], 3), s = Math.pow(lab[0] - 0.0894841775 * lab[1] - 1.291485548 * lab[2], 3)
    var r = this.gamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), g = this.gamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), b = this.gamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
    return '#' + (16777216 + (r << 16) + (g << 8) + b).toString(16).slice(1)
  },
  mix: function (from, to, amount) {
    if (typeof from === 'number') return Math.round((from + (to - from) * amount) * 1000) / 1000
    if (amount <= 0 || from === to) return from
    if (amount >= 1) return to
    var a = this.oklab(from), b = this.oklab(to)
    return this.hex([a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount, a[2] + (b[2] - a[2]) * amount])
  },
  blend: function (from, to, amount) {
    var out = {}
    for (var key in from) out[key] = this.mix(from[key], to[key], amount)
    return out
  },
  at: function (looks, hour, lights, sails) {
    hour = ((hour % 24) + 24) % 24
    var night = this.blend(looks.night, looks.lights, lights)
    var look = function (name) { return name === 'night' ? night : looks[name] }
    var index = 0
    while (index < this.stops.length - 2 && hour >= this.stops[index + 1][0]) index++
    var from = this.stops[index], to = this.stops[index + 1]
    var amount = (hour - from[0]) / (to[0] - from[0])
    var out = this.blend(look(from[1]), look(to[1]), amount * amount * (3 - 2 * amount))
    var fade = function (value, edge) { return Math.max(0, Math.min(1, value / edge)) }
    var round = function (value) { return Math.round(value * 10) / 10 }

    var day = (hour - 6) / 12.4, up = day > 0 && day < 1
    var arc = up ? Math.pow(Math.sin(Math.PI * day), 0.9) : 0
    var sunX = 455 + 381 * Math.max(0, Math.min(1, day)), sunY = 600 - 470 * arc
    out.sunS = up ? fade(Math.min(day, 1 - day), 0.015) : 0
    out.sunAt = 'translate(' + round(sunX) + ' ' + round(sunY) + ') scale(' + round(5.2 - 1.6 * arc) + ')'
    out.glowAt = 'translate(' + round(sunX) + ' ' + round(sunY) + ') scale(' + out.glowR + ')'
    out.sunGlintAt = 'translate(' + round(sunX) + ' 0)'
    out.sunGlintS = Math.round(out.glintS * out.sunS * 100) / 100

    var dark = ((hour - 18.4 + 24) % 24) / 11.6, moonUp = dark > 0 && dark < 1
    var moonX = 1250 - 500 * Math.min(1, dark), moonY = 300 - 150 * Math.sin(Math.PI * Math.min(1, dark))
    out.moonS = moonUp ? Math.round(fade(Math.min(dark, 1 - dark), 0.12) * 100) / 100 : 0
    out.moonAt = 'translate(' + round(moonX) + ' ' + round(moonY) + ')'
    out.moonGlintAt = 'translate(' + round(moonX) + ' 0)'
    out.moonGlintS = Math.round(out.moonS * out.dark * 50) / 100
    out.aur = Math.round(out.dark * out.dark * Math.min(1, lights * 1.15) * 100) / 100
    var crossing = sails ? (hour - 16.2) / 1.8 : -1, inView = crossing > 0 && crossing < 1
    out.shipX = 'translate(' + round(inView ? 1900 - 2200 * crossing : 4000) + ' 0)'
    out.poseWatch = inView && crossing > 0.1 && crossing < 0.9 ? 1 : 0
    out.poseRest = 1 - out.poseWatch
    return out
  }
}
