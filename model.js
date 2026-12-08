"use strict";

const NeuralModel = (() => {
  const FARADAY_FACTOR = 26.72; // RT/F in mV at 37 °C
  const REST_DURATION = 30;
  // 3 F per liter in each equal-volume compartment. Q = CV, with V in mV.
  const K_TRANSFER_PER_MV = 3 / 96485;
  const SPIKE_DURATION = 40;
  const CONTROL = { outsideK: 5, leakNa: 4, strength: 16, block: "none", interval: 5 };
  const ions = { sodiumIn: 15, sodiumOut: 145, potassiumIn: 140 };

  function restTarget(outsideK, leakNa) {
    const permeability = leakNa / 100;
    return FARADAY_FACTOR * Math.log(
      (outsideK + permeability * ions.sodiumOut)
      / (ions.potassiumIn + permeability * ions.sodiumIn),
    );
  }

  function leakCurrent(v, inside, outside, permeability) {
    const u = v / FARADAY_FACTOR;
    if (Math.abs(u) < 1e-6) return permeability * (inside - outside);
    return permeability * u * (inside - outside * Math.exp(-u)) / -Math.expm1(-u);
  }

  function restSample(t, initial, target, outsideK, leakNa) {
    const v = target + (initial - target) * Math.exp(-t / 4.5);
    return {
      t, v,
      sodium: leakCurrent(v, ions.sodiumIn, ions.sodiumOut, leakNa / 100),
      potassium: leakCurrent(v, ions.potassiumIn, outsideK, 1),
      sodiumOpen: leakNa / 20,
      potassiumOpen: 1,
    };
  }

  function restTrace(initial, outsideK, leakNa) {
    const target = restTarget(outsideK, leakNa);
    const samples = Array.from({ length: 151 }, (_, index) =>
      restSample(index / 5, initial, target, outsideK, leakNa));
    return { samples, target, duration: REST_DURATION, marks: [], peaks: [] };
  }

  function potassiumBalance(voltage, outsideK) {
    const transferred = -voltage * K_TRANSFER_PER_MV;
    const potassiumIn = ions.potassiumIn - transferred;
    const potassiumOut = outsideK + transferred;
    const concentrationDrive = FARADAY_FACTOR * Math.log(potassiumIn / potassiumOut);
    return { transferred, potassiumIn, potassiumOut, concentrationDrive };
  }

  function potassiumTrace(outsideK) {
    let target = restTarget(outsideK, 0);
    // The small transfer slightly shifts the equilibrium voltage.
    for (let iteration = 0; iteration < 4; iteration++) {
      target = -potassiumBalance(target, outsideK).concentrationDrive;
    }
    const progress = t => -Math.expm1(-t / 4.5);
    const total = progress(REST_DURATION);
    const samples = Array.from({ length: 151 }, (_, index) => {
      const t = index / 5;
      const v = t === 0 ? 0 : target * (progress(t) / total);
      const balance = potassiumBalance(v, outsideK);
      const u = v / FARADAY_FACTOR;
      const field = u === 0 ? 1 : u / -Math.expm1(-u);
      const outward = field * balance.potassiumIn;
      const inward = field * balance.potassiumOut * Math.exp(-u);
      return {
        t, v, ...balance, electricDrive: -v, outward, inward,
        potassium: outward - inward, potassiumOpen: 1,
      };
    });
    return { samples, target, duration: REST_DURATION, marks: [], peaks: [] };
  }

  // Classic Hodgkin–Huxley rates with the modern inside-relative-to-outside sign.
  function quotient(x) {
    return Math.abs(x) < 1e-7 ? 10 : x / -Math.expm1(-x / 10);
  }

  function rates(v) {
    return [
      [.1 * quotient(v + 40), 4 * Math.exp(-(v + 65) / 18)],
      [.07 * Math.exp(-(v + 65) / 20), 1 / (1 + Math.exp(-(v + 35) / 10))],
      [.01 * quotient(v + 55), .125 * Math.exp(-(v + 65) / 80)],
    ];
  }

  function initialState() {
    return [-65, ...rates(-65).map(([a, b]) => a / (a + b))];
  }

  function conductance(block) {
    return [block === "na" ? 0 : 120, block === "k" ? 27 : 36];
  }

  function currents([v, m, h, n], [gNa, gK]) {
    const sodiumOpen = m ** 3 * h * (gNa / 120);
    const potassiumOpen = n ** 4 * (gK / 36);
    return {
      sodiumOpen, potassiumOpen,
      sodium: 120 * sodiumOpen * (v - 50),
      potassium: 36 * potassiumOpen * (v + 77),
    };
  }

  function derivatives(state, current, g) {
    const v = state[0];
    const { sodium, potassium } = currents(state, g);
    return [
      current - sodium - potassium - .3 * (v + 54.387),
      ...rates(v).map(([a, b], i) => a * (1 - state[i + 1]) - b * state[i + 1]),
    ];
  }

  const dt = .025;
  function step(state, injected, g) {
    const k1 = derivatives(state, injected, g);
    const midpoint = state.map((value, i) => value + dt * .5 * k1[i]);
    const slope = derivatives(midpoint, injected, g);
    return state.map((value, i) => value + dt * slope[i]);
  }

  function spikeTrace({ strength, block, second, interval }) {
    const g = conductance(block);
    let state = initialState();
    for (let i = 0; i < 3000; i++) state = step(state, 0, g);
    const baseline = state[0];
    const starts = second ? [4, 4 + interval] : [4];
    const samples = [];
    const peaks = [];

    for (let i = 0; i <= SPIKE_DURATION / dt; i++) {
      const t = i * dt;
      const injected = starts.some(start => t >= start && t < start + 1) ? strength : 0;
      if (i % 4 === 0) {
        const sample = { t, v: state[0], ...currents(state, g), rate: derivatives(state, injected, g)[0] };
        const before = samples.at(-1);
        const earlier = samples.at(-2);
        if (earlier && before.v > 0 && before.v > earlier.v && before.v >= sample.v) peaks.push(before);
        samples.push(sample);
      }
      state = step(state, injected, g);
    }

    addSpikeDisplay(samples);
    return { samples, baseline, duration: SPIKE_DURATION, peaks, marks: strength > 0 ? starts : [] };
  }

  // HH has tiny resting conductances. Draw mainly the recruitment above
  // rest, with a lower closing threshold so the late K⁺ tail stays visible.
  // These display thresholds do not change the integration of the voltage.
  function addSpikeDisplay(samples) {
    const resting = samples[0];
    const gates = [
      { name: "sodium", thresholds: [[.00055, .00024], [.013, .013], [.055, .055]] },
      { name: "potassium", thresholds: [[.014, .003], [.065, .042], [.19, .15]] },
    ];
    const previous = {};
    for (const sample of samples) {
      sample.channels = {};
      for (const { name, thresholds } of gates) {
        const key = name + "Open";
        const delta = Math.max(0, sample[key] - resting[key]);
        const before = previous[name];
        // Three symbols illustrate the fraction conducting; not three physical gates.
        const symbols = thresholds.map(([on, off], i) =>
          before?.symbols[i] ? delta > off : delta >= on);
        const count = symbols.filter(Boolean).length;
        const open = count > 0;
        const closing = open && delta < (before?.delta ?? 0) - 1e-5;
        const current = open && Math.abs(sample[name]) >= .5 ? sample[name] : 0;
        sample.channels[name] = { open, closing, current, count, recruited: delta >= .0018 };
        previous[name] = { symbols, delta };
      }
    }
  }

  function sampleAt(trace, elapsed) {
    const index = Math.min(trace.samples.length - 1, elapsed / trace.duration * (trace.samples.length - 1) + 1e-9);
    return trace.samples[Math.floor(index)];
  }

  return { CONTROL, restTarget, restTrace, potassiumTrace, spikeTrace, sampleAt };
})();

if (typeof module !== "undefined" && module.exports) module.exports = NeuralModel;

