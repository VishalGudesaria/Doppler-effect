/* ==========================================================================
   1. TAB NAVIGATION
   ========================================================================== */
const tabBtns = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");

tabBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabBtns.forEach((b) => b.classList.remove("active"));
    tabPanels.forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

/* ==========================================================================
   2. DOPPLER EFFECT CANVAS SIMULATION + WEB AUDIO
   ========================================================================== */
const canvas = document.getElementById("dopplerCanvas");
const ctx = canvas.getContext("2d");

const sliderVs = document.getElementById("slider-vs");
const sliderVo = document.getElementById("slider-vo");
const sliderF = document.getElementById("slider-f");
const sliderV = document.getElementById("slider-v");

const valVs = document.getElementById("val-vs");
const valVo = document.getElementById("val-vo");
const valF = document.getElementById("val-f");
const valV = document.getElementById("val-v");

const readoutF = document.getElementById("readout-f");
const readoutFprime = document.getElementById("readout-fprime");
const readoutShift = document.getElementById("readout-shift");
const readoutMach = document.getElementById("readout-mach");
const regimeBadge = document.getElementById("regime-badge");

let isPlaying = true;
let soundEnabled = false;
let audioCtx = null;
let oscillator = null;
let gainNode = null;

// Simulation scale: 1 meter = 0.45 pixels, time slowed down for clear visuals
const PIXELS_PER_METER = 0.45;
const TIME_SCALE = 0.35;

let source = { x: 140, y: 200 };
let observer = { x: 640, y: 200 };
let wavefronts = [];
let emitAccumulator = 0;
let lastTimestamp = performance.now();

function resetSimulation() {
  source = { x: 140, y: canvas.height / 2 };
  observer = { x: 640, y: canvas.height / 2 };
  wavefronts = [];
  emitAccumulator = 0;
}

function getSimParams() {
  return {
    vs: Number(sliderVs.value),
    vo: Number(sliderVo.value),
    f: Number(sliderF.value),
    v: Number(sliderV.value),
  };
}

function updateLabels() {
  const { vs, vo, f, v } = getSimParams();
  valVs.textContent = `${vs} m/s`;
  valVo.textContent = `${vo} m/s`;
  valF.textContent = `${f} Hz`;
  valV.textContent = `${v} m/s`;
  readoutF.textContent = `${f} Hz`;

  const mach = Math.abs(vs) / v;
  readoutMach.textContent = mach.toFixed(2);
  if (mach >= 1) {
    regimeBadge.textContent = `Supersonic / Sonic Boom (Mach ${mach.toFixed(2)})`;
    regimeBadge.classList.add("supersonic");
  } else {
    regimeBadge.textContent = `Subsonic (v_s < v)`;
    regimeBadge.classList.remove("supersonic");
  }
}

[sliderVs, sliderVo, sliderF, sliderV].forEach((s) =>
  s.addEventListener("input", updateLabels)
);

document.getElementById("toggle-play").addEventListener("click", (e) => {
  isPlaying = !isPlaying;
  e.target.textContent = isPlaying ? "Pause" : "Play";
  if (gainNode) gainNode.gain.value = isPlaying && soundEnabled ? 0.08 : 0;
});

document.getElementById("reset-sim").addEventListener("click", resetSimulation);

document.getElementById("toggle-sound").addEventListener("click", (e) => {
  soundEnabled = !soundEnabled;
  if (soundEnabled) {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      oscillator = audioCtx.createOscillator();
      gainNode = audioCtx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 440;
      gainNode.gain.value = 0.08;
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
    } else {
      audioCtx.resume();
      gainNode.gain.value = isPlaying ? 0.08 : 0;
    }
    e.target.textContent = "Sound: ON";
  } else {
    if (gainNode) gainNode.gain.value = 0;
    e.target.textContent = "Sound: OFF";
  }
});

