// Doppler Physics Engine & All 9 Motion Case Presets
const DopplerPhysics = {
    SOUND_SPEED: 340, // Speed of sound in air (m/s)

    PRESETS: {
        both_rest: {
            title: "Case 1: Both Stationary",
            vs: 0, vo: 0, sx: 0.30, ox: 0.70,
            desc: "Neither source nor observer moves. Wavefronts are evenly spaced circles, so observed frequency equals actual frequency (f' = f₀)."
        },
        source_towards: {
            title: "Case 2: Source → Stationary Observer",
            vs: 70, vo: 0, sx: 0.15, ox: 0.78,
            desc: "The ambulance chases its own sound waves, squishing them in front. Shorter wavelength means higher pitch!"
        },
        source_away: {
            title: "Case 3: Source ← Away from Observer",
            vs: -70, vo: 0, sx: 0.55, ox: 0.80,
            desc: "The ambulance moves away from the observer, stretching the sound waves apart. Longer wavelength means lower pitch!"
        },
        observer_towards: {
            title: "Case 4: Observer → Stationary Source",
            vs: 0, vo: -70, sx: 0.22, ox: 0.85,
            desc: "The wavefronts stay evenly spaced, but the observer runs INTO them faster, hitting more crests per second (higher pitch)."
        },
        observer_away: {
            title: "Case 5: Observer → Away from Source",
            vs: 0, vo: 70, sx: 0.20, ox: 0.48,
            desc: "The observer runs away from the incoming waves, so fewer wave crests catch up per second (lower pitch)."
        },
        both_towards: {
            title: "Case 6: Both Moving Towards Each Other",
            vs: 60, vo: -60, sx: 0.12, ox: 0.88,
            desc: "Maximum pitch increase! The source squishes waves forward AND the observer runs into them at the same time."
        },
        both_away: {
            title: "Case 7: Both Moving Away From Each Other",
            vs: -60, vo: 60, sx: 0.44, ox: 0.56,
            desc: "Maximum pitch drop! The source stretches waves behind it AND the observer runs away from them."
        },
        source_chasing: {
            title: "Case 8: Both Same Direction (Source Chases)",
            vs: 100, vo: 50, sx: 0.12, ox: 0.52,
            desc: "Both move right, but the ambulance is faster (vₛ > vₒ), closing the gap—so the observer hears a higher pitch!"
        },
        same_velocity: {
            title: "Case 9: Same Velocity (Zero Relative Motion)",
            vs: 70, vo: 70, sx: 0.18, ox: 0.52,
            desc: "Even though both are moving fast, the distance between them never changes! Relative velocity is zero, so f' = f₀."
        }
    },

    // Exact 1D Vector Doppler Calculation
    compute(f0, vs, vo, sourceX, observerX) {
        const v = this.SOUND_SPEED;
        const dir = observerX >= sourceX ? 1 : -1;

        const vsTowards = vs * dir;
        const voTowards = -vo * dir;

        const numerator = v + voTowards;
        const denominator = v - vsTowards;

        if (denominator <= 0) {
            return { freq: Infinity, vsTowards, voTowards, formulaText: "v_s ≥ v (Shockwave)" };
        }

        const freq = f0 * (numerator / denominator);
        const topSign = voTowards >= 0 ? "+" : "−";
        const botSign = vsTowards >= 0 ? "−" : "+";
        const topPart = voTowards === 0 ? `${v}` : `(${v} ${topSign}${Math.abs(voTowards)})`;
        const botPart = vsTowards === 0 ? `${v}` : `(${v} ${botSign}${Math.abs(vsTowards)})`;

        return {
            freq,
            vsTowards,
            voTowards,
            formulaText: `f' = ${f0} ×${topPart} / ${botPart}` }; } };  // Interactive Canvas, Audio & UI Controller document.addEventListener("DOMContentLoaded", () => { const container = document.getElementById("canvasContainer"); const canvas = document.getElementById("dopplerCanvas"); const ctx = canvas.getContext("2d");  const vsSlider = document.getElementById("vsSlider"); const voSlider = document.getElementById("voSlider"); const f0Slider = document.getElementById("f0Slider");  const vsVal = document.getElementById("vsVal"); const voVal = document.getElementById("voVal"); const f0Val = document.getElementById("f0Val");  const hudFreq = document.getElementById("hudFreq"); const hudPitchBadge = document.getElementById("hudPitchBadge"); const hudFormula = document.getElementById("hudFormula"); const activeCaseBadge = document.getElementById("activeCaseBadge"); const caseExplanation = document.getElementById("caseExplanation");  const btnPlay = document.getElementById("btnPlay"); const btnReset = document.getElementById("btnReset"); const btnSound = document.getElementById("btnSound"); const caseButtons = document.querySelectorAll(".case-btn");  const PIXELS_PER_METER = 0.45; const WAVE_EMIT_INTERVAL = 0.28;  let width = 800, height = 360; let isPlaying = true; let currentPresetKey = "source_towards";  let vs = 70, vo = 0, f0 = 440; let sourceX = 120, observerX = 620, roadY = 200;  let waves = []; let emitTimer = 0; let earPulse = 0; let lastTime = performance.now();  // --- WEB AUDIO API (LIVE SIREN) --- let audioCtx = null, oscillator = null, gainNode = null, soundEnabled = false;  function toggleSound() { if (!soundEnabled) { if (!audioCtx) { audioCtx = new (window.AudioContext \vert{}\vert{} window.webkitAudioContext)(); oscillator = audioCtx.createOscillator(); gainNode = audioCtx.createGain(); oscillator.type = "triangle"; oscillator.frequency.value = f0; gainNode.gain.value = 0.08; oscillator.connect(gainNode); gainNode.connect(audioCtx.destination); oscillator.start(); } else if (audioCtx.state === "suspended") { audioCtx.resume(); } gainNode.gain.setTargetAtTime(0.08, audioCtx.currentTime, 0.05); soundEnabled = true; btnSound.innerHTML = '<i class="fa-solid fa-volume-high"></i> Sound On'; btnSound.classList.replace("bg-violet-600", "bg-cyan-500"); btnSound.classList.replace("hover:bg-violet-500", "hover:bg-cyan-400"); btnSound.classList.replace("text-white", "text-slate-950"); } else { if (gainNode && audioCtx) { gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05); } soundEnabled = false; btnSound.innerHTML = '<i class="fa-solid fa-volume-xmark"></i> Sound Off'; btnSound.classList.replace("bg-cyan-500", "bg-violet-600"); btnSound.classList.replace("hover:bg-cyan-400", "hover:bg-violet-500"); btnSound.classList.replace("text-slate-950", "text-white"); } }  // --- CANVAS RESIZE --- function resizeCanvas() { const rect = container.getBoundingClientRect(); if (rect.width === 0 \vert{}\vert{} rect.height === 0) return;  const dpr = window.devicePixelRatio \vert{}\vert{} 1; canvas.width = Math.floor(rect.width * dpr); canvas.height = Math.floor(rect.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);  width = rect.width; height = rect.height; roadY = height * 0.56; }  new ResizeObserver(() => { resizeCanvas(); resetPositions(); }).observe(container);  // --- UI HELPERS --- function formatVel(v) { if (v === 0) return "0 m/s"; return v > 0 ? `+${v} m/s →` : `${v} m/s ←`; }  function syncSliders() { vsSlider.value = vs; voSlider.value = vo; f0Slider.value = f0; vsVal.textContent = formatVel(vs); voVal.textContent = formatVel(vo); f0Val.textContent = `${f0} Hz`;
    }

    function resetPositions() {
        const p = DopplerPhysics.PRESETS[currentPresetKey] || DopplerPhysics.PRESETS.source_towards;
        sourceX = width * p.sx;
        observerX = width * p.ox;
        waves = [];
        emitTimer = 0;
        earPulse = 0;
        updatePhysicsHUD();
    }

    function applyPreset(key) {
        currentPresetKey = key;
        const p = DopplerPhysics.PRESETS[key];
        vs = p.vs;
        vo = p.vo;

        activeCaseBadge.textContent = p.title;
        caseExplanation.textContent = p.desc;

        caseButtons.forEach(btn => {
            btn.classList.toggle("active", btn.dataset.case === key);
        });

        syncSliders();
        resetPositions();
    }

    function updatePhysicsHUD() {
        const { freq, formulaText } = DopplerPhysics.compute(f0, vs, vo, sourceX, observerX);
        hudFormula.textContent = formulaText;

        if (!isFinite(freq)) {
            hudFreq.textContent = "BOOM!";
            hudFreq.className = "text-3xl md:text-4xl font-black text-rose-500";
            hudPitchBadge.innerHTML = '<i class="fa-solid fa-bolt"></i> Sonic Boom!';
            hudPitchBadge.className = "mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300";
            return;
        }

        const rounded = Math.round(freq);
        const diff = rounded - f0;
        hudFreq.textContent = rounded;

        if (Math.abs(diff) <= 1) {
            hudFreq.className = "text-3xl md:text-4xl font-black text-slate-200 tabular-nums";
            hudPitchBadge.innerHTML = '<i class="fa-solid fa-equals"></i> Normal Pitch (No Shift)';
            hudPitchBadge.className = "mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-700 text-slate-200";
        } else if (diff > 1) {
            hudFreq.className = "text-3xl md:text-4xl font-black text-cyan-400 tabular-nums";
            hudPitchBadge.innerHTML = `<i class="fa-solid fa-arrow-up"></i> Higher Pitch (+${diff} Hz)`;
            hudPitchBadge.className = "mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300";
        } else {
            hudFreq.className = "text-3xl md:text-4xl font-black text-amber-400 tabular-nums";
            hudPitchBadge.innerHTML = `<i class="fa-solid fa-arrow-down"></i> Lower Pitch (${diff} Hz)`;
            hudPitchBadge.className = "mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300";
        }

        if (soundEnabled && oscillator && audioCtx) {
            const safeFreq = Math.min(Math.max(freq, 120), 1600);
            oscillator.frequency.setTargetAtTime(safeFreq, audioCtx.currentTime, 0.04);
        }
    }

    // --- UPDATE LOOP ---
    function update(dt) {
        if (!isPlaying) return;

        sourceX += vs * PIXELS_PER_METER * dt;
        observerX += vo * PIXELS_PER_METER * dt;

        const margin = 55;
        if (sourceX < -margin || sourceX > width + margin || observerX < -margin || observerX > width + margin) {
            resetPositions();
            return;
        }

        emitTimer += dt;
        if (emitTimer >= WAVE_EMIT_INTERVAL) {
            waves.push({ x: sourceX, y: roadY, r: 6, hit: false });
            emitTimer = 0;
        }

        const waveStep = DopplerPhysics.SOUND_SPEED * PIXELS_PER_METER * dt;
        for (let i = waves.length - 1; i >= 0; i--) {
            const w = waves[i];
            const prevR = w.r;
            w.r += waveStep;

            const distToObs = Math.abs(observerX - w.x);
            if (!w.hit && prevR <= distToObs && w.r >= distToObs) {
                w.hit = true;
                earPulse = 1.0;
            }

            if (w.r > width * 1.3) waves.splice(i, 1);
        }

        if (earPulse > 0) earPulse = Math.max(0, earPulse - dt * 3.5);
        updatePhysicsHUD();
    }

    // --- DRAWING ---
    function drawArrow(x, y, vel, color, label) {
        if (vel === 0) return;
        const dir = vel > 0 ? 1 : -1;
        const len = Math.min(75, Math.max(24, Math.abs(vel) * 0.45));
        const endX = x + dir * len;

        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(endX, y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(endX, y);
        ctx.lineTo(endX - dir * 8, y - 5);
        ctx.lineTo(endX - dir * 8, y + 5);
        ctx.closePath();
        ctx.fill();

        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText(label, (x + endX) / 2, y - 8);
        ctx.restore();
    }

    function draw() {
        ctx.fillStyle = "#020617";
        ctx.fillRect(0, 0, width, height);

        // Grid
        ctx.strokeStyle = "rgba(51, 65, 85, 0.22)";
        ctx.lineWidth = 1;
        for (let x = 0; x < width; x += 40) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
        }
        for (let y = 0; y < height; y += 40) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
        }

        // Road
        ctx.fillStyle = "rgba(30, 41, 59, 0.55)";
        ctx.fillRect(0, roadY - 22, width, 44);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
        ctx.setLineDash([14, 14]);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, roadY); ctx.lineTo(width, roadY); ctx.stroke();
        ctx.setLineDash([]);

        // Wavefronts
        const { freq } = DopplerPhysics.compute(f0, vs, vo, sourceX, observerX);
        const isHigher = freq > f0 + 1;
        const isLower = freq < f0 - 1;

        for (let i = 0; i < waves.length; i++) {
            const w = waves[i];
            const alpha = Math.max(0, 1 - w.r / (width * 0.78));
            ctx.beginPath();
            ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
            ctx.lineWidth = 2;
            ctx.strokeStyle = isHigher
                ? `rgba(34, 211, 238, ${alpha})` : isLower ? `rgba(251, 146, 60, ${alpha})`
                    : `rgba(148, 163, 184, ${alpha})`; ctx.stroke(); }  // Observer Hit Ripple if (earPulse > 0) { ctx.beginPath(); ctx.arc(observerX, roadY, 22 + (1 - earPulse) * 20, 0, Math.PI * 2); ctx.strokeStyle = `rgba(34, 211, 238, ${earPulse * 0.8})`;
            ctx.lineWidth = 3;
            ctx.stroke();
        }

        // Velocity Arrows
        drawArrow(sourceX, roadY - 34, vs, "#fb7185", `v_s = ${Math.abs(vs)} m/s`); drawArrow(observerX, roadY - 34, vo, "#22d3ee", `v_o = ${Math.abs(vo)} m/s`);

        // Source (Ambulance)
        ctx.font = "34px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.save();
        if (vs > 0 || (vs === 0 && observerX > sourceX)) {
            ctx.translate(sourceX, roadY);
            ctx.scale(-1, 1);
            ctx.fillText("🚑", 0, 0);
        } else {
            ctx.fillText("🚑", sourceX, roadY);
        }
        ctx.restore();

        // Flashing Siren Light
        if (isPlaying && Math.floor(performance.now() / 160) % 2 === 0) {
            ctx.save();
            ctx.fillStyle = "#f43f5e";
            ctx.shadowBlur = 14;
            ctx.shadowColor = "#f43f5e";
            ctx.beginPath();
            ctx.arc(sourceX, roadY - 16, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Observer
        ctx.fillText("🎧", observerX, roadY);

        // Labels
        ctx.font = "bold 11px sans-serif";
        ctx.fillStyle = "#fda4af";
        ctx.fillText("SOURCE", sourceX, roadY + 28);
        ctx.fillStyle = "#67e8f9";
        ctx.fillText("OBSERVER", observerX, roadY + 28);
    }

    function loop(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        update(dt);
        draw();
        requestAnimationFrame(loop);
    }

    // --- EVENTS ---
    caseButtons.forEach(btn => btn.addEventListener("click", () => applyPreset(btn.dataset.case)));

    vsSlider.addEventListener("input", (e) => {
        vs = parseInt(e.target.value, 10);
        activeCaseBadge.textContent = "Custom Mode";
        caseExplanation.textContent = "Custom velocities active! Watch how changing source or observer direction alters the live formula and frequency.";
        caseButtons.forEach(b => b.classList.remove("active"));
        syncSliders();
        updatePhysicsHUD();
    });

    voSlider.addEventListener("input", (e) => {
        vo = parseInt(e.target.value, 10);
        activeCaseBadge.textContent = "Custom Mode";
        caseExplanation.textContent = "Custom velocities active! Watch how changing source or observer direction alters the live formula and frequency.";
        caseButtons.forEach(b => b.classList.remove("active"));
        syncSliders();
        updatePhysicsHUD();
    });

    f0Slider.addEventListener("input", (e) => {
        f0 = parseInt(e.target.value, 10);
        syncSliders();
        updatePhysicsHUD();
    });

    btnPlay.addEventListener("click", () => {
        isPlaying = !isPlaying;
        btnPlay.innerHTML = isPlaying ? '<i class="fa-solid fa-pause"></i> Pause' : '<i class="fa-solid fa-play"></i> Play';
        btnPlay.classList.toggle("bg-emerald-500", isPlaying);
        btnPlay.classList.toggle("bg-amber-400", !isPlaying);
    });

    btnReset.addEventListener("click", resetPositions);
    btnSound.addEventListener("click", toggleSound);

    // --- INIT ---
    resizeCanvas();
    applyPreset("source_towards");
    requestAnimationFrame(loop);
});
