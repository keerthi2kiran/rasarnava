// The sea of compositions: every dot is one composition, and the view buttons regroup them.
(function () {
  "use strict";
  var SITE = "https://swarasahitya.rasarnava.org/", data = window.COLLECTION;
  var box = document.getElementById("sea"), canvas = box && box.querySelector("canvas");
  if (!data || !canvas) return;
  // Each view has its own colours, so that a change of view is plain to see. Neighbours stay apart for colour-blind readers too.
  var COLOURS = [["#b5391f", "#00899a", "#c98612", "#7a4fa3"], ["#1f5a9e", "#d9661f", "#0f8f9c", "#8a6a12", "#c23b78"],
    ["#6b2f7d", "#d0486a", "#8c2f1b", "#6f8f1a", "#17698c"], ["#1f7a4d"]], REST = "#a89a90";
  // Kannada name, English name, link. The last group of a view is everything else.
  var VIEWS = [
    [["ತೆಲುಗು", "Telugu", "lang=Telugu"], ["ಕನ್ನಡ", "Kannada", "lang=Kannada"], ["ಸಂಸ್ಕೃತ", "Sanskrit", "lang=Sanskrit"],
     ["ತಮಿಳು", "Tamil", "lang=Tamizh"], ["ಇತರ", "Other or not marked", null]],
    [["ಕೃತಿಗಳು", "Kritis", "type=Krithis"], ["ಕೀರ್ತನೆಗಳು", "Keerthanas", "type=Keerthanas"], ["ವರ್ಣಗಳು", "Varnams", "type=Varnams"],
     ["ನೋಟ್ಟುಸ್ವರಗಳು", "Nottuswaras", "type=Nottuswaras"], ["ಗೀತೆಗಳು", "Geethams", "type=Geethams"], ["ಇತರ", "Padams, pasurams, prabandhas and others", null]],
    [["ತ್ಯಾಗರಾಜರು", "Tyagaraja", "composer=Tyagaraja"], ["ಅನ್ನಮಾಚಾರ್ಯರು", "Annamacharya", "composer=Annamacharya"],
     ["ಮುತ್ತುಸ್ವಾಮಿ ದೀಕ್ಷಿತರು", "Muthuswami Dikshitar", "composer=Muthuswami%20Dikshitar"], ["ಪುರಂದರ ದಾಸರು", "Purandara Dasa", "composer=Purandara%20Dasa"],
     ["ಕನಕ ದಾಸರು", "Kanaka Dasa", "composer=Kanaka%20Dasa"], ["ಇತರರು", "Shyama Shastri and many others", null]],
    [["ಸ್ವರಲಿಪಿ ಸಹಿತ", "Lyrics with notation", "notation.html"], ["ಸಾಹಿತ್ಯ", "Lyrics", null]]
  ];
  var songs = data.songs, n = songs.length, ctx = canvas.getContext("2d"), tip = document.getElementById("sea-tip"), legend = document.getElementById("sea-legend");
  var buttons = [].slice.call(document.querySelectorAll("#sea-views button"));
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var view = 0, pitch, cells, width, height, now = new Float32Array(2 * n), from, to = new Float32Array(2 * n), grid, chosen = -1, frame, settle, first = true;
  // On phones the page itself visits one composition after another, until a finger takes over.
  var phone = matchMedia("(hover: none), (max-width: 760px)"), visit, naming, touring = false, cycling = true, PAUSE = 6000, turn = 0, ripple = null, rippling = 0;

  function group(i, v) { return +songs[i][4][v]; }
  function colour(g) { return g === VIEWS[view].length - 1 ? REST : COLOURS[view][g]; }

  // The surface of the sea: columns of dots whose heights rise and fall like waves.
  function measure() {
    width = box.clientWidth;
    pitch = width < 640 ? 6.4 : 11;
    var cols = Math.floor(width / pitch), sum = 0, i, heights = [];
    for (i = 0; i < cols; i++) {
      var x = i / cols * Math.PI * 2;
      heights.push(width < 640 ? 1 + 0.07 * Math.sin(x * 1.5 + 0.6) + 0.02 * Math.sin(x * 4 + 2)
        : 1 + 0.17 * Math.sin(x * 2.5 + 0.6) + 0.07 * Math.sin(x * 6 + 2));
      sum += heights[i];
    }
    var total = 0, placed = 0, most = 0;
    cells = [];
    for (i = 0; i < cols; i++) {
      total += heights[i] / sum * n;
      var rows = Math.round(total) - placed;
      placed += rows; most = Math.max(most, rows);
      for (var r = 0; r < rows; r++) cells.push(i, r);
    }
    height = Math.ceil(most * pitch) + 4;
    var ratio = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    canvas.style.height = height + "px";
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    cells.left = (width - cols * pitch) / 2;
  }

  function arrange() {
    var order = songs.map(function (_, i) { return i; }).sort(function (a, b) { return group(a, view) - group(b, view) || a - b; });
    grid = {};
    order.forEach(function (song, k) {
      var c = cells[2 * k], r = cells[2 * k + 1];
      to[2 * song] = cells.left + (c + 0.5) * pitch;
      to[2 * song + 1] = height - 2 - (r + 0.5) * pitch;
      grid[c + "," + r] = song;
    });
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    var radius = pitch * 0.37, front = 0, fade = 0;
    if (ripple) { front = ripple.age * 0.26; fade = 1 - ripple.age / 1100; }
    for (var g = 0; g < VIEWS[view].length; g++) {
      ctx.fillStyle = colour(g);
      ctx.beginPath();
      for (var i = 0; i < n; i++) if (group(i, view) === g) {
        var x = now[2 * i], y = now[2 * i + 1], size = radius;
        if (ripple) {
          var off = (Math.hypot(x - ripple.x, y - ripple.y) - front) / 20;
          if (off > -2.5 && off < 2.5) { var lift = fade * Math.exp(-off * off); y -= 6 * lift; size += pitch * 0.16 * lift; }
        }
        ctx.moveTo(x + size, y);
        ctx.arc(x, y, size, 0, 6.2832);
      }
      ctx.fill();
    }
    if (chosen >= 0) {
      ctx.beginPath(); ctx.arc(now[2 * chosen], now[2 * chosen + 1], radius + 3, 0, 6.2832);
      ctx.strokeStyle = "#2a211c"; ctx.lineWidth = 2; ctx.stroke();
      place();
    }
  }

  // The name goes with its dot: above it, or below when the page itself chose a dot near the top.
  function place() {
    var x = now[2 * chosen] - tip.offsetWidth / 2, y = now[2 * chosen + 1], up = y - tip.offsetHeight - 12;
    tip.style.left = Math.max(0, Math.min(width - tip.offsetWidth, x)) + "px";
    tip.style.top = (touring && up < 0 ? y + 14 : up) + "px";
  }

  // A ring of waves spreads from the chosen dot.
  function spread(i) {
    if (still.matches) return;
    var start = performance.now();
    cancelAnimationFrame(rippling);
    ripple = { x: to[2 * i], y: to[2 * i + 1], age: 0 };
    rippling = requestAnimationFrame(function step(time) {
      ripple.age = Math.max(0, time - start);
      if (ripple.age < 1100) rippling = requestAnimationFrame(step); else ripple = null;
      draw();
    });
  }

  function move() {
    cancelAnimationFrame(frame); clearTimeout(settle);
    if (first || still.matches) { now.set(to); first = false; draw(); return; }
    from = now.slice();
    var start = performance.now();
    (function step(time) {
      var t = Math.min(1, Math.max(0, (time - start) / 800)), e = 1 - Math.pow(1 - t, 3);
      for (var i = 0; i < 2 * n; i++) now[i] = from[i] + (to[i] - from[i]) * e;
      draw();
      if (t < 1) frame = requestAnimationFrame(step);
    })(start);
    // Should the browser skip frames, the dots still end in their places.
    settle = setTimeout(function () { cancelAnimationFrame(frame); now.set(to); draw(); }, 1000);
  }

  function show(v, keep) {
    if (!keep) hide();
    list(v); arrange(); move();
  }
  function list(v) {
    view = v;
    buttons.forEach(function (b, i) { b.setAttribute("aria-pressed", i === v); });
    var counts = VIEWS[v].map(function () { return 0; });
    for (var i = 0; i < n; i++) counts[group(i, v)]++;
    legend.textContent = "";
    VIEWS[v].forEach(function (item, g) {
      var li = document.createElement("li"), a = document.createElement(item[2] ? "a" : "div"), dot = document.createElement("i");
      if (item[2]) a.href = SITE + (/=/.test(item[2]) ? "index.html?" : "") + item[2];
      dot.style.background = colour(g);
      var number = document.createElement("strong"), kn = document.createElement("b"), en = document.createElement("span");
      number.textContent = counts[g].toLocaleString("en-IN"); kn.textContent = item[0]; en.textContent = item[1]; en.lang = "en";
      a.append(dot, number, kn, en); li.append(a); legend.append(li);
    });
  }
  // Room for the longest list, so that the page below does not jump when the view changes.
  function reserve() {
    var v = view, most = 0;
    legend.style.minHeight = "";
    VIEWS.forEach(function (_, i) { list(i); most = Math.max(most, legend.offsetHeight); });
    legend.style.minHeight = most + "px"; list(v);
  }

  function hide() { if (chosen >= 0) { chosen = -1; draw(); } tip.hidden = true; }
  function find(event) {
    var r = canvas.getBoundingClientRect(), c = Math.floor((event.clientX - r.left - cells.left) / pitch), row = Math.floor((height - 2 - (event.clientY - r.top)) / pitch);
    var song = grid[c + "," + row];
    return song === undefined ? -1 : song;
  }
  function point(event) {
    var i = find(event);
    if (i < 0) hide(); else if (i !== chosen) choose(i);
  }
  function choose(i) {
    chosen = i;
    var s = songs[i];
    tip.href = SITE + encodeURIComponent(s[0]) + ".html";
    tip.firstElementChild.textContent = s[1];
    tip.lastElementChild.textContent = [data.composers[s[2]], data.ragas[s[3]]].filter(Boolean).join(" · ");
    tip.hidden = false;
    draw();
  }
  // While the dots are in view the page regroups them every six seconds, time enough to read the list, until the reader picks a view.
  // On phones it also names a composition in each view.
  function run(wait) {
    clearTimeout(visit); touring = true;
    visit = setTimeout(function () {
      if (cycling) {
        show((view + 1) % VIEWS.length, true);
        if (phone.matches) nameAfter(still.matches ? 0 : 850);
        run(PAUSE);
      } else if (phone.matches) { name(); run(5000); }
    }, wait);
  }
  function nameAfter(wait) { clearTimeout(naming); naming = setTimeout(name, wait); }
  // A composition of the next group, low enough for its name to fit above it.
  function name() {
    var groups = VIEWS[view].length, found = [];
    for (var k = 0; k < groups && !found.length; k++) {
      turn = (turn + 1) % groups;
      for (var i = 0; i < n; i++) if (group(i, view) === turn && to[2 * i + 1] > height * 0.4) found.push(i);
    }
    if (found.length) { var next = found[Math.floor(Math.random() * found.length)]; choose(next); spread(next); }
  }
  function stop() { clearTimeout(visit); clearTimeout(naming); touring = false; }
  // It starts when the dots come into view, and again when the reader returns to them.
  var visible = false;
  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    if (!visible) stop();
    else if (cycling) { run(PAUSE); if (phone.matches) nameAfter(900); }
    else run(700);
  }, { threshold: 0.25 }).observe(box);
  // A mouse on the dots holds the view still.
  canvas.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") stop(); });
  canvas.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && visible) run(PAUSE); });

  // A finger sliding sideways shows each composition it passes, also when it starts on a name.
  var finger = null, slid = false;
  box.addEventListener("pointerdown", function (e) {
    slid = false;
    finger = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY, on: false };
    if (finger && tip.contains(e.target)) stop();
  });
  box.addEventListener("pointermove", function (e) {
    if (!finger || e.pointerType === "mouse") return;
    var dx = Math.abs(e.clientX - finger.x), dy = Math.abs(e.clientY - finger.y);
    if (!finger.on && dx > 6 && dx > dy) { finger.on = slid = true; stop(); box.setPointerCapture(e.pointerId); }
    if (finger.on) point(e);
  });
  ["pointerup", "pointercancel"].forEach(function (name) { box.addEventListener(name, function () { finger = null; }); });
  // The end of a slide is not a tap.
  box.addEventListener("click", function (e) { if (slid) { slid = false; e.preventDefault(); e.stopPropagation(); } }, true);

  // A mouse shows the name on hover and opens the song on a click; a finger shows the name, which is then a link.
  canvas.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") point(e); });
  canvas.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hide(); });
  canvas.addEventListener("click", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") { stop(); point(e); if (chosen >= 0) spread(chosen); return; }
    var i = find(e);
    if (i >= 0) location.href = SITE + encodeURIComponent(songs[i][0]) + ".html";
  });
  buttons.forEach(function (b, i) { b.addEventListener("click", function () { cycling = false; stop(); if (view !== i) show(i); if (visible) run(1400); }); });
  new ResizeObserver(function () { if (box.clientWidth !== width) { first = true; hide(); measure(); reserve(); arrange(); move(); } }).observe(box);
  box.hidden = false; document.getElementById("sea-views").hidden = false;
  measure(); reserve(); show(0);
  if (document.fonts) document.fonts.ready.then(reserve);
})();
