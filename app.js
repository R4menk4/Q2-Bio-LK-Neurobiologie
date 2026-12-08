"use strict";

(() => {
  const ui = id => document.getElementById(id);
  const tabs = Array.from(document.querySelectorAll(".tab"));
  const potassiumSpeed = ui("potassium-speed");
  const number = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const decimal = value => number.format(value).replace("-", "−");
  const mv = value => decimal(value) + " mV";
  const setText = (element, value) => {
    if (element.textContent !== value) element.textContent = value;
  };
  const display = (id, value) => setText(ui(id), value);
  const defaults = NeuralModel.CONTROL;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const restingValue = NeuralModel.restTarget(defaults.outsideK, defaults.leakNa);

  const captions = {
    distribution: "Positive und negative Ionen",
    rest: "Leckkanäle und Ionenverteilung",
    spike: "Spannungsabhängige Ionenkanäle",
  };
  const chargeTrace = NeuralModel.potassiumTrace(defaults.outsideK);
  const closedTrace = {
    ...chargeTrace,
    samples: [{ ...chargeTrace.samples[0], potassium: 0, potassiumOpen: 0 }],
  };
  const stages = {
    before: { run: closedTrace, elapsed: 0, running: false },
    during: { run: chargeTrace, elapsed: 2, running: false },
    equilibrium: { run: chargeTrace, elapsed: chargeTrace.duration, running: false },
  };
  const stageButtons = document.querySelectorAll("[data-k-stage]");
  const concentration = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 3, maximumFractionDigits: 3 });

  let mode = "neuron";
  let showPotassium = false;
  const onDiffusionStep = () => mode === "distribution" && !showPotassium;
  let distribution = { ...stages.before };
  let slow = false;
  let motionClock = 0;
  let rest = {
    run: NeuralModel.restTrace(restingValue, defaults.outsideK, defaults.leakNa),
    elapsed: 30,
  };
  let spike = inactiveSpike();
  let spikeDirty = false;
  ui("motion").checked = !reduceMotion.matches;

  function readSettings() {
    return {
      strength: Number(ui("strength").value),
      block: ui("block").value,
      second: ui("second").checked,
      interval: Number(ui("interval").value),
    };
  }

  function inactiveSpike() {
    const settings = { ...readSettings(), strength: 0 };
    return {
      settings, run: NeuralModel.spikeTrace(settings), elapsed: 40,
      running: false, started: false, revealed: false,
    };
  }

  function changeRest() {
    const outsideK = Number(ui("outside-k").value);
    const leakNa = Number(ui("leak-na").value);
    const v = NeuralModel.sampleAt(rest.run, rest.elapsed).v;
    rest = { run: NeuralModel.restTrace(v, outsideK, leakNa), elapsed: 0 };
    if (reduceMotion.matches) rest.elapsed = rest.run.duration;
    display("outside-k-value", outsideK + " mmol/l");
    display("table-k", String(outsideK));
    display("leak-na-value", leakNa + " %");
  }

  function changeSpikeSettings() {
    const settings = readSettings();
    display("strength-value", settings.strength + " µA/cm²");
    display("interval-value", settings.interval + " ms");
    ui("interval-wrap").hidden = !settings.second;
    spikeDirty = spike.started && (
      settings.strength !== spike.settings.strength
      || settings.block !== spike.settings.block
      || settings.second !== spike.settings.second
      || (settings.second && settings.interval !== spike.settings.interval)
    );
  }

  function startSpike() {
    const settings = readSettings();
    const run = NeuralModel.spikeTrace(settings);
    spike = {
      settings, run, elapsed: reduceMotion.matches ? run.duration : 0,
      running: !reduceMotion.matches, started: true, revealed: reduceMotion.matches,
    };
    spikeDirty = false;
    ui("scrub").max = run.duration;
  }

  function updateExperimentPanels() {
    const diffusion = onDiffusionStep();
    const simulation = Object.hasOwn(captions, mode) && !diffusion;
    ui("diffusion-panel").hidden = !diffusion;
    ui("potassium-step").hidden = mode !== "distribution" || diffusion;
    ui("simulation-workspace").hidden = !simulation;
    ui("simulation-readings").hidden = !simulation;
    if (diffusion) NeuralDiffusion.draw();
  }

  function showDistributionStep(potassium) {
    showPotassium = potassium;
    updateExperimentPanels();
    draw();
    ui(potassium ? "potassium-heading" : "diffusion-title").focus();
  }

  function selectMode(next) {
    if (next === mode) return;
    if (mode === "spike") spike.running = false;
    mode = next;
    for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.mode === mode));
    const simulation = Object.hasOwn(captions, mode);
    updateExperimentPanels();
    NeuralIntro.show(mode);
    if (!simulation) return;
    for (const name of Object.keys(captions)) {
      ui(name + "-controls").hidden = name !== mode;
      ui(name + "-investigate").hidden = name !== mode;
    }
    const showDistribution = mode === "distribution";
    ui("negative-legend").hidden = !showDistribution;
    ui("slow").hidden = showDistribution;
    for (const field of document.querySelectorAll(".distribution-flow")) field.hidden = !showDistribution;
    ui("playback").hidden = mode !== "spike";
    display("membrane-caption", captions[mode]);
    draw();
  }

  function setPotassiumStage(stage) {
    distribution = { ...stages[stage] };
    for (const button of stageButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.kStage === stage));
    }
    draw();
  }

  function openPotassium() {
    ui("k-stages").hidden = false;
    if (reduceMotion.matches) {
      setPotassiumStage("equilibrium");
      return;
    }
    distribution = { run: chargeTrace, elapsed: 0, running: true };
    for (const button of stageButtons) button.setAttribute("aria-pressed", "false");
    draw();
  }

  function reset() {
    if (mode === "distribution") {
      ui("k-stages").hidden = true;
      setPotassiumStage("before");
    } else if (mode === "rest") {
      ui("outside-k").value = defaults.outsideK;
      ui("leak-na").value = defaults.leakNa;
      rest.run = NeuralModel.restTrace(restingValue, defaults.outsideK, defaults.leakNa);
      rest.elapsed = rest.run.duration;
      display("outside-k-value", defaults.outsideK + " mmol/l");
      display("table-k", String(defaults.outsideK));
      display("leak-na-value", defaults.leakNa + " %");
    } else {
      ui("strength").value = defaults.strength;
      ui("block").value = defaults.block;
      ui("interval").value = defaults.interval;
      ui("second").checked = false;
      spike = inactiveSpike();
      changeSpikeSettings();
    }
  }

  function flow(current, tolerance) {
    if (Math.abs(current) < tolerance) return "Kein nennenswerter Nettostrom";
    return current > 0 ? "Netto nach außen" : "Netto nach innen";
  }

  function phaseFor(sample) {
    if (mode === "distribution") {
      if (!sample.potassiumOpen) return "Ausgangsverteilung";
      return distribution.elapsed >= chargeTrace.duration ? "K⁺-Gleichgewicht" : "Ladungstrennung";
    }
    if (mode === "rest") return Math.abs(sample.v - rest.run.target) < .25 ? "Ruhezustand" : "Potenzial verändert sich";
    const { baseline, peaks, marks } = spike.run;
    if (!spike.started || !marks.length || sample.t < marks[0]) return "Ruhepotenzial";
    const recent = peaks.findLast(peak => peak.t <= sample.t);
    const upcoming = peaks.find(peak => peak.t > sample.t);
    const lastMark = marks.findLast(mark => mark <= sample.t);
    if (upcoming && upcoming.t - sample.t < 4 && sample.rate > 0 && sample.v > baseline + 1) {
      return sample.channels.sodium.recruited ? "Depolarisation" : "Annäherung an die Schwelle";
    }
    if (recent && sample.rate < -1 && sample.v > baseline - .8 && sample.t - recent.t < 8) return "Repolarisation";
    if (recent && sample.v < baseline - 1) return "Nachhyperpolarisation";
    if (lastMark !== undefined && sample.t - lastMark < 5 && (!recent || lastMark > recent.t) &&
        (sample.v > baseline + .8 || sample.t < lastMark + 1)) {
      return "Reiz ohne Aktionspotenzial";
    }
    if (recent && Math.abs(sample.v - baseline) > .3 && sample.t - recent.t < 22) {
      return "Rückkehr zum Ruhepotenzial";
    }
    return "Ruhepotenzial";
  }

  const spikePhaseText = {
    "Ruhepotenzial": "Innen ist die Membran gegenüber außen negativ. Die eingezeichneten spannungsabhängigen Kanäle sind im Ruhezustand weitgehend geschlossen. Das Ruhepotenzial hängt von der Ionenverteilung und den Leckkanälen ab.",
    "Annäherung an die Schwelle": "Der Reiz macht das Zellinnere zunächst weniger negativ. Noch vor der Schwelle können sich einzelne spannungsabhängige Na⁺-Kanäle öffnen. Der Na⁺-Einstrom macht das Innere noch weniger negativ. Dadurch öffnen sich leichter weitere Na⁺-Kanäle.",
    "Depolarisation": "Na⁺ strömt ein und verstärkt die Depolarisation. Dadurch öffnen sich rasch weitere Na⁺-Kanäle. Der stärkere Einstrom lässt die Spannung steil ansteigen. Die K⁺-Kanäle öffnen langsamer: Gegen Ende des Anstiegs kann bereits K⁺ ausströmen, während noch Na⁺ einströmt.",
    "Repolarisation": "Immer mehr Na⁺-Kanäle werden inaktiviert. Gleichzeitig sind viele verzögert geöffnete K⁺-Kanäle durchlässig. Der K⁺-Ausstrom trägt dazu bei, dass das Zellinnere wieder negativer wird. Am Anfang können sich beide Ströme noch überlappen.",
    "Nachhyperpolarisation": "Ein Teil der spannungsabhängigen K⁺-Kanäle ist noch offen, während andere schon geschlossen sind. Durch die offenen Kanäle kann K⁺ weiter ausströmen. Das Zellinnere bleibt dadurch kurz negativer als beim Ruhepotenzial. Mit der Zeit sind immer weniger K⁺-Kanäle offen und die zusätzliche K⁺-Leitfähigkeit der Membran nimmt ab.",
    "Rückkehr zum Ruhepotenzial": "Die zusätzliche K⁺-Durchlässigkeit klingt ab. Die Leckströme prägen das Potenzial wieder stärker, und die Spannung nähert sich dem Ruhewert.",
    "Reiz ohne Aktionspotenzial": "Dieser Reiz löst in diesem Versuch kein Aktionspotenzial aus. Die Spannung kann sich kurz verändern. Es kommt aber nicht zum steilen, selbstverstärkenden Anstieg. Prüfe dabei auch, ob eine Kanalblockade oder ein vorheriger Reiz eingestellt ist.",
  };

  function spikeFlow(channel, blocked) {
    if (blocked) return "Blockiert · kein Durchtritt";
    if (!channel.open) return "Schematisch geschlossen · kein Durchtritt angezeigt";
    const status = channel.closing ? "Anteil offener Kanäle sinkt · " : "Offen · ";
    return status + flow(channel.current, .5);
  }

  function updateReadings(sample) {
    display("voltage", decimal(sample.v));
    const phase = phaseFor(sample);
    display("phase", phase);
    if (mode === "distribution") {
      const open = Boolean(sample.potassiumOpen);
      const equilibrium = distribution.elapsed >= chargeTrace.duration;
      ui("k-forces").hidden = !open;
      ui("open-potassium").disabled = distribution.running;
      display("open-potassium", open ? (distribution.running ? "K⁺-Kanäle geöffnet" : "Verlauf erneut abspielen") : "K⁺-Kanäle öffnen");
      display("current-k-out", concentration.format(sample.potassiumOut));
      display("current-k-in", concentration.format(sample.potassiumIn));
      display("k-transfer", decimal(sample.transferred * 1000) + " µmol/l");
      display("na-flow", "Kein Durchtritt im Modell");
      display("k-flow", !open ? "Kanäle geschlossen" : equilibrium ? "Kein Nettostrom" : "Netto nach außen");
      display("measurement", !open
        ? "Zu Beginn sind beide Seiten elektrisch neutral."
        : equilibrium
          ? "Im Gleichgewicht begünstigt die elektrische Anziehung den Durchtritt nach innen genauso stark, wie das Konzentrationsgefälle ihn nach außen begünstigt. Pro Zeit passieren im Mittel gleich viele K⁺-Ionen den Kanal in beide Richtungen."
          : "Das Konzentrationsgefälle begünstigt weiterhin den Ausstrom. Je negativer das Zellinnere wird, desto stärker begünstigt die Spannung den Einstrom. Der Nettoausstrom nimmt ab.");
      return;
    }
    const restMode = mode === "rest";
    if (restMode) {
      display("na-flow", flow(sample.sodium, .25));
      display("k-flow", flow(sample.potassium, .25));
      display("measurement", "Berechneter Ruhewert " + mv(rest.run.target) + " · gestrichelte Linie");
      return;
    }
    const { sodium, potassium } = sample.channels;
    display("na-flow", (spike.settings.block === "na" ? "" : sodium.count + " von 3 Symbolen offen · ") +
      spikeFlow(sodium, spike.settings.block === "na"));
    display("k-flow", potassium.count + " von 3 Symbolen offen · " + spikeFlow(potassium, false));
    display("spike-phase-title", phase);
    display("spike-phase-text", spikePhaseText[phase]);

    const { started, elapsed, run, running, revealed } = spike;
    const final = elapsed >= run.duration;
    ui("play").disabled = !started;
    ui("scrub").disabled = !started;
    if (document.activeElement !== ui("scrub") || running) ui("scrub").value = started ? elapsed : 0;
    display("scrub-value", decimal(started ? elapsed : 0) + " ms");
    display("play", running ? "Pause" : final && started ? "Wiederholen" : "Abspielen");
    if (spikeDirty) {
      display("measurement", "Einstellungen geändert. Löse den Reiz für einen neuen Lauf aus.");
    } else if (started && (final || revealed)) {
      const count = run.peaks.length;
      const result = count ? count + (count === 1 ? " Aktionspotenzial" : " Aktionspotenziale") : "Kein Aktionspotenzial";
      const top = count ? " · Spitze " + mv(Math.max(...run.peaks.map(p => p.v))) : "";
      display("measurement", result + top);
    } else {
      display("measurement", started ? "Die farbigen Markierungen zeigen die Reizpulse." : "Ruhewert im Modell " + mv(run.baseline) + " · Löse einen Reiz aus.");
    }
  }

  function draw() {
    if (!Object.hasOwn(captions, mode) || onDiffusionStep()) return;
    const visible = { distribution, rest, spike }[mode];
    const sample = NeuralModel.sampleAt(visible.run, visible.elapsed);
    NeuralVisuals.membrane(ui("membrane"), sample, {
      mode,
      outsideK: Number(ui("outside-k").value),
      clock: ui("motion").checked ? motionClock : 0,
      block: spike.settings.block,
    });
    NeuralVisuals.trace(ui("trace"), visible.run, visible.elapsed, mode, mode === "spike" && spike.revealed);
    updateReadings(sample);
  }

  for (const tab of tabs) tab.addEventListener("click", () => selectMode(tab.dataset.mode));
  for (const id of ["outside-k", "leak-na"]) ui(id).addEventListener("input", changeRest);
  for (const id of ["strength", "interval"]) ui(id).addEventListener("input", changeSpikeSettings);
  for (const id of ["second", "block"]) ui(id).addEventListener("change", changeSpikeSettings);
  ui("slow").addEventListener("click", event => {
    slow = !slow;
    event.currentTarget.setAttribute("aria-pressed", String(slow));
  });
  potassiumSpeed?.addEventListener("input", () => {
    display("potassium-speed-value", potassiumSpeed.value + " %");
    potassiumSpeed.setAttribute("aria-valuetext", potassiumSpeed.value + " Prozent des normalen Tempos");
  });
  ui("reset").addEventListener("click", reset);
  ui("to-potassium").addEventListener("click", () => showDistributionStep(true));
  ui("back-to-diffusion").addEventListener("click", () => showDistributionStep(false));
  ui("open-potassium").addEventListener("click", openPotassium);
  for (const button of stageButtons) {
    button.addEventListener("click", () => setPotassiumStage(button.dataset.kStage));
  }
  ui("stimulate").addEventListener("click", startSpike);
  ui("play").addEventListener("click", () => {
    if (spike.running) {
      spike.running = false;
    } else {
      if (spike.elapsed >= spike.run.duration) spike.elapsed = 0;
      spike.running = true;
    }
  });
  ui("scrub").addEventListener("input", () => {
    spike.elapsed = Number(ui("scrub").value);
    spike.running = false;
    spike.revealed = true;
  });

  let previous = 0;
  function animate(now) {
    const delta = now - previous;
    if (delta >= 26) {
      previous = now;
      if (onDiffusionStep()) {
        NeuralDiffusion.tick(delta);
        requestAnimationFrame(animate);
        return;
      }
      const tempo = mode === "distribution" ? Number(potassiumSpeed?.value ?? 100) / 100 : (slow ? .25 : 1);
      const step = Math.min(delta, 80) * tempo;
      if (Object.hasOwn(captions, mode) && ui("motion").checked) {
        motionClock += step / 1000;
      }
      if (mode === "distribution") {
        if (distribution.running) {
          distribution.elapsed = Math.min(chargeTrace.duration, distribution.elapsed + step / 150);
          if (distribution.elapsed === chargeTrace.duration) setPotassiumStage("equilibrium");
        }
      } else if (mode === "rest") {
        rest.elapsed = Math.min(rest.run.duration, rest.elapsed + step / 47);
      } else if (spike.running) {
        spike.elapsed = Math.min(spike.run.duration, spike.elapsed + step / 103);
        if (spike.elapsed >= spike.run.duration) {
          spike.running = false;
          spike.revealed = true;
        }
      }
      draw();
    }
    requestAnimationFrame(animate);
  }

  draw();
  requestAnimationFrame(animate);
})();
