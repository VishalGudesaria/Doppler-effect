# Doppler Effect — Interactive Physics Lab (Class 11 & 12)

An interactive web application designed to help high-school (Class 11 & 12) physics students visualize, understand, and solve numerical problems on the **Doppler Effect in Sound**.

## Features
1. **Interactive Wavefront Simulation**:
   - Real-time HTML5 Canvas animation showing expanding circular sound wavefronts.
   - Independently control **Source Velocity ($v_s$)**, **Observer Velocity ($v_o$)**, **Source Frequency ($f$)**, and **Speed of Sound ($v$)**.
   - Visualizes **Wave Compression** (higher pitch / blueshift) and **Wave Stretching** (lower pitch / redshift), plus **Mach Cone / Sonic Boom** when $v_s \ge v$.
   - Built-in **Web Audio API Synthesizer** so students can *hear* the pitch shift live as the source passes the observer.
2. **Class 11/12 Concept Guide**:
   - Clear breakdown of the general formula, sign conventions, special cases, and real-world applications (ambulance sirens, police radar, astronomy redshift).
3. **Numerical Problem Solver (Calculator)**:
   - Choose from 5 common exam cases (Source Approaching, Source Receding, Observer Approaching, Observer Receding, or Custom Both Moving).
   - Choose which unknown variable to solve for: **Apparent Frequency ($f'$)**, **Actual Frequency ($f$)**, **Source Speed ($v_s$)**, or **Observer Speed ($v_o$)**.
   - Displays step-by-step formula substitution and final numerical answer.
4. **Short Concept Quiz**:
   - Optional 5-question multiple-choice quiz with instant explanations and score tracking.

## How to Run
1. Download or copy `index.html`, `style.css`, `script.js`, and `README.md` into the same folder.
2. Double-click `index.html` to open it in Chrome, Edge, Firefox, or Safari.
3. No internet connection or external libraries are required.
