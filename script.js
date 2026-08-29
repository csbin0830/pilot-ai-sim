(() => {
  function rank(level) {
    if (level === "warning") return 2;
    if (level === "caution") return 1;
    return 0;
  }

  function updateMasterStatus() {
    const nodes = [
      document.getElementById("alt-status-text"),
      document.getElementById("eng-status-text"),
      document.getElementById("wx-status-text"),
    ];
    let worst = "normal";
    nodes.forEach((node) => {
      if (!node) return;
      const level = (node.textContent || "normal").trim().toLowerCase();
      if (rank(level) > rank(worst)) worst = level;
    });
    const master = document.getElementById("master-status");
    master.textContent = worst.toUpperCase();
    master.className = "status-text status-" + worst;
  }

  window.updateMasterStatus = updateMasterStatus;

  function pushAlerts(stack, alerts) {
    stack.replaceChildren();
    alerts.forEach((alert) => {
      const el = document.createElement("div");
      el.className = "alert-banner " + alert.level;
      const title = document.createElement("strong");
      title.textContent = "⚠ " + alert.title;
      el.append(title, document.createElement("br"), document.createTextNode(alert.body));
      stack.appendChild(el);
    });
  }

  (function altitudeSim() {
    const MIN_ALTITUDE = 0;
    const MAX_ALTITUDE = 99999;
    const STEP_METERS = 10;
    const AUTO_SWITCH_ALTITUDE = 150;
    const CAUTION_ALTITUDE = 150;
    const WARNING_ALTITUDE = 100;
    const state = { altitude: 1000, unit: "m", verticalSpeed: 0 };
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
    const statusBox = document.getElementById("alt-status-box");
    const statusText = document.getElementById("alt-status-text");
    const statusDetail = document.getElementById("alt-status-detail");
    const alertStack = document.getElementById("alt-alerts");
    const DIGIT_SEGS = {
      "0": "abcdef", "1": "bc", "2": "abged", "3": "abcdg", "4": "fgbc",
      "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abfgcd",
    };

    function clampAltitude(value) {
      const n = Math.round(Number(value));
      if (!Number.isFinite(n)) return null;
      return Math.min(MAX_ALTITUDE, Math.max(MIN_ALTITUDE, n));
    }

    function applyAutoUnitSwitch() {
      if (state.altitude <= AUTO_SWITCH_ALTITUDE) state.unit = "m";
    }

    function getSystemStatus() {
      if (state.altitude <= WARNING_ALTITUDE) {
        return { level: "warning", label: "WARNING", detail: "ALTITUDE WARNING",
          alerts: [{ level: "warn", title: "ALTITUDE WARNING", body: "ALT: " + state.altitude + " m" }] };
      }
      if (state.altitude <= CAUTION_ALTITUDE) {
        return { level: "caution", label: "CAUTION", detail: "LOW ALTITUDE",
          alerts: [{ level: "caution", title: "LOW ALTITUDE", body: "ALT: " + state.altitude + " m" }] };
      }
      return { level: "normal", label: "NORMAL", detail: "", alerts: [] };
    }

    function formatAltitude(unit) {
      return unit === "km" ? (state.altitude / 1000).toFixed(3) + " km" : String(state.altitude) + " m";
    }

    function formatDisplay() {
      return state.unit === "km"
        ? { value: (state.altitude / 1000).toFixed(3), unit: "km" }
        : { value: String(state.altitude), unit: "m" };
    }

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
          el.className = "seg" + ("agd".indexOf(seg) >= 0 ? " h " : " v ") + seg + (on.indexOf(seg) >= 0 ? " on" : "");
          digit.appendChild(el);
        });
        ledDigits.appendChild(digit);
      });
    }

    function setVerticalSpeed(deltaMeters) {
      state.verticalSpeed = deltaMeters;
      window.clearTimeout(vsTimer);
      vsTimer = window.setTimeout(() => { state.verticalSpeed = 0; render(); }, 1200);
    }

    function render() {
      const display = formatDisplay();
      renderLed(display.value);
      ledUnit.textContent = display.unit;
      ledDigits.parentElement.setAttribute("aria-label", display.value + " " + display.unit);
      const kmOn = state.unit === "km";
      btnKm.classList.toggle("on", kmOn);
      btnM.classList.toggle("on", !kmOn);
      btnKm.setAttribute("aria-pressed", String(kmOn));
      btnM.setAttribute("aria-pressed", String(!kmOn));
      rowAltitude.textContent = formatAltitude(state.unit);
      rowVs.textContent = (state.verticalSpeed > 0 ? "+" : "") + String(state.verticalSpeed) + " m/s";
      rowUnit.textContent = state.unit.toUpperCase();
      const status = getSystemStatus();
      statusText.textContent = status.label;
      statusText.className = "status-text status-" + status.level;
      statusDetail.textContent = status.detail;
      statusBox.dataset.level = status.level;
      pushAlerts(alertStack, status.alerts);
      altitudeInput.value = String(state.altitude);
      updateMasterStatus();
    }

    function setAltitude(value, vsDelta) {
      const next = clampAltitude(value);
      if (next === null) return;
      const prev = state.altitude;
      state.altitude = next;
      applyAutoUnitSwitch();
      if (typeof vsDelta === "number") setVerticalSpeed(vsDelta);
      else if (next !== prev) setVerticalSpeed(next - prev);
      render();
    }

    function setUnit(unit) {
      state.unit = unit === "km" && state.altitude <= AUTO_SWITCH_ALTITUDE ? "m" : unit;
      render();
    }

    btnKm.addEventListener("click", () => setUnit("km"));
    btnM.addEventListener("click", () => setUnit("m"));
    btnInc.addEventListener("click", () => setAltitude(state.altitude + STEP_METERS, STEP_METERS));
    btnDec.addEventListener("click", () => setAltitude(state.altitude - STEP_METERS, -STEP_METERS));
    btnApply.addEventListener("click", () => setAltitude(altitudeInput.value));
    altitudeInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") setAltitude(altitudeInput.value);
    });
    render();
  })();

  (function engineSim() {
    const SEGMENTS = 28;
    const ICONS = {
      n1: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.5 6.5l2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2"/></svg>',
      egt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 14.5V6.5a2 2 0 1 1 4 0v8a3.5 3.5 0 1 1-4 0Z"/><path d="M12 9.5v4"/><path d="M17 4c1 .8 1.6 1.8 1.6 3M19.2 5.2c1 .9 1.5 2 1.5 3.3"/></svg>',
      oil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 10h11l-1.2 8.2a2 2 0 0 1-2 1.8H10a2 2 0 0 1-2-1.8L7 10Z"/><path d="M9 10V7h5l2 3"/><path d="M12 16v3"/></svg>',
      fuel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="4" width="10" height="16" rx="1.5"/><path d="M15 8h2.5a2 2 0 0 1 2 2V16a2 2 0 1 1-4 0"/><path d="M8 8h4M8 12h4"/></svg>',
      temp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 14.2V5.8a2 2 0 1 1 4 0v8.4a3.4 3.4 0 1 1-4 0Z"/><path d="M12 9v5"/></svg>',
      vib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 12h3l2.2-6 3.6 12 2.4-6H21"/></svg>',
    };
    function formatNumber(value, decimals) { return value.toFixed(decimals); }
    const PARAMS = [
      { id: "n1", name: "N1", unit: "%", value: 82, step: 1, min: 0, max: 110, gaugeMax: 100, ticks: [0, 50, 100], decimals: 0,
        classify(v) { if (v >= 100) return "warning"; if (v > 95) return "caution"; return "normal"; },
        alert(v, level) { return level === "normal" ? null : { title: "N1 HIGH", body: "N1: " + formatNumber(v, 0) + " %" }; } },
      { id: "egt", name: "EGT", unit: "°C", value: 720, step: 10, min: 0, max: 1200, gaugeMax: 1000, ticks: [0, 500, 1000], decimals: 0,
        classify(v) { if (v > 850) return "warning"; if (v >= 800) return "caution"; if (v >= 500) return "normal"; return "caution"; },
        alert(v, level) { if (level === "normal") return null; return { title: "EGT " + (v > 800 ? "HIGH" : "LOW"), body: "EGT: " + formatNumber(v, 0) + " °C" }; } },
      { id: "oil", name: "OIL", unit: "PSI", value: 65, step: 1, min: 0, max: 100, gaugeMax: 100, ticks: [0, 40, 80, 100], decimals: 0,
        classify(v) { if (v < 30) return "warning"; if (v < 40) return "caution"; if (v <= 80) return "normal"; return "caution"; },
        alert(v, level) { if (level === "normal") return null; return { title: "OIL PRESSURE " + (v < 40 ? "LOW" : "HIGH"), body: "OIL: " + formatNumber(v, 0) + " PSI" }; } },
      { id: "fuel", name: "FUEL", unit: "%", value: 72, step: 1, min: 0, max: 100, gaugeMax: 100, ticks: [0, 50, 100], decimals: 0,
        classify(v) { if (v < 10) return "warning"; if (v < 20) return "caution"; return "normal"; },
        alert(v, level) { return level === "normal" ? null : { title: "FUEL LOW", body: "FUEL: " + formatNumber(v, 0) + " %" }; } },
      { id: "temp", name: "ENGINE", unit: "TEMP", unitLabel: "°C", value: 85, step: 1, min: 0, max: 160, gaugeMax: 150, ticks: [0, 50, 100, 150], decimals: 0,
        classify(v) { if (v > 110) return "warning"; if (v > 100) return "caution"; if (v >= 60) return "normal"; return "caution"; },
        alert(v, level) { if (level === "normal") return null; return { title: "ENGINE TEMP " + (v > 100 ? "HIGH" : "LOW"), body: "TEMP: " + formatNumber(v, 0) + " °C" }; } },
      { id: "vib", name: "VIBRATION", unit: "mm/s", value: 1.2, step: 0.1, min: 0, max: 6, gaugeMax: 5, ticks: [0, 1, 2, 3, 5], decimals: 1,
        classify(v) { if (v > 4) return "warning"; if (v > 3) return "caution"; return "normal"; },
        alert(v, level) { return level === "normal" ? null : { title: "VIBRATION HIGH", body: "VIB: " + formatNumber(v, 1) + " mm/s" }; } },
    ];
    const paramList = document.getElementById("eng-param-list");
    const statusText = document.getElementById("eng-status-text");
    const alertStack = document.getElementById("eng-alerts");
    const rows = {};

    function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
    function roundToStep(value, step, decimals) { return Number((Math.round(value / step) * step).toFixed(decimals)); }
    function displayUnit(param) { return param.unitLabel || param.unit; }

    function buildRow(param) {
      const row = document.createElement("div");
      row.className = "param-row";
      const icon = document.createElement("div");
      icon.className = "param-icon";
      icon.innerHTML = ICONS[param.id];
      const name = document.createElement("div");
      name.className = "param-name";
      const unitLine = document.createElement("span");
      unitLine.textContent = param.unit;
      name.append(document.createTextNode(param.name), unitLine);
      const gaugeWrap = document.createElement("div");
      gaugeWrap.className = "gauge-wrap";
      const scale = document.createElement("div");
      scale.className = "gauge-scale";
      param.ticks.forEach((tick) => { const t = document.createElement("span"); t.textContent = String(tick); scale.appendChild(t); });
      const track = document.createElement("div");
      track.className = "gauge-track";
      const segs = [];
      for (let i = 0; i < SEGMENTS; i += 1) {
        const seg = document.createElement("span");
        seg.className = "seg";
        track.appendChild(seg);
        segs.push(seg);
      }
      gaugeWrap.append(scale, track);
      const valueBox = document.createElement("div");
      valueBox.className = "param-value";
      const minus = document.createElement("button");
      minus.type = "button"; minus.className = "step-btn"; minus.textContent = "−";
      minus.setAttribute("aria-label", param.name + " 감소");
      const readout = document.createElement("div");
      readout.className = "readout normal";
      const plus = document.createElement("button");
      plus.type = "button"; plus.className = "step-btn"; plus.textContent = "+";
      plus.setAttribute("aria-label", param.name + " 증가");
      valueBox.append(minus, readout, plus);
      minus.addEventListener("click", () => adjust(param, -param.step));
      plus.addEventListener("click", () => adjust(param, param.step));
      row.append(icon, name, gaugeWrap, valueBox);
      paramList.appendChild(row);
      rows[param.id] = { segs, readout };
    }

    function adjust(param, delta) {
      param.value = clamp(roundToStep(param.value + delta, param.step, param.decimals), param.min, param.max);
      render();
    }

    function render() {
      const alerts = [];
      let worst = "normal";
      PARAMS.forEach((param) => {
        const level = param.classify(param.value);
        if (rank(level) > rank(worst)) worst = level;
        const filled = Math.round((param.value / param.gaugeMax) * SEGMENTS);
        rows[param.id].segs.forEach((seg, index) => {
          seg.className = "seg" + (index < filled ? " on " + level : "");
        });
        rows[param.id].readout.className = "readout " + level;
        rows[param.id].readout.textContent = formatNumber(param.value, param.decimals) + " " + displayUnit(param);
        const alert = param.alert(param.value, level);
        if (alert) alerts.push({ level: level === "warning" ? "warn" : "caution", ...alert });
      });
      statusText.textContent = worst.toUpperCase();
      statusText.className = "status-text status-" + worst;
      pushAlerts(alertStack, alerts);
      updateMasterStatus();
    }

    PARAMS.forEach(buildRow);
    render();
  })();

  (function weatherSim() {
    const SWEEP_MS = 6400;
    const WEATHER_ICONS = {
      LIGHT: '<svg viewBox="0 0 48 36"><path d="M16 18a8 8 0 0 1 15.2-2.4A7 7 0 0 1 38 24H14a6 6 0 0 1 2-6Z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
      MODERATE: '<svg viewBox="0 0 48 36"><path d="M16 16a8 8 0 0 1 15.2-2.4A7 7 0 0 1 38 22H14a6 6 0 0 1 2-6Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M18 28v5M24 27v7M30 28v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      HEAVY: '<svg viewBox="0 0 48 36"><path d="M16 14a8 8 0 0 1 15.2-2.4A7 7 0 0 1 38 20H14a6 6 0 0 1 2-6Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M18 26l-2 6M24 25l-2 8M30 26l-2 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    };
    const state = { windDir: 270, windSpeed: 25, weather: "MODERATE", range: 40, radar: "ACTIVE" };
    const canvas = document.getElementById("radar");
    const ctx = canvas.getContext("2d");
    const alertStack = document.getElementById("wx-alerts");
    const rangeValue = document.getElementById("range-value");
    const radarStatus = document.getElementById("radar-status");
    const windDirValue = document.getElementById("wind-dir-value");
    const windSpeedValue = document.getElementById("wind-speed-value");
    const weatherValue = document.getElementById("weather-value");
    const weatherIcon = document.getElementById("weather-icon");
    const windArrow = document.getElementById("wind-arrow");
    const statusText = document.getElementById("wx-status-text");

    function wrapDeg(value) { return ((value % 360) + 360) % 360; }
    function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
    function windStatus(speed) { if (speed >= 51) return "warning"; if (speed >= 31) return "caution"; return "normal"; }
    function weatherStatus(weather) { if (weather === "HEAVY") return "warning"; if (weather === "MODERATE") return "caution"; return "normal"; }
    function worst(a, b) { return rank(a) >= rank(b) ? a : b; }

    function weatherStops(weather) {
      if (weather === "HEAVY") {
        return [
          { stop: 0, color: "rgba(210, 36, 36, 0.88)" }, { stop: 0.22, color: "rgba(255, 132, 18, 0.72)" },
          { stop: 0.5, color: "rgba(220, 210, 40, 0.5)" }, { stop: 0.82, color: "rgba(48, 180, 78, 0.28)" },
          { stop: 1, color: "rgba(48, 180, 78, 0)" },
        ];
      }
      if (weather === "MODERATE") {
        return [
          { stop: 0, color: "rgba(220, 200, 36, 0.62)" }, { stop: 0.42, color: "rgba(70, 190, 80, 0.38)" },
          { stop: 1, color: "rgba(48, 180, 78, 0)" },
        ];
      }
      return [{ stop: 0, color: "rgba(56, 196, 96, 0.42)" }, { stop: 1, color: "rgba(48, 170, 78, 0)" }];
    }

    function weatherCells() {
      const bearing = state.windDir;
      const reach = state.range;
      if (state.weather === "HEAVY") {
        return [
          { bearing: bearing, dist: reach * 0.42, r: reach * 0.22 },
          { bearing: wrapDeg(bearing + 18), dist: reach * 0.62, r: reach * 0.14 },
        ];
      }
      if (state.weather === "MODERATE") return [{ bearing: bearing, dist: reach * 0.48, r: reach * 0.18 }];
      return [{ bearing: bearing, dist: reach * 0.52, r: reach * 0.13 }];
    }

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const size = Math.max(1, Math.floor(rect.width * dpr));
      if (canvas.width !== size || canvas.height !== size) { canvas.width = size; canvas.height = size; }
    }

    function kmToPx(km, radius) { return (km / state.range) * radius; }
    function polarToXY(cx, cy, radius, bearingDeg, distKm) {
      const rad = (bearingDeg * Math.PI) / 180;
      return { x: cx + kmToPx(distKm, radius) * Math.sin(rad), y: cy - kmToPx(distKm, radius) * Math.cos(rad) };
    }

    function drawAircraft(cx, cy, scale) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = "#f4f6f8";
      ctx.beginPath();
      ctx.moveTo(0, -13 * scale);
      ctx.quadraticCurveTo(2.1 * scale, -11 * scale, 2.1 * scale, -5 * scale);
      ctx.lineTo(2.1 * scale, 7 * scale);
      ctx.lineTo(5.2 * scale, 12 * scale);
      ctx.lineTo(0, 9 * scale);
      ctx.lineTo(-5.2 * scale, 12 * scale);
      ctx.lineTo(-2.1 * scale, 7 * scale);
      ctx.lineTo(-2.1 * scale, -5 * scale);
      ctx.quadraticCurveTo(-2.1 * scale, -11 * scale, 0, -13 * scale);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-13 * scale, 0.5 * scale); ctx.lineTo(-2 * scale, -1.4 * scale);
      ctx.lineTo(-2 * scale, 2.6 * scale); ctx.lineTo(-13 * scale, 3.8 * scale); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(13 * scale, 0.5 * scale); ctx.lineTo(2 * scale, -1.4 * scale);
      ctx.lineTo(2 * scale, 2.6 * scale); ctx.lineTo(13 * scale, 3.8 * scale); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    function drawWeather(cx, cy, radius) {
      if (state.radar !== "ACTIVE") return;
      const stops = weatherStops(state.weather);
      weatherCells().forEach((cell) => {
        const pos = polarToXY(cx, cy, radius, cell.bearing, cell.dist);
        const r = kmToPx(cell.r, radius);
        if (r < 4) return;
        const gradient = ctx.createRadialGradient(pos.x, pos.y, r * 0.06, pos.x, pos.y, r);
        stops.forEach((band) => gradient.addColorStop(band.stop, band.color));
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
      });
    }

    function drawGrid(cx, cy, radius) {
      const line = Math.max(1, canvas.width / 420);
      ctx.save();
      ctx.strokeStyle = "rgba(57, 211, 106, 0.55)";
      ctx.fillStyle = "rgba(57, 211, 106, 0.92)";
      ctx.lineWidth = line;
      ctx.setLineDash([5, 5]);
      ctx.font = Math.round(canvas.width * 0.03) + "px Consolas, 'Courier New', monospace";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      [0.25, 0.5, 0.75, 1].forEach((frac) => {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * frac, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillText(String(Math.round(state.range * frac)), cx + 7, cy - radius * frac);
      });
      ctx.beginPath();
      ctx.moveTo(cx, cy - radius); ctx.lineTo(cx, cy + radius);
      ctx.moveTo(cx - radius, cy); ctx.lineTo(cx + radius, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    function drawScope(cx, cy, radius) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(57, 211, 106, 0.95)";
      ctx.lineWidth = Math.max(2, canvas.width / 210);
      ctx.shadowColor = "rgba(57, 211, 106, 0.45)";
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.restore();
      const cardR = radius + canvas.width * 0.042;
      ctx.save();
      ctx.fillStyle = "rgba(57, 211, 106, 0.95)";
      ctx.font = "700 " + Math.round(canvas.width * 0.044) + "px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("N", cx, cy - cardR);
      ctx.fillText("S", cx, cy + cardR);
      ctx.fillText("E", cx + cardR, cy);
      ctx.fillText("W", cx - cardR, cy);
      ctx.restore();
    }

    function drawSweep(cx, cy, radius, now) {
      if (state.radar !== "ACTIVE") return;
      const angle = ((now % SWEEP_MS) / SWEEP_MS) * Math.PI * 2 - Math.PI / 2;
      const gradient = ctx.createConicGradient(angle, cx, cy);
      gradient.addColorStop(0, "rgba(57, 211, 106, 0.22)");
      gradient.addColorStop(0.06, "rgba(57, 211, 106, 0.05)");
      gradient.addColorStop(0.1, "rgba(57, 211, 106, 0)");
      gradient.addColorStop(1, "rgba(57, 211, 106, 0)");
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.strokeStyle = "rgba(90, 255, 140, 0.85)";
      ctx.lineWidth = Math.max(1.4, canvas.width / 300);
      ctx.stroke();
    }

    function drawRadar(now) {
      if (!ctx) return;
      resizeCanvas();
      const size = canvas.width;
      const cx = size / 2;
      const cy = size / 2;
      const radius = size * 0.38;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();
      drawWeather(cx, cy, radius);
      drawSweep(cx, cy, radius, now);
      drawGrid(cx, cy, radius);
      ctx.restore();
      drawScope(cx, cy, radius);
      drawAircraft(cx, cy, size / 420);
      if (state.radar !== "ACTIVE") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function renderHud() {
      const wStatus = windStatus(state.windSpeed);
      const wxStatus = weatherStatus(state.weather);
      const overall = worst(wStatus, wxStatus);
      windDirValue.textContent = state.windDir + "°";
      windSpeedValue.textContent = state.windSpeed + " kt";
      weatherValue.textContent = state.weather;
      weatherValue.className = "side-value " + (wxStatus === "warning" ? "warn" : wxStatus === "caution" ? "amber" : "green");
      weatherIcon.innerHTML = WEATHER_ICONS[state.weather];
      windArrow.style.transform = "rotate(" + (state.windDir - 90) + "deg)";
      rangeValue.textContent = state.range + " km";
      radarStatus.textContent = state.radar;
      radarStatus.className = "mini-value" + (state.radar === "ACTIVE" ? "" : " standby");
      statusText.textContent = overall.toUpperCase();
      statusText.className = "status-text status-" + overall;
      const alerts = [];
      if (wStatus !== "normal") alerts.push({ level: wStatus === "warning" ? "warn" : "caution", title: "HIGH WIND", body: "WIND SPEED: " + state.windSpeed + " kt" });
      if (wxStatus !== "normal") alerts.push({ level: wxStatus === "warning" ? "warn" : "caution", title: "WEATHER WARNING", body: "WEATHER: " + state.weather });
      pushAlerts(alertStack, alerts);
      document.querySelectorAll(".wx-btn").forEach((btn) => btn.classList.toggle("on", btn.dataset.wx === state.weather));
      document.querySelectorAll(".range-btn").forEach((btn) => btn.classList.toggle("on", Number(btn.dataset.range) === state.range));
      document.querySelectorAll(".radar-btn").forEach((btn) => btn.classList.toggle("on", btn.dataset.mode === state.radar));
      updateMasterStatus();
    }

    document.getElementById("dir-dec").addEventListener("click", () => { state.windDir = wrapDeg(state.windDir - 10); renderHud(); });
    document.getElementById("dir-inc").addEventListener("click", () => { state.windDir = wrapDeg(state.windDir + 10); renderHud(); });
    document.getElementById("spd-dec").addEventListener("click", () => { state.windSpeed = clamp(state.windSpeed - 5, 0, 120); renderHud(); });
    document.getElementById("spd-inc").addEventListener("click", () => { state.windSpeed = clamp(state.windSpeed + 5, 0, 120); renderHud(); });
    document.querySelectorAll(".wx-btn").forEach((btn) => btn.addEventListener("click", () => { state.weather = btn.dataset.wx; renderHud(); }));
    document.querySelectorAll(".range-btn").forEach((btn) => btn.addEventListener("click", () => { state.range = Number(btn.dataset.range); renderHud(); }));
    document.querySelectorAll(".radar-btn").forEach((btn) => btn.addEventListener("click", () => { state.radar = btn.dataset.mode; renderHud(); }));
    window.addEventListener("resize", () => drawRadar(performance.now()));
    renderHud();
    window.requestAnimationFrame(function loop(now) { drawRadar(now); window.requestAnimationFrame(loop); });
  })();
})();
