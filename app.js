(() => {
  "use strict";

  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IS_MOBILE = window.innerWidth < 640;
  const MAX_PARTICLES = REDUCED_MOTION ? 120 : IS_MOBILE ? 280 : 520;
  const FIREWORK_COLORS = ["#ffd978", "#f5c451", "#ff3b5c", "#ff6f61", "#fff4cc", "#7ae7ff", "#ff85b3"];

  /* =========================================================
     1. WEB AUDIO SYNTH (Music box melody + SFX, zero MP3 deps)
     ========================================================= */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.musicTimer = null;
      this.step = 0;
      // Gentle pentatonic festive melody (Hz)
      this.melody = [
        523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
        523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0,
      ];
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensureContext();
        this.startMusic();
      } else {
        this.stopMusic();
      }
      return this.enabled;
    }

    startMusic() {
      this.stopMusic();
      const playNote = () => {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;
        const freq = this.melody[this.step % this.melody.length];
        this.step += 1;
        if (freq > 0) {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.6);
        }
      };
      playNote();
      this.musicTimer = window.setInterval(playNote, 480);
    }

    stopMusic() {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    playBurst() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(160 + Math.random() * 80, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    playCoin(high = false) {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(high ? 1046.5 : 880, now);
      osc.frequency.exponentialRampToValueAtTime(high ? 1318.5 : 1174.66, now + 0.08);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  }

  const sound = new SoundEngine();

  /* =========================================================
     2. HTML5 CANVAS FIREWORKS (Particle-capped for smooth FPS)
     ========================================================= */
  const canvas = document.getElementById("fireworks-canvas");
  const ctx = canvas.getContext("2d");
  const particles = [];
  let vw = 0;
  let vh = 0;
  let finaleMode = false;
  let autoLaunchTimer = 0;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth;
    vh = window.innerHeight;
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function triggerShake() {
    if (REDUCED_MOTION) return;
    document.body.classList.remove("shake");
    // Force restart animation only on explicit user burst
    void document.body.offsetWidth;
    document.body.classList.add("shake");
  }

  function spawnFirework(x, y, options = {}) {
    const count = options.count || (REDUCED_MOTION ? 14 : IS_MOBILE ? 28 : 42);
    const available = MAX_PARTICLES - particles.length;
    const actual = Math.max(0, Math.min(count, available));
    if (actual === 0) return;

    const primaryColor = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const secondaryColor = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];

    for (let i = 0; i < actual; i += 1) {
      const angle = (Math.PI * 2 * i) / actual + (Math.random() - 0.5) * 0.2;
      const speed = (1.6 + Math.random() * 4.4) * (options.power || 1);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: 0.014 + Math.random() * 0.018,
        size: 1.8 + Math.random() * 2.2,
        color: i % 3 === 0 ? secondaryColor : primaryColor,
      });
    }

    if (options.shake) triggerShake();
    if (options.playSound !== false) sound.playBurst();
  }

  function animateFireworks(now) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = REDUCED_MOTION ? "rgba(0, 0, 0, 0.35)" : "rgba(0, 0, 0, 0.18)";
    ctx.fillRect(0, 0, vw, vh);
    ctx.globalCompositeOperation = "lighter";

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.055;
      p.alpha -= p.decay;

      if (p.alpha <= 0.02) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const interval = finaleMode ? 320 : 1900;
    if (!REDUCED_MOTION && now - autoLaunchTimer > interval) {
      autoLaunchTimer = now;
      const rx = vw * (0.14 + Math.random() * 0.72);
      const ry = vh * (0.12 + Math.random() * 0.42);
      spawnFirework(rx, ry, {
        count: finaleMode ? (IS_MOBILE ? 30 : 48) : (IS_MOBILE ? 20 : 28),
        power: finaleMode ? 1.15 : 0.9,
        shake: false,
        playSound: finaleMode,
      });
    }

    window.requestAnimationFrame(animateFireworks);
  }

  window.requestAnimationFrame(animateFireworks);

  // Click-to-boom anywhere outside buttons/inputs/game arena
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, input, .game-arena")) return;
    spawnFirework(e.clientX, e.clientY, {
      count: IS_MOBILE ? 32 : 48,
      power: 1.1,
      shake: true,
    });
  });

  /* =========================================================
     3. SOUND TOGGLE
     ========================================================= */
  const soundToggle = document.getElementById("sound-toggle");
  const soundIcon = document.getElementById("sound-icon").querySelector("use");
  const soundLabel = document.getElementById("sound-label");

  soundToggle.addEventListener("click", () => {
    const on = sound.toggle();
    soundToggle.setAttribute("aria-pressed", String(on));
    soundIcon.setAttribute("href", on ? "#icon-sound-on" : "#icon-sound-off");
    soundLabel.textContent = on ? "Nhạc: Bật" : "Nhạc: Tắt";
  });

  /* =========================================================
     4. PERSONALIZED GREETING & SHARE LINK (?name=...)
     ========================================================= */
  const greetingText = document.getElementById("greeting-text");
  const nameInput = document.getElementById("name-input");
  const shareUrlInput = document.getElementById("share-url");
  const copyBtn = document.getElementById("copy-link-btn");
  const copyIcon = document.getElementById("copy-icon").querySelector("use");
  const copyLabel = document.getElementById("copy-label");
  const copyFeedback = document.getElementById("copy-feedback");

  function sanitizeName(raw) {
    return (raw || "").trim().slice(0, 40);
  }

  function updateGreetingAndLink(rawName) {
    const name = sanitizeName(rawName);
    greetingText.textContent = name
      ? `Chúc mừng năm mới 2027, ${name} ơi!`
      : "Chúc mừng năm mới 2027!";

    const base = window.location.href.split("?")[0].split("#")[0];
    shareUrlInput.value = name ? `${base}?name=${encodeURIComponent(name)}` : base;
  }

  const params = new URLSearchParams(window.location.search);
  const initialName = sanitizeName(params.get("name"));
  if (initialName) {
    nameInput.value = initialName;
  }
  updateGreetingAndLink(initialName);

  nameInput.addEventListener("input", () => {
    updateGreetingAndLink(nameInput.value);
    copyFeedback.textContent = "";
  });

  copyBtn.addEventListener("click", async () => {
    const link = shareUrlInput.value;
    let copied = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(link);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied) {
      shareUrlInput.select();
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }
    }
    copyLabel.textContent = copied ? "Đã copy!" : "Hãy copy tay";
    copyIcon.setAttribute("href", copied ? "#icon-check" : "#icon-copy");
    copyFeedback.textContent = copied
      ? "Đã sao chép đường link. Dán gửi bạn bè ngay nhé!"
      : "Không tự copy được, bạn bấm giữ vào ô đường link để sao chép.";
    window.setTimeout(() => {
      copyLabel.textContent = "Copy link";
      copyIcon.setAttribute("href", "#icon-copy");
    }, 2200);
  });

  /* =========================================================
     5. COUNTDOWN TO NEW YEAR 2027 + FINALE MODE
     ========================================================= */
  const TARGET_TIME = new Date("2027-01-01T00:00:00+07:00").getTime();
  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMinutes = document.getElementById("cd-minutes");
  const cdSeconds = document.getElementById("cd-seconds");
  const countdownGrid = document.getElementById("countdown-grid");
  const countdownLabel = document.getElementById("countdown-label");
  const finaleBanner = document.getElementById("finale-banner");
  const previewFinaleBtn = document.getElementById("preview-finale-btn");

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function activateFinale() {
    if (finaleMode) return;
    finaleMode = true;
    countdownLabel.textContent = "Chào đón thời khắc 2027!";
    countdownGrid.classList.add("hidden");
    finaleBanner.classList.remove("hidden");
    previewFinaleBtn.textContent = "Đang bắn pháo hoa lớn";
    for (let i = 0; i < 4; i += 1) {
      window.setTimeout(() => {
        spawnFirework(vw * (0.2 + i * 0.2), vh * (0.2 + (i % 2) * 0.16), {
          count: IS_MOBILE ? 34 : 52,
          power: 1.2,
          shake: i === 0,
        });
      }, i * 240);
    }
  }

  function tickCountdown() {
    if (finaleMode) return;
    const diff = TARGET_TIME - Date.now();
    if (diff <= 0) {
      activateFinale();
      return;
    }
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    cdDays.textContent = pad(days);
    cdHours.textContent = pad(hours);
    cdMinutes.textContent = pad(minutes);
    cdSeconds.textContent = pad(seconds);
  }

  tickCountdown();
  window.setInterval(tickCountdown, 1000);

  previewFinaleBtn.addEventListener("click", () => {
    if (!finaleMode) {
      activateFinale();
    } else {
      spawnFirework(vw * (0.2 + Math.random() * 0.6), vh * (0.18 + Math.random() * 0.28), {
        count: IS_MOBILE ? 36 : 56,
        power: 1.25,
        shake: true,
      });
    }
  });

  /* =========================================================
     6. RÚT LÌ XÌ / GIEO QUẺ 2027 (116 QUẺ SHUFFLE-BAG, KHÔNG TRÙNG)
     ========================================================= */
  const FORTUNES = Array.isArray(window.NEW_YEAR_FORTUNES) && window.NEW_YEAR_FORTUNES.length
    ? window.NEW_YEAR_FORTUNES
    : [{ cat: "May mắn", text: "Chúc mừng năm mới 2027 bình an và rực rỡ!" }];

  const envelopeBtns = Array.from(document.querySelectorAll(".envelope-btn"));
  const fortuneCard = document.getElementById("fortune-card");
  const fortuneCategory = document.getElementById("fortune-category");
  const fortuneLucky = document.getElementById("fortune-lucky");
  const fortuneText = document.getElementById("fortune-text");
  const fortuneProgress = document.getElementById("fortune-progress");
  const redrawBtn = document.getElementById("redraw-btn");

  // Fisher-Yates shuffle bag so all 116 fortunes appear before any repeats
  let fortuneDeck = [];
  let drawnCount = 0;

  function refillDeck() {
    fortuneDeck = FORTUNES.map((_, i) => i);
    for (let i = fortuneDeck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [fortuneDeck[i], fortuneDeck[j]] = [fortuneDeck[j], fortuneDeck[i]];
    }
    drawnCount = 0;
  }

  function updateFortuneProgress() {
    if (fortuneProgress) {
      fortuneProgress.textContent = `${drawnCount} / ${FORTUNES.length}`;
    }
  }

  refillDeck();
  updateFortuneProgress();

  function openFortune(btn) {
    if (fortuneDeck.length === 0) {
      refillDeck();
    }
    const idx = fortuneDeck.pop();
    drawnCount += 1;
    updateFortuneProgress();

    const f = FORTUNES[idx];
    const luckyNum = Math.floor(Math.random() * 90) + 10;

    envelopeBtns.forEach((b) => b.classList.remove("picked"));
    if (btn) btn.classList.add("picked");

    fortuneCategory.textContent = f.cat;
    fortuneLucky.textContent = String(luckyNum);
    fortuneText.textContent = f.text;

    fortuneCard.classList.remove("hidden");
    fortuneCard.style.animation = "none";
    void fortuneCard.offsetWidth;
    fortuneCard.style.animation = "";

    sound.playCoin(true);
    const rect = btn ? btn.getBoundingClientRect() : fortuneCard.getBoundingClientRect();
    spawnFirework(rect.left + rect.width / 2, rect.top + rect.height / 2, {
      count: IS_MOBILE ? 24 : 36,
      power: 0.95,
      shake: false,
      playSound: false,
    });
  }

  envelopeBtns.forEach((btn) => {
    btn.addEventListener("click", () => openFortune(btn));
  });

  redrawBtn.addEventListener("click", () => {
    const nextBtn = envelopeBtns[Math.floor(Math.random() * envelopeBtns.length)];
    openFortune(nextBtn);
  });

  /* =========================================================
     7. MINI-GAME 10 GIÂY: CHỤP LẤY MAY MẮN
     ========================================================= */
  const gameArena = document.getElementById("game-arena");
  const gameOverlay = document.getElementById("game-overlay");
  const gameStatusText = document.getElementById("game-status-text");
  const gameRank = document.getElementById("game-rank");
  const gameTimeEl = document.getElementById("game-time");
  const gameScoreEl = document.getElementById("game-score");
  const gameStartBtn = document.getElementById("game-start-btn");

  const GAME_DURATION = 10000;
  let gameRunning = false;
  let gameScore = 0;
  let gameStartTime = 0;
  let spawnTimer = null;
  let rafGameId = null;
  const fallingItems = [];

  function getRankTitle(score) {
    if (score >= 16) return "Đại Gia Phát Lộc 2027";
    if (score >= 11) return "Cao Thủ Săn Lì Xì";
    if (score >= 6) return "Thần Tài Tập Sự";
    return "Tân Binh Rút Quẻ";
  }

  function clearFallingItems() {
    fallingItems.forEach((item) => item.el.remove());
    fallingItems.length = 0;
  }

  function showCatchPop(x, y, label) {
    const pop = document.createElement("span");
    pop.className = "catch-pop";
    pop.textContent = label;
    pop.style.left = `${x}px`;
    pop.style.top = `${y}px`;
    gameArena.appendChild(pop);
    window.setTimeout(() => pop.remove(), 540);
  }

  function spawnFallingItem() {
    if (!gameRunning) return;
    const isEnvelope = Math.random() < 0.35;
    const points = isEnvelope ? 2 : 1;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `falling-item${isEnvelope ? " is-envelope" : ""}`;
    btn.setAttribute("aria-label", isEnvelope ? "Bắt bao lì xì (+2 điểm)" : "Bắt đồng xu (+1 điểm)");

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    const use = document.createElementNS(svgNS, "use");
    use.setAttribute("href", isEnvelope ? "#icon-envelope" : "#icon-coin");
    svg.appendChild(use);
    btn.appendChild(svg);

    const arenaWidth = gameArena.clientWidth || 300;
    const x = Math.max(8, Math.random() * Math.max(10, arenaWidth - 58));
    const speed = (120 + Math.random() * 110) / 1000; // px per ms
    const item = { el: btn, x, y: -56, speed, caught: false };

    btn.style.transform = `translate3d(${x}px, ${item.y}px, 0)`;

    btn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (!gameRunning || item.caught) return;
      item.caught = true;
      gameScore += points;
      gameScoreEl.textContent = String(gameScore);
      sound.playCoin(isEnvelope);
      showCatchPop(item.x + 25, Math.max(12, item.y + 10), `+${points}`);
      btn.remove();
    });

    gameArena.appendChild(btn);
    fallingItems.push(item);
  }

  function endGame() {
    gameRunning = false;
    if (spawnTimer !== null) {
      window.clearInterval(spawnTimer);
      spawnTimer = null;
    }
    if (rafGameId !== null) {
      window.cancelAnimationFrame(rafGameId);
      rafGameId = null;
    }
    clearFallingItems();
    gameTimeEl.textContent = "0.0s";
    gameStartBtn.textContent = "Chơi lại";
    gameStartBtn.disabled = false;
    gameOverlay.classList.remove("hidden");
    gameStatusText.textContent = `Hết giờ! Bạn bắt được ${gameScore} điểm may mắn.`;
    gameRank.textContent = `Danh hiệu: ${getRankTitle(gameScore)}`;
    gameRank.classList.remove("hidden");
    const rect = gameArena.getBoundingClientRect();
    spawnFirework(rect.left + rect.width / 2, rect.top + 60, {
      count: IS_MOBILE ? 28 : 42,
      power: 1.05,
      shake: false,
    });
  }

  let lastFrame = 0;
  function stepGame(now) {
    if (!gameRunning) return;
    const elapsed = now - gameStartTime;
    const remaining = Math.max(0, GAME_DURATION - elapsed);
    gameTimeEl.textContent = `${(remaining / 1000).toFixed(1)}s`;

    const dt = lastFrame ? now - lastFrame : 16;
    lastFrame = now;
    const arenaH = gameArena.clientHeight || 280;

    for (let i = fallingItems.length - 1; i >= 0; i -= 1) {
      const item = fallingItems[i];
      if (item.caught) {
        fallingItems.splice(i, 1);
        continue;
      }
      item.y += item.speed * dt;
      item.el.style.transform = `translate3d(${item.x}px, ${item.y}px, 0)`;
      if (item.y > arenaH + 16) {
        item.el.remove();
        fallingItems.splice(i, 1);
      }
    }

    if (remaining <= 0) {
      endGame();
      return;
    }
    rafGameId = window.requestAnimationFrame(stepGame);
  }

  function startGame() {
    clearFallingItems();
    gameScore = 0;
    gameScoreEl.textContent = "0";
    gameTimeEl.textContent = "10.0s";
    gameRunning = true;
    gameStartTime = performance.now();
    lastFrame = gameStartTime;
    gameStartBtn.textContent = "Đang chơi...";
    gameStartBtn.disabled = true;
    gameOverlay.classList.add("hidden");
    gameRank.classList.add("hidden");

    spawnFallingItem();
    spawnTimer = window.setInterval(spawnFallingItem, 420);
    rafGameId = window.requestAnimationFrame(stepGame);
  }

  gameStartBtn.addEventListener("click", startGame);

  /* =========================================================
     8. VÒNG QUAY VẬN MAY 2027 (SVG WHEEL)
     ========================================================= */
  const WHEEL_PRIZES = [
    { label: "Trà sữa miễn phí", color: "#b51736" },
    { label: "Lì xì x2", color: "#1c2848" },
    { label: "Crush nhắn trước", color: "#8f1d32" },
    { label: "Qua môn nhẹ tênh", color: "#213158" },
    { label: "Săn sale trúng lớn", color: "#b51736" },
    { label: "Ngủ sớm 1 tuần", color: "#1c2848" },
    { label: "Cả năm bình an", color: "#8f1d32" },
    { label: "Đổi vận rực rỡ", color: "#213158" },
  ];

  const wheelSvg = document.getElementById("wheel-svg");
  const wheelSlices = document.getElementById("wheel-slices");
  const wheelSpinBtn = document.getElementById("wheel-spin-btn");
  const wheelResult = document.getElementById("wheel-result");
  const wheelResultText = document.getElementById("wheel-result-text");
  let wheelAngle = 0;
  let wheelSpinning = false;

  (function buildWheel() {
    if (!wheelSlices) return;
    const svgNS = "http://www.w3.org/2000/svg";
    const cx = 160;
    const cy = 160;
    const r = 148;
    const sliceDeg = 360 / WHEEL_PRIZES.length;

    WHEEL_PRIZES.forEach((prize, i) => {
      const startDeg = i * sliceDeg - 90;
      const endDeg = startDeg + sliceDeg;
      const sr = (startDeg * Math.PI) / 180;
      const er = (endDeg * Math.PI) / 180;
      const x1 = cx + r * Math.cos(sr);
      const y1 = cy + r * Math.sin(sr);
      const x2 = cx + r * Math.cos(er);
      const y2 = cy + r * Math.sin(er);

      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`);
      path.setAttribute("fill", prize.color);
      path.setAttribute("stroke", "#f5c451");
      path.setAttribute("stroke-width", "2");
      wheelSlices.appendChild(path);

      const midDeg = startDeg + sliceDeg / 2;
      const text = document.createElementNS(svgNS, "text");
      text.setAttribute("x", String(cx + 92));
      text.setAttribute("y", String(cy + 4));
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("fill", "#f8f5ec");
      text.setAttribute("font-size", "11");
      text.setAttribute("font-weight", "700");
      text.setAttribute("font-family", "Be Vietnam Pro, sans-serif");
      text.setAttribute("transform", `rotate(${midDeg} ${cx} ${cy})`);
      text.textContent = prize.label;
      wheelSlices.appendChild(text);
    });
  })();

  if (wheelSpinBtn) {
    wheelSpinBtn.addEventListener("click", () => {
      if (wheelSpinning) return;
      wheelSpinning = true;
      wheelSpinBtn.disabled = true;
      wheelSpinBtn.textContent = "Đang quay...";

      const sliceDeg = 360 / WHEEL_PRIZES.length;
      const winIndex = Math.floor(Math.random() * WHEEL_PRIZES.length);
      const targetOffset = 360 - (winIndex * sliceDeg + sliceDeg / 2);
      const spins = 5 * 360;
      wheelAngle = Math.ceil(wheelAngle / 360) * 360 + spins + targetOffset;
      wheelSvg.style.transform = `rotate(${wheelAngle}deg)`;
      sound.playBurst();

      const waitMs = REDUCED_MOTION ? 50 : 3900;
      window.setTimeout(() => {
        const prize = WHEEL_PRIZES[winIndex];
        wheelResultText.textContent = `${prize.label}!`;
        wheelResult.classList.remove("hidden");
        wheelSpinning = false;
        wheelSpinBtn.disabled = false;
        wheelSpinBtn.textContent = "Quay lại";
        sound.playCoin(true);
        const rect = wheelSvg.getBoundingClientRect();
        spawnFirework(rect.left + rect.width / 2, rect.top + rect.height / 2, {
          count: IS_MOBILE ? 24 : 38,
          power: 1,
          shake: false,
          playSound: false,
        });
      }, waitMs);
    });
  }

  /* =========================================================
     9. ĐO ĐỘ HỢP NĂM 2027
     ========================================================= */
  const matchForm = document.getElementById("match-form");
  const matchNameA = document.getElementById("match-name-a");
  const matchNameB = document.getElementById("match-name-b");
  const matchResult = document.getElementById("match-result");
  const matchScore = document.getElementById("match-score");
  const matchVerdict = document.getElementById("match-verdict");

  if (matchForm) {
    matchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const a = sanitizeName(matchNameA.value);
      const b = sanitizeName(matchNameB.value);
      if (!a || !b) return;

      const pair = [a.toLowerCase(), b.toLowerCase()].sort().join("::2027::");
      let hash = 0;
      for (let i = 0; i < pair.length; i += 1) {
        hash = (hash * 31 + pair.charCodeAt(i)) >>> 0;
      }
      const percent = 60 + (hash % 41); // 60% - 100% festive fun!
      let verdict = "Khá ăn ý — rủ nhau đi ăn uống đầu năm là thân ngay!";
      if (percent >= 92) {
        verdict = "Hợp nhau như trời sinh — 2027 dự báo có nhiều kỷ niệm đỉnh cao!";
      } else if (percent >= 80) {
        verdict = "Cặp bài trùng năm mới, làm việc hay đi chơi đều rất mượt.";
      }

      matchScore.textContent = `${percent}%`;
      matchVerdict.textContent = `${a} & ${b}: ${verdict}`;
      matchResult.classList.remove("hidden");
      sound.playCoin(percent >= 90);
    });
  }

  /* =========================================================
     10. THẢ ĐÈN TRỜI ƯỚC NGUYỆN 2027 (LOCAL STORAGE + SUPABASE READY)
     ========================================================= */
  const WISH_STORAGE_KEY = "ny2027_wishes";
  const lanternForm = document.getElementById("lantern-form");
  const wishInput = document.getElementById("wish-input");
  const lanternStage = document.getElementById("lantern-stage");
  const wishList = document.getElementById("wish-list");
  const wishCount = document.getElementById("wish-count");

  function loadWishes() {
    try {
      const raw = window.localStorage.getItem(WISH_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
    } catch {
      return [];
    }
  }

  function saveWishes(items) {
    try {
      window.localStorage.setItem(WISH_STORAGE_KEY, JSON.stringify(items.slice(0, 12)));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  function renderWishes(items) {
    if (!wishList) return;
    wishList.textContent = "";
    items.slice(0, 6).forEach((entry) => {
      const li = document.createElement("li");
      li.className = "wish-item";
      li.textContent = `${entry.name}: “${entry.text}”`;
      wishList.appendChild(li);
    });
    if (wishCount) wishCount.textContent = String(items.length);
  }

  function releaseLanternVisual() {
    if (!lanternStage) return;
    const el = document.createElement("span");
    el.className = "sky-lantern";
    el.style.left = `${12 + Math.random() * 76}%`;
    lanternStage.appendChild(el);
    window.setTimeout(() => el.remove(), 4800);
  }

  const storedWishes = loadWishes();
  renderWishes(storedWishes);

  if (lanternForm) {
    lanternForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = (wishInput.value || "").trim().slice(0, 140);
      if (!text) return;
      const sender = sanitizeName(nameInput.value) || "Ẩn danh";
      const updated = [{ name: sender, text }, ...loadWishes()].slice(0, 12);
      saveWishes(updated);
      renderWishes(updated);
      wishInput.value = "";
      releaseLanternVisual();
      sound.playCoin(true);
    });
  }
})();
