// The strings in the top bar: scrolling sends the waves along and sets the strings vibrating, and they come to rest by themselves.
// The resting shape is that of img/strings.svg (source/make_strings.py), which shows when this script does not run.
(function () {
  "use strict";
  var bar = document.querySelector(".bar"), canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  if (!ctx) return;
  // For readers who ask for less motion the waves only follow the page, without vibrating or running on.
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  var COLOURS = ["#f0d9b0", "#ecd0a0", "#e8c78f", "#e3bb7a", "#deb067", "#d8a354", "#cf9440"], TURN = 2 * Math.PI;
  var width, scale, travel = scrollY * 0.0015, energy = 0, last = scrollY, before = 0, frame = 0;
  canvas.className = "strings"; canvas.setAttribute("aria-hidden", "true");
  bar.prepend(canvas); bar.classList.add("live");

  function measure() {
    var ratio = Math.min(devicePixelRatio || 1, 3), height = canvas.clientHeight;
    width = canvas.clientWidth; scale = height / 68;
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
    draw(0);
  }
  function draw(time) {
    var w = width / scale, shift = 720 - w / 2;
    ctx.clearRect(0, 0, w, 68);
    for (var i = 0; i < 7; i++) {
      var shake = energy * (0.6 + i * 0.25) * Math.sin(time * 0.018 + i * 0.9);
      ctx.beginPath();
      for (var p = -8; p <= w + 8; p += 8) {
        var x = p + shift;
        ctx.lineTo(p, 9 + i * 8.2 + shake * Math.sin(TURN * x / 130 + i)
          + (3.2 + i * 0.35) * Math.sin(TURN * x / 480 + 0.5 + i * 0.38 - travel) * (0.72 + 0.28 * Math.cos(TURN * x / 1440 + i * 0.2)));
      }
      ctx.strokeStyle = COLOURS[i]; ctx.lineWidth = 0.8 + i * 0.17; ctx.stroke();
    }
  }
  function step(time) {
    if (calm.matches) { travel = scrollY * 0.0015; energy = 0; frame = 0; draw(time); return; }
    var passed = Math.min(50, time - before), goal = scrollY * 0.0015;
    before = time;
    travel += (goal - travel) * (1 - Math.exp(-passed / 500));
    energy *= Math.exp(-passed / 550);
    if (energy < 0.02 && Math.abs(goal - travel) < 0.01) { energy = 0; frame = 0; draw(time); return; }
    draw(time);
    frame = requestAnimationFrame(step);
  }
  addEventListener("scroll", function () {
    energy = Math.min(0.35, energy + Math.abs(scrollY - last) / 1500); last = scrollY;
    if (!frame) { before = performance.now(); frame = requestAnimationFrame(step); }
  }, { passive: true });
  new ResizeObserver(measure).observe(canvas);
})();
