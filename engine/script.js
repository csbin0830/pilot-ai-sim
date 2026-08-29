(() => {
  const SEGMENTS = 36;

  const ICONS = {
    n1: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.5 6.5l2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2"/></svg>',
    egt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 14.5V6.5a2 2 0 1 1 4 0v8a3.5 3.5 0 1 1-4 0Z"/><path d="M12 9.5v4"/><path d="M17 4c1 .8 1.6 1.8 1.6 3M19.2 5.2c1 .9 1.5 2 1.5 3.3"/></svg>',
    oil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 10h11l-1.2 8.2a2 2 0 0 1-2 1.8H10a2 2 0 0 1-2-1.8L7 10Z"/><path d="M9 10V7h5l2 3"/><path d="M12 16v3"/></svg>',
    fuel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="4" width="10" height="16" rx="1.5"/><path d="M15 8h2.5a2 2 0 0 1 2 2V16a2 2 0 1 1-4 0"/><path d="M8 8h4M8 12h4"/></svg>',
    temp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 14.2V5.8a2 2 0 1 1 4 0v8.4a3.4 3.4 0 1 1-4 0Z"/><path d="M12 9v5"/></svg>',
    vib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 12h3l2.2-6 3.6 12 2.4-6H21"/></svg>',
  };

  const PARAMS = [
    {
      id: "n1",
      name: "N1",
      unit: "%",
      value: 82,
      step: 1,
      min: 0,
      max: 110,
      gaugeMax: 100,
      ticks: [0, 50, 100],
      decimals: 0,
      classify(v) {
        if (v >= 100) return "warning";
        if (v > 95) return "caution";
        return "normal";
      },
      alert(v, level) {
        if (level === "normal") return null;
        return { title: "N1 HIGH", body: "N1: " + formatNumber(v, 0) + " %" };
      },
    },
    {
      id: "egt",
      name: "EGT",
      unit: "°C",
      value: 720,
      step: 10,
      min: 0,
      max: 1200,
      gaugeMax: 1000,
      ticks: [0, 500, 1000],
      decimals: 0,
      classify(v) {
        if (v > 850) return "warning";
        if (v >= 800) return "caution";
        if (v >= 500) return "normal";
        return "caution";
      },
      alert(v, level) {
        if (level === "normal") return null;
        const kind = v > 800 ? "HIGH" : "LOW";
        return { title: "EGT " + kind, body: "EGT: " + formatNumber(v, 0) + " °C" };
      },
    },
    {
      id: "oil",
      name: "OIL",
      unit: "PSI",
      value: 65,
      step: 1,
      min: 0,
      max: 100,
      gaugeMax: 100,
      ticks: [0, 40, 80, 100],
      decimals: 0,
      classify(v) {
        if (v < 30) return "warning";
        if (v < 40) return "caution";
        if (v <= 80) return "normal";
        return "caution";
      },
      alert(v, level) {
        if (level === "normal") return null;
        const kind = v < 40 ? "LOW" : "HIGH";
        return { title: "OIL PRESSURE " + kind, body: "OIL: " + formatNumber(v, 0) + " PSI" };
      },
    },
    {
      id: "fuel",
      name: "FUEL",
      unit: "%",
      value: 72,
      step: 1,
      min: 0,
      max: 100,
      gaugeMax: 100,
      ticks: [0, 50, 100],
      decimals: 0,
      classify(v) {
        if (v < 10) return "warning";
        if (v < 20) return "caution";
        return "normal";
      },
      alert(v, level) {
        if (level === "normal") return null;
        return { title: "FUEL LOW", body: "FUEL: " + formatNumber(v, 0) + " %" };
      },
    },
    {
      id: "temp",
      name: "ENGINE",
      unit: "TEMP",
      value: 85,
      step: 1,
      min: 0,
      max: 160,
      gaugeMax: 150,
      ticks: [0, 50, 100, 150],
      decimals: 0,
      unitLabel: "°C",
      classify(v) {
        if (v > 110) return "warning";
        if (v > 100) return "caution";
        if (v >= 60) return "normal";
        return "caution";
      },
      alert(v, level) {
        if (level === "normal") return null;
        const kind = v > 100 ? "HIGH" : "LOW";
        return { title: "ENGINE TEMP " + kind, body: "TEMP: " + formatNumber(v, 0) + " °C" };
      },
    },
    {
      id: "vib",
      name: "VIBRATION",
      unit: "mm/s",
      value: 1.2,
      step: 0.1,
      min: 0,
      max: 6,
      gaugeMax: 5,
      ticks: [0, 1, 2, 3, 5],
      decimals: 1,
      classify(v) {
        if (v > 4) return "warning";
        if (v > 3) return "caution";
        return "normal";
      },
      alert(v, level) {
        if (level === "normal") return null;
        return { title: "VIBRATION HIGH", body: "VIB: " + formatNumber(v, 1) + " mm/s" };
      },
    },
  ];

  const paramList = document.getElementById("param-list");
  const statusText = document.getElementById("status-text");
  const alertStack = document.getElementById("alert-stack");
  const rows = {};

  function formatNumber(value, decimals) {
    return value.toFixed(decimals);
  }

  function displayUnit(param) {
    return param.unitLabel || param.unit;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function roundToStep(value, step, decimals) {
    const rounded = Math.round(value / step) * step;
    return Number(rounded.toFixed(decimals));
  }

  function rank(level) {
    if (level === "warning") return 2;
    if (level === "caution") return 1;
    return 0;
  }

  function buildRow(param) {
    const row = document.createElement("div");
    row.className = "param-row";
    row.dataset.id = param.id;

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
    param.ticks.forEach((tick) => {
      const t = document.createElement("span");
      t.textContent = String(tick);
      scale.appendChild(t);
    });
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
    minus.type = "button";
    minus.className = "step-btn";
    minus.setAttribute("aria-label", param.name + " 감소");
    minus.textContent = "−";
    const readout = document.createElement("div");
    readout.className = "readout normal";
    const plus = document.createElement("button");
    plus.type = "button";
    plus.className = "step-btn";
    plus.setAttribute("aria-label", param.name + " 증가");
    plus.textContent = "+";
    valueBox.append(minus, readout, plus);

    minus.addEventListener("click", () => adjust(param, -param.step));
    plus.addEventListener("click", () => adjust(param, param.step));

    row.append(icon, name, gaugeWrap, valueBox);
    paramList.appendChild(row);
    rows[param.id] = { segs, readout };
  }

  function adjust(param, delta) {
    param.value = clamp(
      roundToStep(param.value + delta, param.step, param.decimals),
      param.min,
      param.max
    );
    render();
  }

  function renderGauge(param, level) {
    const filled = Math.round((param.value / param.gaugeMax) * SEGMENTS);
    rows[param.id].segs.forEach((seg, index) => {
      const on = index < filled;
      seg.className = "seg" + (on ? " on " + level : "");
    });
  }

  function render() {
    const alerts = [];
    let worst = "normal";

    PARAMS.forEach((param) => {
      const level = param.classify(param.value);
      if (rank(level) > rank(worst)) {
        worst = level;
      }
      renderGauge(param, level);
      rows[param.id].readout.className = "readout " + level;
      rows[param.id].readout.textContent =
        formatNumber(param.value, param.decimals) + " " + displayUnit(param);
      const alert = param.alert(param.value, level);
      if (alert) {
        alerts.push({ level: level === "warning" ? "warn" : "caution", ...alert });
      }
    });

    statusText.textContent = worst.toUpperCase();
    statusText.className = "status-text status-" + worst;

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

  PARAMS.forEach(buildRow);
  render();
})();
