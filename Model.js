var PROFILE_ORDER = ["power-saver", "balanced", "performance"]

function clampIndex(index, length) {
  if (length <= 0) return 0
  return Math.max(0, Math.min(length - 1, index))
}

function selectProfileIndex(index, delta, profiles) {
  var values = (Array.isArray(profiles) && profiles.length > 0) ? profiles : PROFILE_ORDER
  var n = values.length
  if (n === 0) return 0
  return ((index + delta) % n + n) % n
}

function nextProfile(activeProfile, profiles) {
  var values = (Array.isArray(profiles) && profiles.length > 0) ? profiles : PROFILE_ORDER
  if (values.length === 0) return "balanced"
  var idx = values.indexOf(activeProfile)
  if (idx < 0) return values[0]
  return values[(idx + 1) % values.length]
}

function parseKeyValue(raw) {
  var next = {}
  var lines = String(raw || "").split("\n")
  for (var i = 0; i < lines.length; i++) {
    var idx = lines[i].indexOf("\t")
    if (idx <= 0) continue
    next[lines[i].substring(0, idx)] = lines[i].substring(idx + 1).trim()
  }
  return next
}

function parseProfiles(raw, previousIndex) {
  var lines = String(raw || "").split("\n")
  var seen = {}
  var active = ""
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim()
    if (!line) continue
    var parts = line.split("\t")
    var name = parts[0]
    seen[name] = true
    if (parts[1] === "1") active = name
  }
  var list = []
  for (var j = 0; j < PROFILE_ORDER.length; j++) {
    list.push(PROFILE_ORDER[j])
  }
  for (var k in seen) {
    if (list.indexOf(k) === -1) list.push(k)
  }
  return {
    profiles: list,
    activeProfile: active || "balanced",
    profileIndex: clampIndex(previousIndex || 0, list.length)
  }
}

function profileIcon(name) {
  if (name === "power-saver") return "󰌪"
  if (name === "balanced") return "󰊚"
  if (name === "performance") return "󰓅"
  return "󰂄"
}

function batteryFraction(device) {
  return device && device.isPresent ? Math.max(0, Math.min(1, device.percentage)) : 0
}

function chargeThresholdActive(device, onBattery, states) {
  var d = device || {}
  var s = states || {}
  if (!(d && d.isPresent && !onBattery)) return false

  var fraction = batteryFraction(d)
  if (d.state === s.Discharging) return false
  if (d.state === s.PendingCharge) return true
  if (d.state === s.FullyCharged && fraction < 0.99) return true
  if (d.state !== s.Charging || fraction >= 0.99) return false

  return Number(d.changeRate || 0) <= 0.2 || Number(d.timeToFull || 0) >= 8 * 60 * 60
}

function batteryIcon(device, onBattery, states) {
  var d = device || {}
  var s = states || {}
  if (!d.isPresent) return ""

  var chargingIcons = ["󰢜", "󰂆", "󰂇", "󰂈", "󰢝", "󰂉", "󰢞", "󰂊", "󰂋", "󰂅"]
  var defaultIcons = ["󰁺", "󰁻", "󰁼", "󰁽", "󰁾", "󰁿", "󰂀", "󰂁", "󰂂", "󰁹"]
  var index = Math.max(0, Math.min(9, Math.floor(d.percentage * 10)))
  var threshold = chargeThresholdActive(d, onBattery, s)

  if (threshold) return chargingIcons[index]
  if (d.state === s.FullyCharged) return "󰂅"
  if (!onBattery) return chargingIcons[index]
  return defaultIcons[index]
}

function modeLabel(device, onBattery, states) {
  var d = device || {}
  if (!d.isPresent) return ""

  var percentage = d.isPresent ? d.percentage : 0
  if (chargeThresholdActive(d, onBattery, states)) return "Threshold"
  if (onBattery) return "On battery"
  if (!onBattery && percentage >= 1) return "Fully charged"
  return "Charging"
}

function formatBarLabel(pct, watts, showPercentage, showWatts) {
  var parts = []
  if (showPercentage && pct) parts.push(String(pct))
  if (showWatts && watts) parts.push(String(watts))
  return parts.join("/")
}

if (typeof module !== "undefined") {
  module.exports = {
    PROFILE_ORDER: PROFILE_ORDER,
    clampIndex: clampIndex,
    selectProfileIndex: selectProfileIndex,
    nextProfile: nextProfile,
    parseKeyValue: parseKeyValue,
    parseProfiles: parseProfiles,
    profileIcon: profileIcon,
    batteryFraction: batteryFraction,
    chargeThresholdActive: chargeThresholdActive,
    batteryIcon: batteryIcon,
    modeLabel: modeLabel,
    formatBarLabel: formatBarLabel
  }
}
