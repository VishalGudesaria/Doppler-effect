# Physics Made Easy – Interactive Doppler Effect Lab & Formula Sheet

An interactive virtual physics classroom for Class 11–12 students to visualize, calculate, and **hear** the Doppler Effect in real time. Built with HTML5 Canvas, Vanilla JavaScript, Tailwind CSS, and the Web Audio API.

## Features

- **All 9 Standard Motion Cases:** One-click presets covering stationary states, moving source, moving observer, opposite directions, chasing, and zero relative motion.
- **Real-Time Wavefront Simulation:** Visualizes sound wave compression (higher pitch) and stretching (lower pitch) on an HTML5 Canvas with velocity vectors and observer hit ripples.
- **Live Audio Pitch Shift:** Uses the Web Audio API to synthesize a live siren that dynamically shifts frequency ($f'$) based on relative motion.
- **Custom Velocity & Frequency Controls:** Sliders for Source Velocity ($v_s$), Observer Velocity ($v_o$), and Siren Frequency ($f_0$).
- **Live Physics HUD:** Displays the observed frequency, pitch shift delta, and dynamically updated formula as objects move.
- **Exam-Ready Formula Sheet:** Includes the master formula, the 5-second sign convention trick, a complete 9-case reference table, special exam notes (wind, perpendicular motion, sonic boom), and a **Print / Save as PDF** button.

## Project Structure

```text
doppler-effect-lab/
├── index.html      # Main layout, simulation controls, and printable formula sheet
├── style.css       # Custom styling, math fractions, badges, and print styles
├── script.js       # Doppler physics engine, 9 presets, Canvas loop, and Web Audio
└── README.md       # Project documentation
```

## How to Run

No build tools, servers, or installations are required.

1. Place `index.html`, `style.css`, and `script.js` in the same folder.
2. Open `index.html` in any modern web browser (Chrome, Edge, Firefox, Safari).
3. Click **Sound Off / Sound On** to enable the live Web Audio siren.

> **Note:** An active internet connection is needed to load Tailwind CSS and Font Awesome icons via CDN.

## Core Formula Used

$$f' = f_0 \left( \frac{v \pm v_o}{v \mp v_s} \right)$$

- **$f'$**: Observed frequency (Hz)
- **$f_0$**: Actual source frequency (Hz)
- **$v$**: Speed of sound in air ($340\text{ m/s}$)
- **$v_o$**: Velocity of the observer (m/s)
- **$v_s$**: Velocity of the source (m/s)

## Tech Stack

- **HTML5 & Canvas API** – Wavefront and vehicle rendering
- **Tailwind CSS (CDN) & Custom CSS** – Responsive dark UI and print-friendly layout
- **Vanilla JavaScript (ES6+)** – Physics calculations and animation loop
- **Web Audio API** – Real-time frequency synthesis
- **Font Awesome** – UI icons
