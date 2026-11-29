/* CodeQuest — shared UI helpers: DOM, sound, toasts, confetti, XP pop, results */
(function () {
  const CQ = (window.CQ = window.CQ || {});

  CQ.$ = (sel, root) => (root || document).querySelector(sel);
  CQ.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  CQ.el = function (tag, className, html) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
  };

  CQ.sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  CQ.escapeHTML = function (str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  };

  CQ.shuffle = function (array) {
    const out = array.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  CQ.reducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- Sound (tiny WebAudio blips) ---------------- */
  let audioCtx = null;

  function tone(freq, dur, type, gain, delay) {
    if (!CQ.store.state.sound) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const t0 = audioCtx.currentTime + (delay || 0);
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain || 0.045, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (err) {
      /* audio is a bonus, never a requirement */
    }
  }

  CQ.sfx = {
    tap: () => tone(520, 0.05, "triangle", 0.03),
    pop: () => tone(760, 0.06, "square", 0.02),
    good: () => { tone(660, 0.09, "sine", 0.05); tone(990, 0.12, "sine", 0.04, 0.07); },
    bad: () => tone(190, 0.18, "sawtooth", 0.03),
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, "sine", 0.045, i * 0.09))
  };

  /* ---------------- Toasts ---------------- */
  CQ.toast = function (title, opts) {
    const options = opts || {};
    const root = document.getElementById("toasts");
    if (!root) return;
    const node = document.createElement("div");
    node.className = "toast";
    const text = options.text
      ? '<p>' + CQ.escapeHTML(options.text) + "</p>"
      : "";
    node.innerHTML =
      '<span class="toast-icon">' + (options.icon || "✨") + "</span>" +
      "<div><strong>" + CQ.escapeHTML(title) + "</strong>" + text + "</div>";
    root.appendChild(node);
    requestAnimationFrame(() => node.classList.add("is-in"));
    setTimeout(() => {
      node.classList.remove("is-in");
      setTimeout(() => node.remove(), 350);
    }, 4000);
  };

  /* ---------------- XP floating label ---------------- */
  CQ.floatXP = function (amount) {
    if (!amount) return;
    const anchor = document.getElementById("hud-level");
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const node = document.createElement("div");
    node.className = "xp-pop";
    node.textContent = "+" + amount + " XP";
    node.style.left = rect.left + rect.width / 2 + "px";
    node.style.top = rect.bottom + 8 + "px";
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 950);
  };

  /* ---------------- Confetti ---------------- */
  const canvas = document.getElementById("confetti");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const COLORS = ["#5eead4", "#a78bfa", "#f472b6", "#bef264", "#fbbf24", "#60a5fa"];
  let particles = [];
  let raf = null;

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function tick() {
    if (!ctx) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 40);
    for (const p of particles) {
      p.vy += 0.14;
      p.vx *= 0.995;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 40));
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (particles.length) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = null;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  CQ.confetti = function (count) {
    if (!ctx || CQ.reducedMotion()) return;
    const n = count || 90;
    for (let i = 0; i < n; i++) {
      particles.push({
        x: window.innerWidth / 2 + (Math.random() - 0.5) * window.innerWidth * 0.4,
        y: window.innerHeight * 0.32 + (Math.random() - 0.5) * 80,
        vx: (Math.random() - 0.5) * 8,
        vy: -Math.random() * 7 - 2,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        size: 6 + Math.random() * 9,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        life: 100 + Math.random() * 70
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };

  /* ---------------- Result screen ---------------- */
  CQ.resultView = function (opts) {
    const options = opts || {};
    const stats = (options.stats || [])
      .map(
        (s) =>
          "<div><strong>" + CQ.escapeHTML(String(s.value)) + "</strong><span>" +
          CQ.escapeHTML(String(s.label)) + "</span></div>"
      )
      .join("");

    const wrap = document.createElement("div");
    wrap.className = "result";
    wrap.innerHTML =
      '<div class="result-emoji">' + (options.emoji || "🎉") + "</div>" +
      "<h3>" + CQ.escapeHTML(options.title || "Quest complete!") + "</h3>" +
      '<p class="result-sub">' + CQ.escapeHTML(options.subtitle || "") + "</p>" +
      '<div class="result-stats">' + stats + "</div>" +
      '<div class="result-actions">' +
      '<button class="btn btn-primary" type="button" data-replay>Play again</button>' +
      '<button class="btn btn-ghost" type="button" data-exit>Back to quests</button>' +
      "</div>";

    const replay = wrap.querySelector("[data-replay]");
    const exit = wrap.querySelector("[data-exit]");
    replay.addEventListener("click", () => {
      CQ.sfx.tap();
      if (typeof options.onReplay === "function") options.onReplay();
    });
    exit.addEventListener("click", () => {
      CQ.sfx.tap();
      if (options.api && typeof options.api.close === "function") options.api.close();
    });
    return wrap;
  };
})();
