// World Cup 2026 — landing behaviour.
// Every Chart.js chart is emitted by make-landing.py as:
//   <canvas id="chart-XXX"></canvas>
//   <script type="application/json" class="chart-config" data-target="chart-XXX">{...}</script>
// Here we just read each config and hand it to Chart.js. No per-chart code lives in JS —
// the shape of every chart is decided in Python, so this file stays tiny and generic.

(function () {
  if (typeof Chart === "undefined") return;

  // Pull fonts/colours from the CSS so charts match the page theme.
  const css = getComputedStyle(document.documentElement);
  const ink = css.getPropertyValue("--ink").trim() || "#1b1b22";
  const muted = css.getPropertyValue("--muted").trim() || "#6c6c78";
  const line = css.getPropertyValue("--line").trim() || "#e3ddd1";

  Chart.defaults.font.family = css.getPropertyValue("--font-body").trim() ||
    "system-ui, sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.color = muted;
  Chart.defaults.borderColor = line;
  Chart.defaults.plugins.legend.display = false;

  // The numeric value of a data point, whichever axis it sits on.
  function pointValue(ctx) {
    return ctx.chart.options.indexAxis === "y" ? ctx.parsed.x : ctx.parsed.y;
  }

  // Tooltip text helpers, chosen per chart via the "_fmt" hint from Python.
  function withUnit(v, noun) {
    const singular = v === 1 && noun.endsWith("s") ? noun.slice(0, -1) : noun;
    return v + " " + singular;
  }
  function yearsAndDays(v) {
    const years = Math.floor(v);
    const days = Math.round((v - years) * 365.25);
    return days ? years + " years " + days + " days" : years + " years";
  }

  // Attach tooltip callbacks described by `fmt` (plain data, no functions in JSON).
  function applyFormat(config, fmt) {
    const plugins = (config.options.plugins = config.options.plugins || {});
    const tt = (plugins.tooltip = plugins.tooltip || {});
    tt.callbacks = tt.callbacks || {};
    if (fmt.titlePrefix || fmt.titleSuffix) {
      tt.callbacks.title = function (items) {
        return (fmt.titlePrefix || "") + items[0].label + (fmt.titleSuffix || "");
      };
    }
    if (fmt.label === "count") {
      tt.callbacks.label = function (ctx) { return withUnit(pointValue(ctx), fmt.noun); };
    } else if (fmt.label === "age_days") {
      tt.callbacks.label = function (ctx) { return yearsAndDays(pointValue(ctx)); };
    } else if (fmt.label === "num") {
      const d = fmt.decimals == null ? 1 : fmt.decimals;
      tt.callbacks.label = function (ctx) { return pointValue(ctx).toFixed(d) + " " + fmt.noun; };
    }
  }

  document.querySelectorAll("script.chart-config").forEach(function (node) {
    let config;
    try {
      config = JSON.parse(node.textContent);
    } catch (e) {
      console.error("Bad chart config for", node.dataset.target, e);
      return;
    }
    const canvas = document.getElementById(node.dataset.target);
    if (!canvas) return;

    const fmt = config._fmt;          // custom hint, not part of Chart.js
    delete config._fmt;

    // Sensible defaults shared by all charts; a chart can override via its config.
    config.options = Object.assign(
      { responsive: true, maintainAspectRatio: false },
      config.options || {}
    );
    if (fmt) applyFormat(config, fmt);

    new Chart(canvas, config);
  });
})();
