"use strict";

const NeuralVisuals = (() => {
  const palette = { sodium: "#ffba78", potassium: "#74dfd1", chloride: "#d9b8ff", anions: "#b6d2fb" };
  const TAU = Math.PI * 2;

  function surface(canvas) {
    const ctx = canvas.getContext("2d");
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return null;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const pixelsWide = Math.round(width * scale);
    const pixelsHigh = Math.round(height * scale);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx, width, height };
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function circle(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  function ion(ctx, x, y, radius, type, alpha = 1) {
    ctx.fillStyle = palette[type];
    ctx.globalAlpha = alpha;
    if (type === "sodium" || type === "chloride") {
      circle(ctx, x, y, radius);
    } else if (type === "anions") {
      ctx.fillRect(x - radius * .9, y - radius * .9, radius * 1.8, radius * 1.8);
    } else {
      ctx.beginPath();
      ctx.moveTo(x, y - radius * 1.17);
      ctx.lineTo(x + radius * 1.03, y);
      ctx.lineTo(x, y + radius * 1.17);
      ctx.lineTo(x - radius * 1.03, y);
      ctx.closePath();
      ctx.fill();
    }
    if (type === "chloride" || type === "anions") {
      ctx.strokeStyle = "#182c46";
      ctx.lineWidth = 1.3;
      line(ctx, x - radius * .55, y, x + radius * .55, y);
    }
    ctx.globalAlpha = 1;
  }

  function positions(count, offset) {
    return Array.from({ length: count }, (_, n) => {
      const k = n + offset;
      return [(k * .61803399) % 1, (k * .4142135624) % 1, k * 1.6];
    });
  }

  const scatters = {
    outerNa: positions(37, 3), innerNa: positions(10, 9),
    outerK: positions(22, 16), innerK: positions(37, 23),
  };

  function drawParticles(ctx, points, count, type, width, top, bottom, clock, fullCount = false) {
    const roomy = width > 540;
    for (const [px, py, seed] of points.slice(0, Math.round(count * (roomy || fullCount ? 1 : .63)))) {
      const x = 20 + px * (width - 40) + Math.sin(clock * .9 + seed) * 5;
      const y = top + py * (bottom - top) + Math.cos(clock * 1.1 + seed) * 3;
      ion(ctx, x, y, roomy ? 3.8 : 3.2, type, .56 + (Math.sin(seed) + 1) * .14);
    }
  }

  const distributionParticles = [
    { points: positions(56, 71), counts: { sodium: 27, potassium: 1, chloride: 22, anions: 6 } },
    { points: positions(56, 163), counts: { sodium: 3, potassium: 25, chloride: 2, anions: 26 } },
  ];

  function drawDistribution(ctx, width, height, middle, clock) {
    const bounds = [[12, middle - 42], [middle + 44, height - 12]];
    for (const [region, { points, counts }] of distributionParticles.entries()) {
      let start = 0;
      const [top, bottom] = bounds[region];
      for (const [ionType, count] of Object.entries(counts)) {
        drawParticles(ctx, points.slice(start, start + count), count, ionType, width, top, bottom, clock, true);
        start += count;
      }
    }
  }

  function drawPotassiumForces(ctx, width, height, middle, sample) {
    const maxLength = Math.min(87, height * .37);
    const arrows = [
      { x: width * .29, strength: sample.concentrationDrive, direction: -1, color: "#74dfd1" },
      { x: width * .71, strength: sample.electricDrive, direction: 1, color: "#e5bcff" },
    ];
    ctx.save();
    ctx.lineWidth = 3.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const { x, strength, direction, color } of arrows) {
      const length = maxLength * Math.min(1, strength / 90);
      if (length < 3) continue;
      const tail = middle - direction * length * .5;
      const tip = middle + direction * length * .5;
      const head = Math.min(11, length * .48);
      ctx.strokeStyle = "#102c30";
      ctx.lineWidth = 7;
      line(ctx, x, tail, x, tip);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.8;
      line(ctx, x, tail, x, tip);
      ctx.beginPath();
      ctx.moveTo(x - head * .63, tip - direction * head);
      ctx.lineTo(x, tip);
      ctx.lineTo(x + head * .63, tip - direction * head);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPotassiumPassage(ctx, x, middle, sample, clock) {
    const lanes = [
      { x: x - 6, direction: -1, flux: sample.outward, offset: .15 },
      { x: x + 6, direction: 1, flux: sample.inward, offset: .65 },
    ];
    for (const lane of lanes) {
      const strength = Math.min(1, lane.flux / 140);
      const count = 1 + Math.floor(3 * strength);
      for (let i = 0; i < count; i++) {
        const progress = (clock * .82 + i / count + lane.offset) % 1;
        const y = middle + lane.direction * (progress - .5) * 112;
        ion(ctx, lane.x, y, 4.2, "potassium", .64 + .32 * Math.sqrt(strength));
      }
    }
  }

  function drawSurfaceCharges(ctx, width, middle, voltage) {
    const strength = Math.min(1, Math.abs(voltage) / 85);
    if (strength < .04) return;
    ctx.save();
    ctx.globalAlpha = strength;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 17px Segoe UI, sans-serif";
    for (const fraction of [.14, .22, .30, .38, .62, .70, .78, .86]) {
      const x = width * fraction;
      if (Math.abs(x - width / 2) < 36) continue;
      ctx.fillStyle = "#ffd79f";
      ctx.fillText("+", x, middle - 34);
      ctx.fillStyle = "#e3d3ff";
      ctx.fillText("−", x, middle + 34);
    }
    ctx.restore();
  }

  function bilayer(ctx, width, middle) {
    ctx.fillStyle = "#294952";
    ctx.fillRect(0, middle - 24, width, 48);
    ctx.lineWidth = 1;
    for (let x = 8; x < width; x += 16) {
      for (const side of [-1, 1]) {
        ctx.strokeStyle = "#668889";
        line(ctx, x - 1.6, middle + side * 19, x - 3.4, middle + side * 3);
        line(ctx, x + 1.6, middle + side * 19, x + 4.1, middle + side * 5);
        ctx.fillStyle = "#97bcb2";
        circle(ctx, x, middle + side * 24, 4.2);
      }
    }
  }

  function channel(ctx, x, y, name, species, open, current, options) {
    const tint = palette[species];
    const left = -29;
    const right = 29;
    const halfGap = 2.4 + open * 13.8;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(options.widthScale ?? 1, 1);
    ctx.globalAlpha = .9;
    ctx.fillStyle = "#112c32";
    ctx.fillRect(-32, -40, 64, 80);
    ctx.globalAlpha = 1;

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      const shell = ctx.createLinearGradient(0, -39, right, 39);
      shell.addColorStop(0, tint);
      shell.addColorStop(1, species === "sodium" ? "#a86142" : "#378b89");
      ctx.fillStyle = shell;
      ctx.beginPath();
      ctx.moveTo(halfGap + 7, -39);
      ctx.quadraticCurveTo(right, -43, right, -27);
      ctx.lineTo(right, 28);
      ctx.quadraticCurveTo(right, 42, halfGap + 7, 39);
      ctx.bezierCurveTo(halfGap + 12, 19, halfGap, 12, halfGap, 0);
      ctx.bezierCurveTo(halfGap, -12, halfGap + 12, -20, halfGap + 7, -39);
      ctx.fill();
      ctx.restore();
    }

    if (open === 0) {
      ctx.strokeStyle = tint;
      ctx.lineWidth = 3;
      line(ctx, -8, 2, 8, 2);
    }

    const raw = Math.min(1, Math.abs(current) / options.fluxScale);
    // Expand the low end so the small K⁺ current during closure remains visible.
    const level = options.gated ? Math.max(.12, Math.sqrt(raw)) : raw;
    if (open > 0 && (options.gated ? current !== 0 : level > .025)) {
      const direction = Math.sign(current) * -1;
      const distance = 55;
      const start = -direction * distance;
      const end = direction * distance;
      ctx.strokeStyle = tint;
      ctx.globalAlpha = .28 + level * .65;
      ctx.lineWidth = 1.3;
      line(ctx, 0, start, 0, end);
      line(ctx, -5, end - 7 * direction, 0, end);
      line(ctx, 0, end, 5, end - 7 * direction);
      ctx.globalAlpha = 1;
      const dots = level > .48 ? 3 : 1;
      for (let i = 0; i < dots; i++) {
        const progress = (options.clock * (options.gated ? .83 : .34 + level * .75) + i / dots + .3) % 1;
        ion(ctx, 0, start + progress * (end - start), 4.1, species, options.gated ? .55 + .4 * level : .9);
      }
    }

    if (name) {
      ctx.font = "600 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const textWidth = ctx.measureText(name).width + 16;
      ctx.fillStyle = "#102c30";
      ctx.fillRect(-textWidth / 2, -72, textWidth, 20);
      ctx.fillStyle = tint;
      ctx.fillText(name, 0, -62);
    }
    ctx.restore();
  }

  function membrane(canvas, sample, { mode, outsideK, clock, block }) {
    const area = surface(canvas);
    if (!area) return;
    const { ctx, width, height } = area;
    const middle = height * .54;
    const shade = ctx.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, "#133b42");
    shade.addColorStop(.52, "#112c32");
    shade.addColorStop(1, "#173d3a");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    if (mode === "distribution") {
      drawDistribution(ctx, width, height, middle, clock);
      bilayer(ctx, width, middle);
      drawSurfaceCharges(ctx, width, middle, sample.v);
      channel(ctx, width / 2, middle, "K⁺-Kanal", "potassium", sample.potassiumOpen, 0, { clock, fluxScale: 100 });
      if (sample.potassiumOpen) {
        drawPotassiumForces(ctx, width, height, middle, sample);
        drawPotassiumPassage(ctx, width / 2, middle, sample, clock);
      }
      return;
    }
    drawParticles(ctx, scatters.outerNa, 36, "sodium", width, 14, middle - 34, clock);
    drawParticles(ctx, scatters.outerK, mode === "rest" ? 3 + outsideK * .41 : 5, "potassium", width, 12, middle - 36, clock);
    drawParticles(ctx, scatters.innerNa, 6, "sodium", width, middle + 39, height - 12, clock);
    drawParticles(ctx, scatters.innerK, 36, "potassium", width, middle + 39, height - 12, clock);
    bilayer(ctx, width, middle);

    const scale = mode === "rest" ? 20 : 375;
    if (mode === "rest") {
      channel(ctx, width * .32, middle, "Na⁺-Leckkanal", "sodium", sample.sodiumOpen, sample.sodium, { clock, fluxScale: scale });
      channel(ctx, width * .69, middle, "K⁺-Leckkanal", "potassium", 1, sample.potassium, { clock, fluxScale: scale });
    } else {
      const { sodium, potassium } = sample.channels;
      const gap = Math.min(87, width * .135);
      const widthScale = Math.min(1, (gap - 5) / 64);
      const groups = [
        ["sodium", sodium, width * .31, block === "na" ? "Na⁺-Kanäle blockiert" : "Na⁺-Kanäle"],
        ["potassium", potassium, width * .75, block === "k" ? "K⁺-Kanäle teilblockiert" : "K⁺-Kanäle"],
      ];
      for (const [species, state, center, label] of groups) {
        for (let i = 0; i < 3; i++) {
          const open = i < state.count;
          channel(ctx, center + (i - 1) * gap, middle, "", species,
            open ? .72 : 0, open ? state.current / state.count : 0,
            { clock: clock + i * .29, fluxScale: scale / 3, gated: true, widthScale });
        }
        ctx.save();
        ctx.font = "600 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const labelWidth = ctx.measureText(label).width + 16;
        ctx.fillStyle = "#102c30";
        ctx.fillRect(center - labelWidth / 2, middle - 72, labelWidth, 20);
        ctx.fillStyle = palette[species];
        ctx.fillText(label, center, middle - 62);
        ctx.restore();
      }
    }
  }

  function trace(canvas, run, elapsed, mode, reveal) {
    const area = surface(canvas);
    if (!area) return;
    const { ctx, width, height } = area;
    const rest = mode === "rest";
    const margin = { left: 44, right: 12, top: 21, bottom: 32 };
    const min = { distribution: -100, rest: -120, spike: -90 }[mode];
    const max = { distribution: 10, rest: -15, spike: 50 }[mode];
    const ticks = {
      distribution: [-100, -80, -60, -40, -20, 0],
      rest: [-120, -100, -80, -60, -40, -20],
      spike: [-80, -60, -40, -20, 0, 20, 40],
    }[mode];
    const x = t => margin.left + t / run.duration * (width - margin.left - margin.right);
    const y = v => margin.top + (max - v) / (max - min) * (height - margin.top - margin.bottom);
    const floor = height - margin.bottom;

    ctx.font = "11px Segoe UI, sans-serif";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#4a6361";
    ctx.fillText("mV", 8, 12);
    for (const v of ticks) {
      ctx.textAlign = "right";
      ctx.fillText(String(v).replace("-", "−"), margin.left - 7, y(v) + 4);
      ctx.strokeStyle = v === 0 ? "#a2b9ae" : "#e2eae6";
      line(ctx, margin.left, y(v), width - margin.right, y(v));
    }
    const distance = width < 430 ? 10 : 5;
    ctx.textAlign = "center";
    ctx.strokeStyle = "#e2eae6";
    for (let t = 0; t <= run.duration; t += distance) {
      ctx.fillText(String(t), x(t), floor + 15);
      line(ctx, x(t), margin.top, x(t), floor);
    }
    ctx.textAlign = "right";
    ctx.fillText("Zeit (ms)", width - margin.right, height - 1);

    for (const start of run.marks) {
      ctx.fillStyle = "#f3d9bd";
      ctx.globalAlpha = start <= elapsed ? .85 : .42;
      ctx.fillRect(x(start), margin.top, x(start + 1) - x(start), floor - margin.top);
      ctx.globalAlpha = 1;
    }
    if (rest) {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "#619786";
      line(ctx, margin.left, y(run.target), width - margin.right, y(run.target));
      ctx.setLineDash([]);
    }

    const last = NeuralModel.sampleAt(run, elapsed);
    ctx.save();
    ctx.beginPath();
    ctx.rect(margin.left - 3, margin.top - 3, width - margin.left - margin.right + 6, floor - margin.top + 6);
    ctx.clip();
    ctx.strokeStyle = "#126452";
    ctx.lineWidth = 2.4;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x(0), y(run.samples[0].v));
    for (const sample of run.samples) {
      if (!reveal && sample.t > last.t) break;
      ctx.lineTo(x(sample.t), y(sample.v));
    }
    ctx.stroke();
    if (mode === "spike" && elapsed < run.duration) {
      ctx.strokeStyle = "#749d91";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      line(ctx, x(last.t), margin.top, x(last.t), floor);
      ctx.setLineDash([]);
    }
    ctx.fillStyle = "#126452";
    circle(ctx, x(last.t), y(last.v), 3.5);
    ctx.restore();
  }

  return { membrane, trace };
})();
