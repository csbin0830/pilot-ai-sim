(() => {
  const MIN_ALTITUDE = 0;
  const MAX_ALTITUDE = 99999;
  const STEP_METERS = 10;
  const AUTO_SWITCH_ALTITUDE = 150;
  const CAUTION_ALTITUDE = 150;
  const WARNING_ALTITUDE = 100;

  const state = {
    altitude: 1000,
    unit: "m",
    verticalSpeed: 0,
  };

  let vsTimer = null;

  const ledDigits = document.getElementById("led-digits");
  const ledUnit = document.getElementById("led-unit");
  const btnKm = document.getElementById("btn-km");
  const btnM = document.getElementById("btn-m");
  const btnInc = document.getElementById("btn-inc");
  const btnDec = document.getElementById("btn-dec");
  const altitudeInput = document.getElementById("altitude-input");
  const btnApply = document.getElementById("btn-apply");
  const rowAltitude = document.getElementById("row-altitude");
  const rowVs = document.getElementById("row-vs");
  const rowUnit = document.getElementById("row-unit");
  const statusBox = document.getElementById("status-box");
  const statusText = document.getElementById("status-text");
  const statusDetail = document.getElementById("status-detail");
  const alertStack = document.getElementById("alert-stack");

  function clampAltitude(value) {
    const n = Math.round(Number(value));
    if (!Number.isFinite(n)) {
      return null;
    }
    return Math.min(MAX_ALTITUDE, Math.max(MIN_ALTITUDE, n));
  }

  function applyAutoUnitSwitch() {
    if (state.altitude <= AUTO_SWITCH_ALTITUDE) {
      state.unit = "m";
    }
  }

  function getSystemStatus() {
    if (state.altitude <= WARNING_ALTITUDE) {
      return {
        level: "warning",
        label: "WARNING",
        detail: "ALTITUDE WARNING",
        alerts: [
          { level: "warn", title: "ALTITUDE WARNING", body: "ALT: " + state.altitude + " m" },
        ],
      };
    }
    if (state.altitude <= CAUTION_ALTITUDE) {
      return {
        level: "caution",
        label: "CAUTION",
        detail: "LOW ALTITUDE",
        alerts: [
          { level: "caution", title: "LOW ALTITUDE", body: "ALT: " + state.altitude + " m" },
        ],
      };
    }
    return {
      level: "normal",
      label: "NORMAL",
      detail: "",
      alerts: [],
    };
  }

  function formatAltitude(unit) {
    if (unit === "km") {
      return (state.altitude / 1000).toFixed(3) + " km";
    }
    return String(state.altitude) + " m";
  }

  function formatDisplay() {
    if (state.unit === "km") {
      return {
        value: (state.altitude / 1000).toFixed(3),
        unit: "km",
      };
    }
    return {
      value: String(state.altitude),
      unit: "m",
    };
  }

  const DIGIT_SEGS = {
    "0": "abcdef",
    "1": "bc",
    "2": "abged",
    "3": "abcdg",
    "4": "fgbc",
    "5": "afgcd",
    "6": "afgedc",
    "7": "abc",
    "8": "abcdefg",
    "9": "abfgcd",
  };

  function renderLed(value) {
    ledDigits.replaceChildren();
    String(value).split("").forEach((ch) => {
      if (ch === ".") {
        const dot = document.createElement("span");
        dot.className = "led-dot on";
        ledDigits.appendChild(dot);
        return;
      }
      const on = DIGIT_SEGS[ch] || "";
      const digit = document.createElement("span");
      digit.className = "led-digit";
      "abcdefg".split("").forEach((seg) => {
        const el = document.createElement("span");
        const hv = "agd".indexOf(seg) >= 0 ? " h" : " v";
        el.className = "seg" + hv + " " + seg + (on.indexOf(seg) >= 0 ? " on" : "");
        digit.appendChild(el);
      });
      ledDigits.appendChild(digit);
    });
  }

  function formatVs(value) {
    const sign = value > 0 ? "+" : "";
    return sign + String(value) + " m/s";
  }

  function setVerticalSpeed(deltaMeters) {
    state.verticalSpeed = deltaMeters;
    window.clearTimeout(vsTimer);
    vsTimer = window.setTimeout(() => {
      state.verticalSpeed = 0;
      render();
    }, 1200);
  }

  function renderAlerts(alerts) {
    alertStack.replaceChildren();
    alerts.forEach((alert) => {
      const el = document.createElement("div");
      el.className = "alert-banner " + alert.level;
      const title = document.createElement("strong");
      title.textContent = "⚠ " + alert.title;
      el.append(title, document.createElement("br"), document.createTextNode(alert.body));
      alertStack.appendChild(el);
    });
  }

  function render() {
    const display = formatDisplay();
    renderLed(display.value);
    ledUnit.textContent = display.unit;
    ledDigits.parentElement.setAttribute("aria-label", display.value + " " + display.unit);

    const kmOn = state.unit === "km";
    const mOn = state.unit === "m";
    btnKm.classList.toggle("on", kmOn);
    btnM.classList.toggle("on", mOn);
    btnKm.setAttribute("aria-pressed", String(kmOn));
    btnM.setAttribute("aria-pressed", String(mOn));

    rowAltitude.textContent = formatAltitude(state.unit);
    rowVs.textContent = formatVs(state.verticalSpeed);
    rowUnit.textContent = state.unit.toUpperCase();

    const status = getSystemStatus();
    statusText.textContent = status.label;
    statusText.className = "status-text status-" + status.level;
    statusDetail.textContent = status.detail;
    statusBox.dataset.level = status.level;
    renderAlerts(status.alerts);

    altitudeInput.value = String(state.altitude);
  }

  function setAltitude(value, vsDelta) {
    const next = clampAltitude(value);
    if (next === null) {
      return;
    }
    const prev = state.altitude;
    state.altitude = next;
    applyAutoUnitSwitch();
    if (typeof vsDelta === "number") {
      setVerticalSpeed(vsDelta);
    } else if (next !== prev) {
      setVerticalSpeed(next - prev);
    }
    render();
  }

  function setUnit(unit) {
    if (unit === "km" && state.altitude <= AUTO_SWITCH_ALTITUDE) {
      state.unit = "m";
    } else {
      state.unit = unit;
    }
    render();
  }

  function applyTestInput() {
    setAltitude(altitudeInput.value);
  }

  btnKm.addEventListener("click", () => setUnit("km"));
  btnM.addEventListener("click", () => setUnit("m"));
  btnInc.addEventListener("click", () => setAltitude(state.altitude + STEP_METERS, STEP_METERS));
  btnDec.addEventListener("click", () => setAltitude(state.altitude - STEP_METERS, -STEP_METERS));
  btnApply.addEventListener("click", applyTestInput);
  altitudeInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      applyTestInput();
    }
  });

  render();
})();
