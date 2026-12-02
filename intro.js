"use strict";

const NeuralIntro = (() => {
  const ui = id => document.getElementById(id);
  const W = 760;
  const H = { neuron: 338, measurement: 425, bilayer: 330 };
  const views = Object.fromEntries([...document.querySelectorAll("[data-intro]")].map(panel => {
    const name = panel.dataset.intro;
    return [name, { panel, canvas: ui(name + "-scene") }];
  }));
  let active = "neuron";

  const neuronParts = {
    dendrites: ["Dendriten", "Die verzweigten Fortsätze nehmen an vielen Stellen Signale anderer Nervenzellen auf.", 132, 112, 55],
    soma: ["Zellkörper", "Hier liegt der Zellkern. An Dendriten und Zellkörper eintreffende Signale beeinflussen das Membranpotenzial in Richtung Axonhügel.", 255, 171, 53],
    hillock: ["Axonhügel", "Am Übergang zum Axon beginnt der Axoninitialabschnitt. Wird dort die Schwelle erreicht, entsteht ein Aktionspotenzial.", 318, 178, 21],
    axon: ["Axon", "Der lange Fortsatz leitet Aktionspotenziale vom Zellkörper zu den Endknöpfchen.", 472, 178, 75],
    myelin: ["Myelinscheide", "Die Hülle isoliert Abschnitte des Axons elektrisch. Zwischen den isolierten Abschnitten liegen Schnürringe.", 400, 178, 26],
    node: ["Ranvier-Schnürring", "Diese Lücke zwischen zwei Myelinabschnitten enthält viele spannungsabhängige Ionenkanäle. Hier wird das Aktionspotenzial jeweils neu gebildet.", 439, 178, 16],
    terminal: ["Endknöpfchen", "An der motorischen Endplatte wird das Signal mithilfe eines Botenstoffs vom Motoneuron auf die Muskelfaser übertragen.", 669, 182, 53],
  };
  const bilayerParts = {
    lipid: ["Phospholipide", "Die hydrophilen Köpfe zeigen zur wässrigen Umgebung. Die hydrophoben Schwänze liegen einander zugewandt im Inneren der Doppelschicht."],
    channel: ["Ionenkanal", "Ein geöffneter Kanal bildet eine Pore für bestimmte Ionen. Sie können entlang ihres elektrochemischen Gefälles hindurchtreten."],
    transporter: ["Transporter", "Ein Transporter bindet ein Teilchen und ändert seine Form. So kann er es auf der anderen Seite abgeben. Manche Transporter, etwa die Natrium-Kalium-Pumpe, nutzen dafür Energie."],
  };
  let neuronPart = "dendrites";
  let bilayerPart = "lipid";

  function paint(canvas, height, render) {
    const width = canvas.clientWidth;
    const displayedHeight = canvas.clientHeight;
    if (!width || !displayedHeight) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.round(width * scale);
    const bh = Math.round(displayedHeight * scale);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(bw / W, 0, 0, bh / height, 0, 0);
    ctx.clearRect(0, 0, W, height);
    render(ctx);
  }

  function rounded(ctx, x, y, w, h, r, color, outline, weight = 1) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.lineWidth = weight;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  }

  function disc(ctx, x, y, r, color, outline, weight = 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.lineWidth = weight;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  }

  function stroke(ctx, path, color, width = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(typeof path === "string" ? new Path2D(path) : path);
  }

  function fillPath(ctx, path, color, outline, weight = 1) {
    const shape = new Path2D(path);
    ctx.fillStyle = color;
    ctx.fill(shape);
    if (outline) stroke(ctx, shape, outline, weight);
  }

  function text(ctx, label, x, y, color, size = 17, align = "left", weight = 650) {
    ctx.font = weight + " " + size + "px Segoe UI, sans-serif";
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(label, x, y);
  }

  function backdrop(ctx, height) {
    const shade = ctx.createLinearGradient(0, 0, W, height);
    shade.addColorStop(0, "#18494c");
    shade.addColorStop(1, "#102e35");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, height);
    for (let x = 20; x < W; x += 22) {
      for (let y = 16; y < height; y += 22) disc(ctx, x, y, 1, "#a4c7bd32");
    }
  }

  function ring(ctx, x, y, radius) {
    ctx.save();
    ctx.setLineDash([5, 6]);
    disc(ctx, x, y, radius, "#fee1a21a", "#ffe4a3", 2);
    ctx.restore();
  }

  function neuronScene(ctx) {
    backdrop(ctx, H.neuron);
    const activeDendrites = neuronPart === "dendrites";
    const branchColor = activeDendrites ? "#9aefdc" : "#71c6b0";
    const branches = [
      ["M252 157 Q222 108 178 98 Q149 84 127 48", 11],
      ["M183 100 Q162 120 127 111 Q95 100 74 75", 7],
      ["M133 110 Q104 131 68 122 L41 101", 5],
      ["M153 73 Q168 54 164 30", 5],
      ["M224 143 Q203 112 209 61 Q212 45 234 32", 7],
      ["M209 73 Q193 55 189 42", 4],
      ["M221 171 Q172 167 141 189 Q110 213 59 210", 10],
      ["M143 187 Q112 163 71 167 L43 154", 6],
      ["M105 206 Q93 237 56 246", 6],
      ["M244 194 Q202 217 201 254 Q183 279 150 280", 8],
      ["M202 252 Q226 249 239 274 L257 289", 5],
      ["M183 270 Q176 297 151 309", 4],
    ];
    for (const [path, width] of branches) stroke(ctx, path, branchColor, width);

    const body = ctx.createLinearGradient(203, 119, 314, 233);
    body.addColorStop(0, "#9fe3c7");
    body.addColorStop(1, "#4eac98");
    fillPath(ctx, "M221 130 C234 126 237 115 251 121 C263 116 278 125 285 138 C298 141 296 157 307 166 L327 178 L303 190 C299 205 280 211 272 221 C251 225 235 215 227 200 C208 190 210 172 215 161 C207 150 214 139 221 130 Z", body, "#abf2dc", 2);
    disc(ctx, 253, 172, 20, "#3b7882", "#d0f9ee", 1.8);
    disc(ctx, 257, 166, 6, "#d4bbee");
    stroke(ctx, "M310 178 L632 178", "#eac281", neuronPart === "axon" ? 9 : 6);
    for (const x of [348, 445, 516, 587]) {
      rounded(ctx, x, 161, x === 348 ? 84 : 56, 34, 15, "#3c747f", "#88babc", 1.5);
      stroke(ctx, "M" + (x + 6) + " 172 H" + (x + (x === 348 ? 78 : 50)), "#add9d57f", 1.4);
      stroke(ctx, "M" + (x + 9) + " 182 H" + (x + (x === 348 ? 75 : 47)), "#d8d1a26d", 1.5);
    }
    for (const x of [439, 508, 579]) disc(ctx, x, 178, 4.1, "#ffe4a3");
    rounded(ctx, 692, 84, 37, 187, 15, "#9a605e6f", "#d78b83", 1.3);
    for (let y = 105; y < 258; y += 17) stroke(ctx, "M699 " + y + " H721", "#f0ac9b8a", 1.6);
    stroke(ctx, "M638 178 Q649 175 659 137 Q667 126 686 125 M639 178 Q657 178 679 179 M638 178 Q650 179 658 215 Q663 234 684 234", "#f0c886", 4.5);
    for (const [x, y] of [[686, 125], [680, 179], [684, 234]]) disc(ctx, x, y, 5.3, "#ffe1a3");
    const [, , x, y, radius] = neuronParts[neuronPart];
    ring(ctx, x, y, radius);
    stroke(ctx, "M332 248 H621 M610 241 L621 248 L610 255", "#c5e0d4", 1.8);
    text(ctx, "Erregungsleitung", 477, 273, "#d3e6e1", 17, "center");
    text(ctx, "Muskel", 712, 292, "#f5c2b0", 16, "center");
  }

  // Positions in the logical coordinates shared by drawing, pointer and keyboard input.
  const bath = { left: 18, right: 742, water: 107, bottom: 409 };
  const axon = { x: 505, y: 272, radius: 104 };
  const reference = { x: 195, y: 246 };
  const start = { x: 574, y: 140 };
  let probe = { ...start };
  let drag = null;

  function location({ x, y }) {
    if (y < bath.water) return { voltage: "—", description: "Messspitze oberhalb der Außenlösung" };
    if (Math.hypot(x - axon.x, y - axon.y) < axon.radius) {
      return { voltage: "−70 mV", description: "Messspitze im Axoninneren" };
    }
    return { voltage: "0 mV", description: "Messspitze in der Außenlösung" };
  }

  function electrode(ctx, point, from, colors) {
    const { x, y } = point;
    stroke(ctx, "M" + from + " 0 C" + from + " 48 " + x + " " + Math.max(12, y - 120) + " " + x + " " + (y - 66), colors.wire, 4);
    fillPath(ctx, "M" + (x - 6) + " " + (y - 43) + " H" + (x + 6) + " L" + x + " " + y + " Z", colors.tip, colors.wire, 1.4);
    rounded(ctx, x - 9, y - 70, 18, 30, 5, colors.grip, colors.wire, 1);
    disc(ctx, x, y, 2.4, colors.wire);
  }

  function measurementScene(ctx) {
    ctx.fillStyle = "#f4f8f6";
    ctx.fillRect(0, 0, W, H.measurement);
    rounded(ctx, bath.left, 71, bath.right - bath.left, bath.bottom - 71, 20, "#f9fcfb", "#95b6ab", 2);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bath.left + 2, 73, bath.right - bath.left - 4, bath.bottom - 75, 18);
    ctx.clip();
    const water = ctx.createLinearGradient(0, bath.water, 0, bath.bottom);
    water.addColorStop(0, "#e0f3ec");
    water.addColorStop(1, "#c4e7df");
    ctx.fillStyle = water;
    ctx.fillRect(bath.left, bath.water, bath.right - bath.left, bath.bottom - bath.water);
    stroke(ctx, "M18 107 H742", "#74aa9e", 2);
    ctx.restore();

    const interior = ctx.createLinearGradient(0, 168, 0, 376);
    interior.addColorStop(0, "#fff0cb");
    interior.addColorStop(1, "#f4d398");
    disc(ctx, axon.x, axon.y, axon.radius, interior, "#93643d", 7);
    disc(ctx, axon.x, axon.y, axon.radius - 6, "#ffffff00", "#fdf4d7", 1.8);
    text(ctx, "Außenlösung", 48, 366, "#326963", 21);
    text(ctx, "Axoninneres", axon.x, axon.y + 10, "#58452f", 22, "center");
    stroke(ctx, "M601 314 L628 340 H672", "#9d704b", 1.6);
    text(ctx, "Zellmembran", 675, 359, "#624628", 17, "center");

    stroke(ctx, "M49 185 H179", "#748d8d", 1.4);
    text(ctx, "Bezugselektrode", 49, 171, "#25454b", 18);
    electrode(ctx, reference, 172, { wire: "#304954", grip: "#527482", tip: "#99b0b4" });
    text(ctx, "Messelektrode", 711, 39, "#98473f", 18, "right");
    electrode(ctx, probe, 633, { wire: "#a7473d", grip: "#cd6659", tip: "#f0a195" });
    disc(ctx, probe.x, probe.y, drag === null ? 6.3 : 8.5, "#e7643828", "#a7473d", 1);
  }

  function moveProbe(x, y) {
    probe = {
      x: Math.max(bath.left + 12, Math.min(bath.right - 12, x)),
      y: Math.max(78, Math.min(bath.bottom - 13, y)),
    };
    const reading = location(probe);
    setText("electrode-voltage", reading.voltage);
    setText("probe-position", reading.description);
    draw("measurement");
  }

  function coordinates(event, scene) {
    const box = scene.getBoundingClientRect();
    return { x: (event.clientX - box.left) * W / box.width,
      y: (event.clientY - box.top) * H.measurement / box.height };
  }

  const measurement = views.measurement.canvas;
  measurement.addEventListener("pointerdown", event => {
    if (drag !== null || event.button > 0) return;
    const { x, y } = coordinates(event, measurement);
    const grab = Math.abs(x - probe.x) < 24 && y > probe.y - 80 && y < probe.y + 16;
    drag = { id: event.pointerId, dx: grab ? probe.x - x : 0, dy: grab ? probe.y - y : 0 };
    measurement.setPointerCapture(event.pointerId);
    measurement.dataset.dragging = "";
    moveProbe(x + drag.dx, y + drag.dy);
  });
  measurement.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const { x, y } = coordinates(event, measurement);
    moveProbe(x + drag.dx, y + drag.dy);
  });
  function dropProbe(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    delete measurement.dataset.dragging;
    draw("measurement");
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    measurement.addEventListener(event, dropProbe);
  }
  measurement.addEventListener("keydown", event => {
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    const distance = event.shiftKey ? 40 : 12;
    moveProbe(probe.x + distance * direction[0], probe.y + distance * direction[1]);
  });
  ui("reset-probe").addEventListener("click", () => moveProbe(start.x, start.y));

  function bilayerScene(ctx) {
    backdrop(ctx, H.bilayer);
    const top = 120;
    const bottom = 208;
    const gap = ctx.createLinearGradient(0, top, 0, bottom);
    gap.addColorStop(0, "#886c5362");
    gap.addColorStop(.5, "#9c6e4f80");
    gap.addColorStop(1, "#886c5362");
    rounded(ctx, 31, top, 697, bottom - top, 10, gap);
    text(ctx, "Außen", 35, 38, "#e6f3ef", 19);
    text(ctx, "Zellinneres", 35, 293, "#e6f3ef", 19);
    for (let x = 39; x < 722; x += 19) {
      for (const [y, direction] of [[top, 1], [bottom, -1]]) {
        const path = new Path2D();
        path.moveTo(x - 3, y + 5 * direction);
        path.bezierCurveTo(x - 7, y + 17 * direction, x + 2, y + 22 * direction, x - 3, y + 38 * direction);
        path.moveTo(x + 3, y + 5 * direction);
        path.quadraticCurveTo(x + 5, y + 23 * direction, x + 6, y + 36 * direction);
        stroke(ctx, path, "#e3ae72", 2.2);
        disc(ctx, x, y, 7.4, "#b8e4d7", "#eff9e8", 1);
      }
    }

    // The pore remains open through the channel. The transporter shows a pocket open to one side.
    rounded(ctx, 300, 91, 98, 149, 18, "#163b3f");
    fillPath(ctx, "M307 111 Q308 94 324 91 Q342 92 340 112 C330 144 334 187 340 220 Q342 238 326 240 Q308 238 306 221 Q300 168 307 111 Z", "#76cbbb", "#b8f5e5", 1.4);
    fillPath(ctx, "M389 111 Q388 94 374 91 Q356 92 356 112 C366 144 362 187 356 220 Q355 238 371 240 Q389 238 390 221 Q396 168 389 111 Z", "#76cbbb", "#b8f5e5", 1.4);
    for (const y of [81, 135, 174, 218, 253]) disc(ctx, 348, y, 4.5, "#ffd090");
    rounded(ctx, 507, 91, 101, 149, 22, "#163b3f");
    fillPath(ctx, "M526 96 Q541 84 545 106 Q548 126 560 130 Q574 129 574 111 Q575 91 591 95 Q609 103 605 130 Q603 150 596 165 Q590 181 598 198 Q607 221 591 234 Q573 245 551 236 Q525 241 514 226 Q505 209 516 186 Q524 162 515 142 Q508 117 526 96 Z", "#9b87bf", "#dbc6ff", 1.6);
    disc(ctx, 558, 109, 6, "#ffe2a8");
    text(ctx, "Kanal", 349, 273, "#c0f1e4", 18, "center");
    text(ctx, "Transporter", 558, 273, "#eadcff", 18, "center");

    if (bilayerPart === "lipid") {
      rounded(ctx, 81, 105, 117, 118, 8, "#fee1a217", "#ffe4a3", 2);
      stroke(ctx, "M101 90 L119 119 M185 168 L156 153", "#ffe4a3", 1.5);
      text(ctx, "Kopf", 79, 82, "#fff1bd", 16);
      text(ctx, "Schwänze", 189, 169, "#fff1bd", 16);
    } else {
      const left = bilayerPart === "channel" ? 289 : 497;
      rounded(ctx, left, 69, 119, 180, 12, "#ffd79f0b", "#ffe4a3", 2);
    }
  }

  const renderers = { neuron: neuronScene, measurement: measurementScene, bilayer: bilayerScene };
  function draw(name) {
    if (name === active && Object.hasOwn(views, name)) {
      paint(views[name].canvas, H[name], renderers[name]);
    }
  }

  function setText(id, value) {
    const element = ui(id);
    if (element.textContent !== value) element.textContent = value;
  }

  function choices(type, parts, change) {
    const items = [...document.querySelectorAll("[data-" + type + "-part]")];
    for (const item of items) item.addEventListener("click", () => {
      const key = item.dataset[type + "Part"];
      const [label, info] = parts[key];
      change(key);
      for (const button of items) button.setAttribute("aria-pressed", String(button === item));
      setText(type + "-part-label", label);
      setText(type + "-part-text", info);
      draw(type);
    });
  }

  choices("neuron", neuronParts, key => { neuronPart = key; });
  choices("bilayer", bilayerParts, key => { bilayerPart = key; });

  function show(name) {
    active = name;
    for (const [key, view] of Object.entries(views)) view.panel.hidden = key !== name;
    draw(name);
  }
  const resize = new ResizeObserver(() => draw(active));
  for (const { canvas } of Object.values(views)) resize.observe(canvas);
  show(active);

  return { show };
})();
