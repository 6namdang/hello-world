(function () {
  var canvas = document.getElementById("attractor");
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext("2d");
  var sigma = 10;
  var rho = 28;
  var beta = 8 / 3;
  var dt = 0.006;
  var length = 2400;
  var trail = new Array(length);
  var count = 0;
  var cursor = 0;
  var state = { x: 0.1, y: 0, z: 0 };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function deriv(s) {
    return {
      x: sigma * (s.y - s.x),
      y: s.x * (rho - s.z) - s.y,
      z: s.x * s.y - beta * s.z,
    };
  }

  function shift(s, d, scale) {
    return {
      x: s.x + d.x * scale,
      y: s.y + d.y * scale,
      z: s.z + d.z * scale,
    };
  }

  function integrate() {
    var k1 = deriv(state);
    var k2 = deriv(shift(state, k1, dt / 2));
    var k3 = deriv(shift(state, k2, dt / 2));
    var k4 = deriv(shift(state, k3, dt));
    state = {
      x: state.x + ((k1.x + 2 * k2.x + 2 * k3.x + k4.x) * dt) / 6,
      y: state.y + ((k1.y + 2 * k2.y + 2 * k3.y + k4.y) * dt) / 6,
      z: state.z + ((k1.z + 2 * k2.z + 2 * k3.z + k4.z) * dt) / 6,
    };
  }

  function advance() {
    integrate();
    trail[cursor] = { x: state.x, z: state.z };
    cursor = (cursor + 1) % length;
    if (count < length) count += 1;
  }

  function point(sample, width, height) {
    var nx = (sample.x + 22) / 44;
    var nz = sample.z / 52;
    return {
      x: (0.08 + nx * 0.84) * width,
      y: (0.9 - nz * 0.8) * height,
    };
  }

  function ink() {
    var value = getComputedStyle(document.documentElement).getPropertyValue("--fg").trim();
    return value || "#1b1d20";
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var width = Math.max(1, Math.round(rect.width * ratio));
    var height = Math.max(1, Math.round(rect.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function strokeRange(start, end, alpha) {
    if (end - start < 2) return;
    var width = canvas.width;
    var height = canvas.height;
    ctx.beginPath();
    for (var i = start; i < end; i++) {
      var sample = trail[(cursor - count + i + length) % length];
      var plotted = point(sample, width, height);
      if (i === start) ctx.moveTo(plotted.x, plotted.y);
      else ctx.lineTo(plotted.x, plotted.y);
    }
    ctx.globalAlpha = alpha;
    ctx.stroke();
  }

  function draw() {
    resize();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = ink();
    ctx.lineWidth = Math.max(1.25, (window.devicePixelRatio || 1) * 1.15);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    var head = Math.min(90, count);
    strokeRange(0, count - head, 0.72);
    strokeRange(Math.max(0, count - head), count, 1);
    ctx.globalAlpha = 1;
  }

  for (var warm = 0; warm < 6000; warm++) integrate();
  for (var i = 0; i < length; i++) advance();
  draw();

  if (reduce.matches) return;

  var frame = 0;
  function tick() {
    frame = requestAnimationFrame(tick);
    if (document.hidden) return;
    for (var step = 0; step < 6; step++) advance();
    draw();
  }

  frame = requestAnimationFrame(tick);
  window.addEventListener("resize", draw);

  if ("ResizeObserver" in window) {
    new ResizeObserver(draw).observe(canvas);
  }
})();
