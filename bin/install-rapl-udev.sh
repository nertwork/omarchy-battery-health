#!/usr/bin/env bash
set -euo pipefail

RULE_PATH="/etc/udev/rules.d/99-intel-rapl-permissions.rules"
RULE_CONTENT='# Ensure Intel RAPL energy_uj counters are readable regardless of boot race with systemd-tmpfiles
ACTION=="add|change", SUBSYSTEM=="powercap", KERNEL=="intel-rapl*", TEST=="energy_uj", RUN+="/usr/bin/chmod 0444 /sys%p/energy_uj"'

run_root() {
  if [[ "${EUID}" -eq 0 ]]; then
    "$@"
  else
    sudo "$@"
  fi
}

usage() {
  cat <<'EOF'
Usage: install-rapl-udev.sh [--uninstall]

Installs a udev rule granting read permission (0444) to Intel RAPL
/sys/class/powercap/intel-rapl*/energy_uj counters so nertwork.power can
report live system wattage while plugged into AC power (including across
reboots without racing systemd-tmpfiles-setup.service).

Options:
  --uninstall   Remove the udev rule and reload udev.
  -h, --help    Show this help message.
EOF
}

case "${1:-}" in
  -h|--help)
    usage
    exit 0
    ;;
  --uninstall)
    if [[ -e "$RULE_PATH" ]]; then
      run_root rm -f "$RULE_PATH"
      run_root udevadm control --reload-rules
      echo "Removed $RULE_PATH and reloaded udev rules."
    else
      echo "Nothing to remove: $RULE_PATH does not exist."
    fi
    exit 0
    ;;
  "")
    ;;
  *)
    echo "Unknown argument: $1" >&2
    usage >&2
    exit 1
    ;;
esac

if [[ ! -d /sys/class/powercap ]]; then
  echo "Warning: /sys/class/powercap not found on this system; installing rule anyway." >&2
fi

printf '%s\n' "$RULE_CONTENT" | run_root tee "$RULE_PATH" >/dev/null
run_root chmod 0644 "$RULE_PATH"
run_root udevadm control --reload-rules
run_root udevadm trigger --subsystem-match=powercap --action=change

echo "Installed $RULE_PATH and triggered powercap udev rules."
if compgen -G "/sys/class/powercap/intel-rapl*/energy_uj" >/dev/null; then
  ls -la /sys/class/powercap/intel-rapl*/energy_uj
fi
