import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Model = require("../Model.js");

const STATES = {
  Charging: 1,
  Discharging: 2,
  FullyCharged: 4,
  PendingCharge: 5,
};

const CHARGING_ICONS = ["󰢜", "󰂆", "󰂇", "󰂈", "󰢝", "󰂉", "󰢞", "󰂊", "󰂋", "󰂅"];
const DEFAULT_ICONS = ["󰁺", "󰁻", "󰁼", "󰁽", "󰁾", "󰁿", "󰂀", "󰂁", "󰂂", "󰁹"];

// 1. Plugged in + charge threshold active: PendingCharge at 79%
{
  const device = { isPresent: true, percentage: 0.79, state: STATES.PendingCharge };
  assert.equal(Model.chargeThresholdActive(device, false, STATES), true);
  assert.equal(Model.modeLabel(device, false, STATES), "Threshold");
  assert.equal(Model.batteryIcon(device, false, STATES), CHARGING_ICONS[7]);
}

// 2. Plugged in + charge threshold active: FullyCharged below 99% (80%)
{
  const device = { isPresent: true, percentage: 0.80, state: STATES.FullyCharged };
  assert.equal(Model.chargeThresholdActive(device, false, STATES), true);
  assert.equal(Model.modeLabel(device, false, STATES), "Threshold");
  assert.equal(Model.batteryIcon(device, false, STATES), CHARGING_ICONS[8]);
}

// 3. Plugged in + charge threshold active: low-rate Charging (changeRate <= 0.2)
{
  const device = {
    isPresent: true,
    percentage: 0.79,
    state: STATES.Charging,
    changeRate: 0.1,
    timeToFull: 1200,
  };
  assert.equal(Model.chargeThresholdActive(device, false, STATES), true);
  assert.equal(Model.modeLabel(device, false, STATES), "Threshold");
  assert.equal(Model.batteryIcon(device, false, STATES), CHARGING_ICONS[7]);
}

// 4. Plugged in + charge threshold active: Charging with timeToFull >= 8h
{
  const device = {
    isPresent: true,
    percentage: 0.79,
    state: STATES.Charging,
    changeRate: 5.0,
    timeToFull: 8 * 60 * 60,
  };
  assert.equal(Model.chargeThresholdActive(device, false, STATES), true);
  assert.equal(Model.modeLabel(device, false, STATES), "Threshold");
  assert.equal(Model.batteryIcon(device, false, STATES), CHARGING_ICONS[7]);
}

// 5. Plugged in + normal Charging at 55%
{
  const device = {
    isPresent: true,
    percentage: 0.55,
    state: STATES.Charging,
    changeRate: 25.0,
    timeToFull: 3600,
  };
  assert.equal(Model.chargeThresholdActive(device, false, STATES), false);
  assert.equal(Model.modeLabel(device, false, STATES), "Charging");
  assert.equal(Model.batteryIcon(device, false, STATES), CHARGING_ICONS[5]);
}

// 6. Plugged in + FullyCharged at 100%
{
  const device = { isPresent: true, percentage: 1.0, state: STATES.FullyCharged };
  assert.equal(Model.chargeThresholdActive(device, false, STATES), false);
  assert.equal(Model.modeLabel(device, false, STATES), "Fully charged");
  assert.equal(Model.batteryIcon(device, false, STATES), "󰂅");
}

// 7. On battery + Discharging at 79%
{
  const device = { isPresent: true, percentage: 0.79, state: STATES.Discharging };
  assert.equal(Model.chargeThresholdActive(device, true, STATES), false);
  assert.equal(Model.modeLabel(device, true, STATES), "On battery");
  assert.equal(Model.batteryIcon(device, true, STATES), DEFAULT_ICONS[7]);
}

// 8. Missing battery
{
  const device = { isPresent: false, percentage: 0, state: STATES.Discharging };
  assert.equal(Model.chargeThresholdActive(device, false, STATES), false);
  assert.equal(Model.modeLabel(device, false, STATES), "");
  assert.equal(Model.batteryIcon(device, false, STATES), "");
}

// 9. Bar label formatting: compact slash separator when both are shown
{
  assert.equal(Model.formatBarLabel("79%", "32W", true, true), "79%/32W");
  assert.equal(Model.formatBarLabel("79%", "", true, true), "79%");
  assert.equal(Model.formatBarLabel("", "32W", true, true), "32W");
  assert.equal(Model.formatBarLabel("79%", "32W", true, false), "79%");
  assert.equal(Model.formatBarLabel("79%", "32W", false, true), "32W");
  assert.equal(Model.formatBarLabel("79%", "32W", false, false), "");
}

console.log("All Model.js unit tests passed!");