// Quick Presets
document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const preset = chip.dataset.preset;
    if (preset === "approach") {
      sliderVs.value = 120;
      sliderVo.value = 0;
      sliderF.value = 440;
      sliderV.value = 340;
    } else if (preset === "stationary") {
      sliderVs.value = 0;
      sliderVo.value = 0;
      sliderF.value = 440;
      sliderV.value = 340;
    } else if (preset === "supersonic") {
      sliderVs.value = 400;
      sliderVo.value = 0;
      sliderF.value = 440;
      sliderV.value = 340;
    }
    updateLabels();
    resetSimulation();
  });
});

function computeApparentFrequency(vs, vo, f, v) {
  // Direction from source to observer (+1 if observer is to the right of source, -1 if left)
  const dir = observer.x >= source.x ? 1 : -1;

  // Relative to line from S -> O:
  // Observer moving towards source => opposite to dir => -vo * dir
  // Source moving towards observer => along dir => +vs * dir
  const voTowards = -vo * dir;
  const vsTowards = vs * dir;

  const denom = v - vsTowards;
  if (denom <= 1) return null; // Sonic boom / singularity
  const fPrime = f * ((v + voTowards) / denom);
  return Math.max(0, fPrime);
}

function animate(now) {
  const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
  lastTimestamp = now;

  const { vs, vo, f, v } = getSimParams();

  if (isPlaying) {
    const simDt = dt * TIME_SCALE;

    // Move source and observer with wrap-around
    source.x += vs * PIXELS_PER_METER * simDt;
    observer.x += vo * PIXELS_PER_METER * simDt;

    if (source.x > canvas.width + 20) source.x = -20;
    if (source.x < -20) source.x = canvas.width + 20;
    if (observer.x > canvas.width - 20) observer.x = 20;
    if (observer.x < 20) observer.x = canvas.width - 20;

    // Emit wavefronts (visual emission rate scaled to frequency)
    const emitInterval = 110 / f; // visual seconds between rings
    emitAccumulator += dt;
    if (emitAccumulator >= emitInterval) {
      emitAccumulator = 0;
      wavefronts.push({ x: source.x, y: source.y, r: 2 });
    }

    // Expand wavefronts
    for (let i = wavefronts.length - 1; i >= 0; i--) {
      wavefronts[i].r += v * PIXELS_PER_METER * simDt;
      if (wavefronts[i].r > canvas.width * 1.1) {
        wavefronts.splice(i, 1);
      }
    }
  }

  // Update apparent frequency readout & audio
  const fPrime = computeApparentFrequency(vs, vo, f, v);
  if (fPrime === null) {
    readoutFprime.textContent = "Shockwave!";
    readoutShift.textContent = "Sonic Boom";
  } else {
    readoutFprime.textContent = `${fPrime.toFixed(1)} Hz`;
    const diff = fPrime - f;
    readoutShift.textContent = `${diff >= 0 ? "+" : ""}${diff.toFixed(1)} Hz`;
    if (soundEnabled && oscillator && isPlaying) {
      oscillator.frequency.setTargetAtTime(
        Math.min(Math.max(fPrime, 80), 2000),
        audioCtx.currentTime,
        0.04
      );
    }
  }

  // Draw Scene
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle background grid
  ctx.strokeStyle = "rgba(255,255,255,0.04)";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Draw Wavefronts
  wavefronts.forEach((w) => {
    const alpha = Math.max(0, 1 - w.r / (canvas.width * 0.95));
    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.85})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Draw Observer (O)
  ctx.fillStyle = "#34d399";
  ctx.beginPath();
  ctx.arc(observer.x, observer.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#041322";
  ctx.font = "bold 12px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("O", observer.x, observer.y);

  // Draw Source (S)
  ctx.fillStyle = "#f472b6";
  ctx.beginPath();
  ctx.arc(source.x, source.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1f0514";
  ctx.fillText("S", source.x, source.y);

  requestAnimationFrame(animate);
}

updateLabels();
requestAnimationFrame(animate);

/* ==========================================================================
   3. NUMERICAL PROBLEM SOLVER
   ========================================================================== */
const caseSelect = document.getElementById("case-select");
const targetSelect = document.getElementById("target-select");
const solverOutput = document.getElementById("solver-output");

const fields = {
  v: document.getElementById("field-v"),
  f: document.getElementById("field-f"),
  fprime: document.getElementById("field-fprime"),
  vs: document.getElementById("field-vs"),
  vo: document.getElementById("field-vo"),
};

function updateSolverInputs() {
  const c = caseSelect.value;
  const target = targetSelect.value;

  // Reset all fields
  Object.values(fields).forEach((el) => el.classList.remove("disabled"));

  // Disable target field (since we are solving for it)
  if (fields[target]) fields[target].classList.add("disabled");

  // Auto-set stationary speeds to 0
  if (c === "s_towards" || c === "s_away") {
    document.getElementById("in-vo").value = 0;
    fields.vo.classList.add("disabled");
  } else if (c === "o_towards" || c === "o_away") {
    document.getElementById("in-vs").value = 0;
    fields.vs.classList.add("disabled");
  }
}

caseSelect.addEventListener("change", updateSolverInputs);
targetSelect.addEventListener("change", updateSolverInputs);
updateSolverInputs();

document.getElementById("solve-btn").addEventListener("click", () => {
  const c = caseSelect.value;
  const target = targetSelect.value;

  const v = parseFloat(document.getElementById("in-v").value);
  const f = parseFloat(document.getElementById("in-f").value);
  const fp = parseFloat(document.getElementById("in-fprime").value);
  let vs = parseFloat(document.getElementById("in-vs").value);
  let vo = parseFloat(document.getElementById("in-vo").value);

  // Determine signs: f' = f * (v + sO * vo) / (v + sS * vs)
  let sO = 0; // +1 if observer towards, -1 if away
  let sS = 0; // -1 if source towards, +1 if away
  let formulaStr = "";

  if (c === "s_towards") { sO = 0; sS = -1; vo = 0; formulaStr = "f' = f × [ v / (v - v_s) ]"; }
  if (c === "s_away")    { sO = 0; sS = +1; vo = 0; formulaStr = "f' = f × [ v / (v + v_s) ]"; }
  if (c === "o_towards") { sO = +1; sS = 0; vs = 0; formulaStr = "f' = f × [ (v + v_o) / v ]"; }
  if (c === "o_away")    { sO = -1; sS = 0; vs = 0; formulaStr = "f' = f × [ (v - v_o) / v ]"; }
  if (c === "both_towards") { sO = +1; sS = -1; formulaStr = "f' = f × [ (v + v_o) / (v - v_s) ]"; }
  if (c === "both_away")    { sO = -1; sS = +1; formulaStr = "f' = f × [ (v - v_o) / (v + v_s) ]"; }

  const showError = (msg) => {
    solverOutput.innerHTML = `<div class="error-box"><strong>Error:</strong> ${msg}</div>`;
  };

  if (isNaN(v) || v <= 0) return showError("Speed of sound (v) must be a positive number.");

  let answerHtml = "";

  if (target === "fprime") {
    if (isNaN(f) || isNaN(vs) || isNaN(vo)) return showError("Please enter valid numbers for f, v_s, and v_o.");
    const denom = v + sS * vs;
    if (denom <= 0) return showError("Denominator (v ± v_s) must be greater than 0 (subsonic condition).");
    const num = v + sO * vo;
    const result = f * (num / denom);

    answerHtml = `
      <div class="step"><strong>Step 1 (Formula):</strong> ${formulaStr}</div>
      <div class="step"><strong>Step 2 (Substitute):</strong> f' = ${f} × (${num.toFixed(2)} / ${denom.toFixed(2)})</div>
      <div class="final-ans">Apparent Frequency (f') = ${result.toFixed(2)} Hz</div>
    `;
  } else if (target === "f") {
    if (isNaN(fp) || isNaN(vs) || isNaN(vo)) return showError("Please enter valid numbers for f', v_s, and v_o.");
    const num = v + sO * vo;
    const denom = v + sS * vs;
    if (num <= 0 || denom <= 0) return showError("Velocities must be less than the speed of sound.");
    const result = fp * (denom / num);

    answerHtml = `
      <div class="step"><strong>Step 1 (Rearrange):</strong> f = f' × [ (v ${sS >= 0 ? "+" : "-"} v_s) / (v ${sO >= 0 ? "+" : "-"} v_o) ]</div>
      <div class="step"><strong>Step 2 (Substitute):</strong> f = ${fp} × (${denom.toFixed(2)} / ${num.toFixed(2)})</div>
      <div class="final-ans">Actual Frequency (f) = ${result.toFixed(2)} Hz</div>
    `;
  } else if (target === "vs") {
    if (sS === 0) return showError("In this case the source is stationary (v_s = 0). Pick a case where the source moves.");
    if (isNaN(f) || isNaN(fp) || fp <= 0) return showError("Please enter valid positive frequencies f and f'.");
    const num = v + sO * vo;
    // v + sS * vs = (f / fp) * num  =>  vs = ((f / fp) * num - v) / sS
    const result = ((f / fp) * num - v) / sS;

    answerHtml = `
      <div class="step"><strong>Step 1 (Formula):</strong> ${formulaStr}</div>
      <div class="step"><strong>Step 2 (Solve for v_s):</strong> v ${sS > 0 ? "+" : "-"} v_s = (${f} / ${fp}) × ${num.toFixed(2)} = ${((f / fp) * num).toFixed(2)}</div>
      <div class="final-ans">Source Speed (v_s) = ${result.toFixed(2)} m/s</div>
    `;
  } else if (target === "vo") {
    if (sO === 0) return showError("In this case the observer is stationary (v_o = 0). Pick a case where the observer moves.");
    if (isNaN(f) || isNaN(fp) || f <= 0) return showError("Please enter valid positive frequencies f and f'.");
    const denom = v + sS * vs;
    // v + sO * vo = (fp / f) * denom => vo = ((fp / f) * denom - v) / sO
    const result = ((fp / f) * denom - v) / sO;

    answerHtml = `
      <div class="step"><strong>Step 1 (Formula):</strong> ${formulaStr}</div>
      <div class="step"><strong>Step 2 (Solve for v_o):</strong> v ${sO > 0 ? "+" : "-"} v_o = (${fp} / ${f}) × ${denom.toFixed(2)} = ${((fp / f) * denom).toFixed(2)}</div>
      <div class="final-ans">Observer Speed (v_o) = ${result.toFixed(2)} m/s</div>
    `;
  }

  solverOutput.innerHTML = answerHtml;
});

/* ==========================================================================
   4. SHORT CONCEPT QUIZ
   ========================================================================== */
const quizData = [
  {
    q: "An ambulance with its siren on moves TOWARDS a stationary listener. What happens to the apparent frequency and wavelength?",
    options: [
      "Frequency increases, wavelength decreases",
      "Frequency decreases, wavelength increases",
      "Both frequency and wavelength increase",
      "Both remain unchanged",
    ],
    answer: 0,
    explanation: "As the source approaches, wavefronts compress (shorter wavelength), so more crests reach the ear per second (higher frequency).",
  },
  {
    q: "A train blows a 500 Hz whistle while moving AWAY from a stationary observer at 34 m/s. (Take v = 340 m/s). What is the apparent frequency?",
    options: ["555.6 Hz", "454.5 Hz", "500 Hz", "400 Hz"],
    answer: 1,
    explanation: "Using f' = f × v / (v + v_s) = 500 × 340 / (340 + 34) = 500 × 340 / 374 ≈ 454.5 Hz.",
  },
  {
    q: "If both the source and the observer move in the SAME direction with the SAME speed, the apparent frequency is:",
    options: [
      "Greater than actual frequency",
      "Less than actual frequency",
      "Equal to actual frequency",
      "Zero",
    ],
    answer: 2,
    explanation: "There is zero relative motion between source and observer, so no Doppler shift occurs (f' = f).",
  },
  {
    q: "What phenomenon occurs when a sound source moves faster than the speed of sound (v_s > v)?",
    options: ["Resonance", "Echo", "Sonic Boom / Shockwave", "Refraction"],
    answer: 2,
    explanation: "When v_s > v, the wavefronts pile up constructively along a conical shock front called a Mach cone, producing a sonic boom.",
  },
  {
    q: "In astronomy, the light from a distant galaxy shows a 'Redshift'. What does this tell us?",
    options: [
      "The galaxy is moving towards Earth",
      "The galaxy is moving away from Earth",
      "The galaxy is stationary",
      "The galaxy is rotating",
    ],
    answer: 1,
    explanation: "Red light has a longer wavelength (lower frequency). A shift toward red means the light waves are stretched because the galaxy is receding.",
  },
];

let currentQ = 0;
let score = 0;

const startScreen = document.getElementById("quiz-start-screen");
const quizBody = document.getElementById("quiz-body");
const endScreen = document.getElementById("quiz-end-screen");
const scorePill = document.getElementById("quiz-score-pill");
const progressEl = document.getElementById("quiz-progress");
const questionEl = document.getElementById("quiz-question");
const optionsEl = document.getElementById("quiz-options");
const feedbackEl = document.getElementById("quiz-feedback");
const nextBtn = document.getElementById("next-question-btn");

function startQuiz() {
  currentQ = 0;
  score = 0;
  scorePill.textContent = `Score: 0 / ${quizData.length}`;
  startScreen.classList.add("hidden");
  endScreen.classList.add("hidden");
  quizBody.classList.remove("hidden");
  loadQuestion();
}

function loadQuestion() {
  const item = quizData[currentQ];
  progressEl.textContent = `Question ${currentQ + 1} of ${quizData.length}`;
  questionEl.textContent = item.q;
  optionsEl.innerHTML = "";
  feedbackEl.classList.add("hidden");
  nextBtn.classList.add("hidden");

  item.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = opt;
    btn.addEventListener("click", () => selectAnswer(idx, btn));
    optionsEl.appendChild(btn);
  });
}

