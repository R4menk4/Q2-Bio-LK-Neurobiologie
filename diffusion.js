"use strict";

const NeuralDiffusion = (() => {
  const ui = id => document.getElementById(id);
  const scene = ui("diffusion-scene");
  const openButton = ui("diffusion-open");
  const motionButton = ui("diffusion-motion");
  const speed = ui("diffusion-speed");
  const speedValue = ui("diffusion-speed-value");
  const leftCount = ui("diffusion-left");
  const rightCount = ui("diffusion-right");
  const gateState = ui("diffusion-gate");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const width = 640;
  const height = 242;
  const chamber = { left: 18, right: 622, top: 16, bottom: 226, middle: 320 };
  const aperture = { top: 55, bottom: 187 };
  const radius = 5;
  const timeStep = 1 / 120;
  let particles;
  let opened;
  let playing;
  let remainingTime;

  function turn(particle) {
    const direction = Math.random() * Math.PI * 2;
    const speed = 140 + Math.random() * 65;
    particle.vx = Math.cos(direction) * speed;
    particle.vy = Math.sin(direction) * speed;
    particle.untilTurn = .35 + Math.random() * .85;
  }

  function reset() {
    particles = Array.from({ length: 30 }, (_, index) => {
      const row = Math.floor(index / 6) % 4;
      const col = index % 6;
      const particle = {
        x: chamber.left + 29 + col * 48 + Math.random() * 23 + (index < 24 ? 0 : 302),
        y: chamber.top + 25 + row * 49 + Math.random() * 21,
      };
      if (index >= 24) particle.y += (col % 3) * 55;
      turn(particle);
      return particle;
    });
    opened = false;
    playing = false;
    remainingTime = 0;
    openButton.disabled = false;
    motionButton.hidden = true;
    gateState.textContent = "Öffnung geschlossen";
    updateMotionButton();
    updateCounts();
    draw();
  }

  function updateCounts() {
    const left = particles.filter(particle => particle.x < chamber.middle).length;
    if (leftCount.textContent !== String(left)) {
      leftCount.textContent = String(left);
      rightCount.textContent = String(particles.length - left);
    }
  }

  function updateMotionButton() {
    motionButton.textContent = reducedMotion.matches ? "1 s weiter" : playing ? "Pausieren" : "Fortsetzen";
    ui("diffusion-speed-control")?.toggleAttribute("hidden", reducedMotion.matches);
  }

  function advance() {
    for (const particle of particles) {
      particle.untilTurn -= timeStep;
      if (particle.untilTurn <= 0) turn(particle);

      const nextY = particle.y + particle.vy * timeStep;
      if (nextY < chamber.top + radius || nextY > chamber.bottom - radius) {
        particle.vy *= -1;
      }
      const nextX = particle.x + particle.vx * timeStep;
      const crossesPartition = (particle.x < chamber.middle) !== (nextX < chamber.middle);
      const passesOpening = opened && particle.y > aperture.top + radius && particle.y < aperture.bottom - radius;
      if (nextX < chamber.left + radius || nextX > chamber.right - radius || (crossesPartition && !passesOpening)) {
        particle.vx *= -1;
      } else {
        particle.x = nextX;
      }
      particle.y += particle.vy * timeStep;
    }
  }

  function tick(milliseconds) {
    if (!playing) return;
    remainingTime += Math.min(milliseconds, 80) / 1000 * (Number(speed?.value ?? 100) / 100);
    while (remainingTime >= timeStep) {
      advance();
      remainingTime -= timeStep;
    }
    updateCounts();
    draw();
  }

  function draw() {
    if (!scene.clientWidth || !scene.clientHeight) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(scene.clientWidth * scale);
    const pixelHeight = Math.round(scene.clientHeight * scale);
    if (scene.width !== pixelWidth || scene.height !== pixelHeight) {
      scene.width = pixelWidth;
      scene.height = pixelHeight;
    }
    const ctx = scene.getContext("2d");
    ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    ctx.fillStyle = "#102c30";
    ctx.fillRect(0, 0, width, height);
    const bath = ctx.createLinearGradient(0, 0, 0, height);
    bath.addColorStop(0, "#20575a");
    bath.addColorStop(1, "#173d45");
    ctx.beginPath();
    ctx.roundRect(chamber.left, chamber.top, chamber.right - chamber.left, chamber.bottom - chamber.top, 12);
    ctx.fillStyle = bath;
    ctx.fill();
    ctx.strokeStyle = "#74a397";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(chamber.middle, chamber.top);
    ctx.lineTo(chamber.middle, aperture.top);
    ctx.moveTo(chamber.middle, aperture.bottom);
    ctx.lineTo(chamber.middle, chamber.bottom);
    ctx.strokeStyle = "#a8c8bc";
    ctx.lineWidth = 5;
    ctx.stroke();
    if (!opened) {
      ctx.beginPath();
      ctx.moveTo(chamber.middle, aperture.top);
      ctx.lineTo(chamber.middle, aperture.bottom);
      ctx.strokeStyle = "#e3b57d";
      ctx.stroke();
    }

    for (const [index, particle] of particles.entries()) {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#b4e8d6";
      ctx.fill();
      if (index === 0) {
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, radius + 3, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffe0a6";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  }

  openButton.addEventListener("click", () => {
    opened = true;
    playing = !reducedMotion.matches;
    openButton.disabled = true;
    motionButton.hidden = false;
    gateState.textContent = "Öffnung frei";
    updateMotionButton();
    motionButton.focus();
    draw();
  });
  motionButton.addEventListener("click", () => {
    if (reducedMotion.matches) {
      for (let step = 0; step < 120; step++) advance();
      updateCounts();
      draw();
    } else {
      playing = !playing;
      updateMotionButton();
    }
  });
  speed?.addEventListener("input", () => {
    speedValue.textContent = speed.value + " %";
    speed.setAttribute("aria-valuetext", speed.value + " Prozent des normalen Tempos");
  });
  ui("diffusion-reset").addEventListener("click", reset);
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) playing = false;
    updateMotionButton();
  });
  const resize = new ResizeObserver(draw);
  resize.observe(scene);
  reset();

  return { draw, tick };
})();

