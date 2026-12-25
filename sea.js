// The sea of compositions: every dot is one composition, and the view buttons regroup them.
(function () {
  "use strict";
  var SITE = "https://swarasahitya.rasarnava.org/", data = window.COLLECTION;
  var box = document.getElementById("sea"), canvas = box && box.querySelector("canvas");
  if (!data || !canvas) return;
  var COLOURS = ["#b5391f", "#00899a", "#c98612", "#7a4fa3", "#5c8f2f"], REST = "#a89a90";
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

  function group(i, v) { return +songs[i][4][v]; }
  function colour(g) { return g === VIEWS[view].length - 1 ? REST : COLOURS[g]; }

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
    var radius = pitch * 0.37;
    for (var g = 0; g < VIEWS[view].length; g++) {
      ctx.fillStyle = colour(g);
      ctx.beginPath();
      for (var i = 0; i < n; i++) if (group(i, view) === g) {
        ctx.moveTo(now[2 * i] + radius, now[2 * i + 1]);
        ctx.arc(now[2 * i], now[2 * i + 1], radius, 0, 6.2832);
      }
      ctx.fill();
    }
    if (chosen >= 0) {
      ctx.beginPath(); ctx.arc(now[2 * chosen], now[2 * chosen + 1], radius + 3, 0, 6.2832);
      ctx.strokeStyle = "#2a211c"; ctx.lineWidth = 2; ctx.stroke();
    }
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

  function show(v) {
    view = v; hide();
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
    arrange(); move();
  }

  function hide() { if (chosen >= 0) { chosen = -1; draw(); } tip.hidden = true; }
  function find(event) {
    var r = canvas.getBoundingClientRect(), c = Math.floor((event.clientX - r.left - cells.left) / pitch), row = Math.floor((height - 2 - (event.clientY - r.top)) / pitch);
    var song = grid[c + "," + row];
    return song === undefined ? -1 : song;
  }
  function point(event) {
    var i = find(event);
    if (i < 0) { hide(); return; }
    if (i === chosen) return;
    chosen = i; draw();
    var s = songs[i];
    tip.href = SITE + encodeURIComponent(s[0]) + ".html";
    tip.firstElementChild.textContent = s[1];
    tip.lastElementChild.textContent = [data.composers[s[2]], data.ragas[s[3]]].filter(Boolean).join(" · ");
    tip.hidden = false;
    var x = to[2 * i] - tip.offsetWidth / 2;
    tip.style.left = Math.max(0, Math.min(width - tip.offsetWidth, x)) + "px";
    tip.style.top = to[2 * i + 1] - tip.offsetHeight - 12 + "px";
  }
  // A mouse shows the name on hover and opens the song on a click; a finger shows the name, which is then a link.
  canvas.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") point(e); });
  canvas.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hide(); });
  canvas.addEventListener("click", function (e) {
    if (e.pointerType && e.pointerType !== "mouse") { point(e); return; }
    var i = find(e);
    if (i >= 0) location.href = SITE + encodeURIComponent(songs[i][0]) + ".html";
  });
  buttons.forEach(function (b, i) { b.addEventListener("click", function () { if (view !== i) show(i); }); });
  new ResizeObserver(function () { if (box.clientWidth !== width) { first = true; hide(); measure(); arrange(); move(); } }).observe(box);
  box.hidden = false; document.getElementById("sea-views").hidden = false;
  measure(); show(0);
})();