function selectAnswer(selectedIdx, btn) {
  const item = quizData[currentQ];
  const allBtns = optionsEl.querySelectorAll(".option-btn");
  allBtns.forEach((b) => (b.disabled = true));

  if (selectedIdx === item.answer) {
    btn.classList.add("correct");
    score++;
    scorePill.textContent = `Score: ${score} / ${quizData.length}`;
    feedbackEl.innerHTML = `<strong>Correct!</strong> ${item.explanation}`;
  } else {
    btn.classList.add("wrong");
    allBtns[item.answer].classList.add("correct");
    feedbackEl.innerHTML = `<strong>Not quite.</strong> ${item.explanation}`;
  }

  feedbackEl.classList.remove("hidden");
  nextBtn.textContent =
    currentQ === quizData.length - 1 ? "See Final Score" : "Next Question →";
  nextBtn.classList.remove("hidden");
}

nextBtn.addEventListener("click", () => {
  currentQ++;
  if (currentQ < quizData.length) {
    loadQuestion();
  } else {
    quizBody.classList.add("hidden");
    endScreen.classList.remove("hidden");
    document.getElementById("final-score-title").textContent =
      `You scored ${score} out of ${quizData.length}!`;
    document.getElementById("final-score-msg").textContent =
      score >= 4
        ? "Great job! You have a solid grasp of the Doppler Effect."
        : "Good effort! Review the Concepts & Formula tab and try again.";
  }
});

document.getElementById("start-quiz-btn").addEventListener("click", startQuiz);
document.getElementById("restart-quiz-btn").addEventListener("click", startQuiz);
