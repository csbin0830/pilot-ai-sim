(() => {
  document.addEventListener("keydown", (event) => {
    if (event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) {
      return;
    }
    if (event.key === "1") {
      window.location.href = "altitude/index.html";
    } else if (event.key === "2") {
      window.location.href = "engine/index.html";
    } else if (event.key === "3") {
      window.location.href = "weather/index.html";
    }
  });
})();
