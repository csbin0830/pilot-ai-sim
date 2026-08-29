(() => {
  const SWEEP_MS = 6400;

  const WEATHER_ICONS = {
    LIGHT:
      '<svg viewBox="0 0 48 36"><path d="M16 18a8 8 0 0 1 15.2-2.4A7 7 0 0 1 38 24H14a6 6 0 0 1 2-6Z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    MODERATE:
      '<svg viewBox="0 0 48 36"><path d="M16 16a8 8 0 0 1 15.2-2.4A7 7 0 0 1 38 22H14a6 6 0 0 1 2-6Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M18 28v5M24 27v7M30 28v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    HEAVY:
      '<svg viewBox="0 0 48 36"><path d="M16 14a8 8 0 0 1 15.2-2.4A7 7 0 0 1 38 20H14a6 6 0 0 1 2-6Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M18 26l-2 6M24 25l-2 8M30 26l-2 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  };

  const state = {
    windDir: 270,
    windSpeed: 25,
    weather: "MODERATE",
    range: 40,
    radar: "ACTIVE",
  };

  const canvas = document.getElementById("radar");
  const ctx = canvas.getContext("2d");
  const alertStack = document.getElementById("alert-stack");
  const rangeValue = document.getElementById("range-value");
  const radarStatus = document.getElementById("radar-status");
  const windDirValue = document.getElementById("wind-dir-value");
  const windSpeedValue = document.getElementById("wind-speed-value");
  const weatherValue = document.getElementById("weather-value");
  const weatherIcon = document.getElementById("weather-icon");
  const windArrow = document.getElementById("wind-arrow");
  const statusText = document.getElementById("status-text");

  function wrapDeg(value) {
    return ((value % 360) + 360) % 360;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function windStatus(speed) {
    if (speed >= 51) return "warning";
    if (speed >= 31) return "caution";
    return "normal";
  }

  function weatherStatus(weather) {
    if (weather === "HEAVY") return "warning";
    if (weather === "MODERATE") return "caution";
    return "normal";
  }

  function rank(level) {
    if (level === "warning") return 2;
    if (level === "caution") return 1;
    return 0;
  }

  function worst(a, b) {
    return rank(a) >= rank(b) ? a : b;
  }

  function weatherStops(weather) {
    if (weather === "HEAVY") {
      return [
        { stop: 0, color: "rgba(210, 36, 36, 0.88)" },
        { stop: 0.22, color: "rgba(255, 132, 18, 0.72)" },
        { stop: 0.5, color: "rgba(220, 210, 40, 0.5)" },
        { stop: 0.82, color: "rgba(48, 180, 78, 0.28)" },
        { stop: 1, color: "rgba(48, 180, 78, 0)" },
      ];
    }
    if (weather === "MODERATE") {
      return [
        { stop: 0, color: "rgba(220, 200, 36, 0.62)" },
        { stop: 0.42, color: "rgba(70, 190, 80, 0.38)" },
        { stop: 1, color: "rgba(48, 180, 78, 0)" },
      ];
    }
    return [
      { stop: 0, color: "rgba(56, 196, 96, 0.42)" },
      { stop: 0.55, color: "rgba(48, 170, 78, 0.18)" },
      { stop: 1, color: "rgba(48, 170, 78, 0)" },
    ];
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
    if (state.weather === "MODERATE") {
      return [{ bearing: bearing, dist: reach * 0.48, r: reach * 0.18 }];
    }
    return [{ bearing: bearing, dist: reach * 0.52, r: reach * 0.13 }];
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const size = Math.max(1, Math.floor(rect.width * dpr));
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }
  }

  function kmToPx(km, radius) {
    return (km / state.range) * radius;
  }

  function polarToXY(cx, cy, radius, bearingDeg, distKm) {
    const rad = (bearingDeg * Math.PI) / 180;
    return {
      x: cx + kmToPx(distKm, radius) * Math.sin(rad),
      y: cy - kmToPx(distKm, radius) * Math.cos(rad),
    };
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
    ctx.moveTo(-13 * scale, 0.5 * scale);
    ctx.lineTo(-2 * scale, -1.4 * scale);
    ctx.lineTo(-2 * scale, 2.6 * scale);
    ctx.lineTo(-13 * scale, 3.8 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13 * scale, 0.5 * scale);
    ctx.lineTo(2 * scale, -1.4 * scale);
    ctx.lineTo(2 * scale, 2.6 * scale);
    ctx.lineTo(13 * scale, 3.8 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawWeather(cx, cy, radius) {
    if (state.radar !== "ACTIVE") {
      return;
    }
    const stops = weatherStops(state.weather);
    weatherCells().forEach((cell) => {
      const pos = polarToXY(cx, cy, radius, cell.bearing, cell.dist);
      const r = kmToPx(cell.r, radius);
      if (r < 4) {
        return;
      }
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
    const rings = [0.25, 0.5, 0.75, 1];

    ctx.save();
    ctx.strokeStyle = "rgba(57, 211, 106, 0.55)";
    ctx.fillStyle = "rgba(57, 211, 106, 0.92)";
    ctx.lineWidth = line;
    ctx.setLineDash([5, 5]);
    ctx.font = Math.round(canvas.width * 0.03) + "px Consolas, 'Courier New', monospace";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    rings.forEach((frac) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius * frac, 0, Math.PI * 2);
      ctx.stroke();
      const km = Math.round(state.range * frac);
      ctx.fillText(String(km), cx + 7, cy - radius * frac);
    });

    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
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
    if (state.radar !== "ACTIVE") {
      return;
    }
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
    if (!ctx) {
      return;
    }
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
    weatherValue.className =
      "side-value " + (wxStatus === "warning" ? "warn" : wxStatus === "caution" ? "amber" : "green");
    weatherIcon.innerHTML = WEATHER_ICONS[state.weather];
    windArrow.style.transform = "rotate(" + (state.windDir - 90) + "deg)";

    rangeValue.textContent = state.range + " km";
    radarStatus.textContent = state.radar;
    radarStatus.className = "mini-value" + (state.radar === "ACTIVE" ? "" : " standby");

    statusText.textContent = overall.toUpperCase();
    statusText.className = "status-text status-" + overall;

    const alerts = [];
    if (wStatus !== "normal") {
      alerts.push({
        level: wStatus === "warning" ? "warn" : "caution",
        title: "HIGH WIND",
        body: "WIND SPEED: " + state.windSpeed + " kt",
      });
    }
    if (wxStatus !== "normal") {
      alerts.push({
        level: wxStatus === "warning" ? "warn" : "caution",
        title: "WEATHER WARNING",
        body: "WEATHER: " + state.weather,
      });
    }
    alertStack.replaceChildren();
    alerts.forEach((alert) => {
      const el = document.createElement("div");
      el.className = "alert-banner " + alert.level;
      const title = document.createElement("strong");
      title.textContent = "⚠ " + alert.title;
      el.append(title, document.createElement("br"), document.createTextNode(alert.body));
      alertStack.appendChild(el);
    });

    document.querySelectorAll(".wx-btn").forEach((btn) => {
      btn.classList.toggle("on", btn.dataset.wx === state.weather);
    });
    document.querySelectorAll(".range-btn").forEach((btn) => {
      btn.classList.toggle("on", Number(btn.dataset.range) === state.range);
    });
    document.querySelectorAll(".radar-btn").forEach((btn) => {
      btn.classList.toggle("on", btn.dataset.mode === state.radar);
    });
  }

  function loop(now) {
    drawRadar(now);
    window.requestAnimationFrame(loop);
  }

  document.getElementById("dir-dec").addEventListener("click", () => {
    state.windDir = wrapDeg(state.windDir - 10);
    renderHud();
  });
  document.getElementById("dir-inc").addEventListener("click", () => {
    state.windDir = wrapDeg(state.windDir + 10);
    renderHud();
  });
  document.getElementById("spd-dec").addEventListener("click", () => {
    state.windSpeed = clamp(state.windSpeed - 5, 0, 120);
    renderHud();
  });
  document.getElementById("spd-inc").addEventListener("click", () => {
    state.windSpeed = clamp(state.windSpeed + 5, 0, 120);
    renderHud();
  });
  document.querySelectorAll(".wx-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.weather = btn.dataset.wx;
      renderHud();
    });
  });
  document.querySelectorAll(".range-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.range = Number(btn.dataset.range);
      renderHud();
    });
  });
  document.querySelectorAll(".radar-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.radar = btn.dataset.mode;
      renderHud();
    });
  });

  window.addEventListener("resize", () => drawRadar(performance.now()));
  renderHud();
  window.requestAnimationFrame(loop);
})();
