const difficultySettings = {
  easy: {
    goal: 650,
    spawnInterval: 1400,
    visibleTime: 1200,
    label: "Easy mode gives you more time per target."
  },
  medium: {
    goal: 900,
    spawnInterval: 1000,
    visibleTime: 860,
    label: "Medium mode balances speed and precision."
  },
  hard: {
    goal: 1200,
    spawnInterval: 760,
    visibleTime: 620,
    label: "Hard mode demands quick and accurate clicks."
  }
};

const roundLength = 30;
const bestScoreKey = "targetTapBestScore";

const elements = {
  difficulty: document.getElementById("difficulty"),
  difficultyHint: document.getElementById("difficultyHint"),
  musicToggle: document.getElementById("musicToggle"),
  startBtn: document.getElementById("startBtn"),
  pauseBtn: document.getElementById("pauseBtn"),
  resetBtn: document.getElementById("resetBtn"),
  statusMessage: document.getElementById("statusMessage"),
  summaryTitle: document.getElementById("summaryTitle"),
  summaryMessage: document.getElementById("summaryMessage"),
  timeValue: document.getElementById("timeValue"),
  urgencyLabel: document.getElementById("urgencyLabel"),
  timerFill: document.getElementById("timerFill"),
  scoreValue: document.getElementById("scoreValue"),
  goalValue: document.getElementById("goalValue"),
  bestValue: document.getElementById("bestValue"),
  reactionValue: document.getElementById("reactionValue"),
  lastHitValue: document.getElementById("lastHitValue"),
  hitsValue: document.getElementById("hitsValue"),
  gameArea: document.getElementById("gameArea"),
  target: document.getElementById("target")
};

const state = {
  running: false,
  paused: false,
  score: 0,
  goal: difficultySettings.medium.goal,
  timeLeft: roundLength,
  bestScore: readBestScore(),
  reactionTimes: [],
  lastHitScore: 0,
  hits: 0,
  goalReached: false,
  visibleSince: 0,
  timers: {
    countdown: null,
    spawn: null,
    hide: null,
    music: null,
    musicAccent: null
  },
  audioContext: null
};

function readBestScore() {
  try {
    return Number(window.localStorage.getItem(bestScoreKey) || 0);
  } catch (error) {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(bestScoreKey, String(score));
  } catch (error) {
    return;
  }
}

function getSettings() {
  return difficultySettings[elements.difficulty.value];
}

function resetRoundMetrics() {
  state.score = 0;
  state.timeLeft = roundLength;
  state.reactionTimes = [];
  state.lastHitScore = 0;
  state.hits = 0;
  state.goalReached = false;
  state.visibleSince = 0;
}

function updateDifficultyDisplay() {
  const settings = getSettings();
  state.goal = settings.goal;
  elements.goalValue.textContent = String(settings.goal);
  elements.difficultyHint.textContent = `${capitalize(elements.difficulty.value)} mode: ${settings.label} Hit ${settings.goal} points in ${roundLength} seconds.`;

  if (!state.running) {
    setStatus(`Mode: ${capitalize(elements.difficulty.value)}. Reach ${settings.goal} points before time runs out.`);
  }
}

function updateStats() {
  elements.timeValue.textContent = `${state.timeLeft}s`;
  elements.scoreValue.textContent = String(state.score);
  elements.goalValue.textContent = String(state.goal);
  elements.bestValue.textContent = String(state.bestScore);
  elements.lastHitValue.textContent = `${state.lastHitScore} pts`;
  elements.hitsValue.textContent = String(state.hits);

  const averageReaction = getAverageReactionTime();
  elements.reactionValue.textContent = averageReaction ? `${averageReaction} ms` : "0 ms";
  updateTimerUi();
}

function updateTimerUi() {
  const remainingRatio = Math.max(0, state.timeLeft / roundLength);
  elements.timerFill.style.width = `${remainingRatio * 100}%`;

  if (state.timeLeft <= 8) {
    elements.urgencyLabel.textContent = "Final sprint";
    elements.urgencyLabel.classList.add("warning");
    return;
  }

  if (state.timeLeft <= 16) {
    elements.urgencyLabel.textContent = "Pick up the pace";
    elements.urgencyLabel.classList.remove("warning");
    return;
  }

  elements.urgencyLabel.textContent = "Steady pace";
  elements.urgencyLabel.classList.remove("warning");
}

function updateControls() {
  elements.startBtn.disabled = state.running;
  elements.pauseBtn.disabled = !state.running;
  elements.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
  elements.difficulty.disabled = state.running;
}

function setStatus(message) {
  elements.statusMessage.textContent = message;
}

function setSummary(title, message) {
  elements.summaryTitle.textContent = title;
  elements.summaryMessage.textContent = message;
}

function startGame() {
  clearAllTimers();
  resetRoundMetrics();
  hideTarget();

  state.running = true;
  state.paused = false;
  state.goal = getSettings().goal;

  updateStats();
  updateControls();
  setStatus("Round started. Click the center ring for the biggest score.");
  setSummary(
    "Round In Progress",
    "Your recap will appear here when the round ends."
  );

  ensureAudioReady();
  startCountdown();
  scheduleNextTarget(350);
  startMusicLoop(120);
}

function pauseOrResumeGame() {
  if (!state.running) {
    return;
  }

  state.paused = !state.paused;

  if (state.paused) {
    clearAllTimers();
    hideTarget();
    setStatus("Game paused. Press Resume to continue the round.");
  } else {
    setStatus("Back in action. Go for the center ring.");
    ensureAudioReady();
    startCountdown();
    scheduleNextTarget(300);
    startMusicLoop(80);
  }

  updateControls();
}

function resetGame() {
  clearAllTimers();
  state.running = false;
  state.paused = false;
  resetRoundMetrics();
  hideTarget();
  updateDifficultyDisplay();
  updateStats();
  updateControls();
  setSummary(
    "Round Recap",
    "Start a round to generate your score summary."
  );
}

function finishGame() {
  clearAllTimers();
  hideTarget();
  state.running = false;
  state.paused = false;

  persistBestScore();

  const averageReaction = getAverageReactionTime();
  const won = state.score >= state.goal;

  setStatus(
    won
      ? `Round complete. You cleared the ${state.goal}-point goal and finished with ${state.score}.`
      : `Time's up. You scored ${state.score}. Aim for ${state.goal} points next round.`
  );

  setSummary(
    won ? "Victory Recap" : "Round Complete",
    buildSummaryMessage(averageReaction)
  );

  updateStats();
  updateControls();
}

function buildSummaryMessage(averageReaction) {
  if (!state.hits) {
    return "No successful hits were recorded this round. Try again and go straight for the center.";
  }

  return `You landed ${state.hits} hits for ${state.score} total points. Your average reaction time was ${averageReaction} ms, and your best round score is ${state.bestScore}.`;
}

function persistBestScore() {
  if (state.score <= state.bestScore) {
    return;
  }

  state.bestScore = state.score;
  saveBestScore(state.bestScore);
}

function getAverageReactionTime() {
  if (!state.reactionTimes.length) {
    return 0;
  }

  const total = state.reactionTimes.reduce((sum, time) => sum + time, 0);
  return Math.round(total / state.reactionTimes.length);
}

function startCountdown() {
  state.timers.countdown = window.setInterval(() => {
    if (!isRoundActive()) {
      return;
    }

    state.timeLeft -= 1;
    updateStats();

    if (state.timeLeft <= 0) {
      finishGame();
    }
  }, 1000);
}

function scheduleNextTarget(delay) {
  const settings = getSettings();

  state.timers.spawn = window.setTimeout(() => {
    if (!isRoundActive()) {
      return;
    }

    showTarget();

    state.timers.hide = window.setTimeout(() => {
      hideTarget();
      scheduleNextTarget(settings.spawnInterval);
    }, settings.visibleTime);
  }, delay ?? settings.spawnInterval);
}

function showTarget() {
  const areaRect = elements.gameArea.getBoundingClientRect();
  const targetStyle = window.getComputedStyle(elements.target);
  const targetWidth = parseFloat(targetStyle.width) || 88;
  const targetHeight = parseFloat(targetStyle.height) || 88;
  const margin = 18;
  const maxX = Math.max(margin, areaRect.width - targetWidth - margin);
  const maxY = Math.max(margin, areaRect.height - targetHeight - 90);
  const x = randomBetween(margin, maxX);
  const y = randomBetween(margin, maxY);

  elements.target.style.left = `${x}px`;
  elements.target.style.top = `${y}px`;
  elements.target.classList.remove("hidden");
  state.visibleSince = Date.now();
}

function hideTarget() {
  elements.target.classList.add("hidden");
  state.visibleSince = 0;
}

function handleTargetClick(event) {
  if (!isRoundActive() || elements.target.classList.contains("hidden")) {
    return;
  }

  const reactionTime = Date.now() - state.visibleSince;
  const hitScore = calculateHitScore(event);
  const hitLabel = describeHitQuality(hitScore);

  state.reactionTimes.push(reactionTime);
  state.lastHitScore = hitScore;
  state.hits += 1;
  state.score += hitScore;

  persistBestScore();

  clearTimeout(state.timers.hide);
  animateTargetHit();
  hideTarget();
  updateStats();
  if (!state.goalReached && state.score >= state.goal) {
    state.goalReached = true;
    setStatus(`Goal cleared. ${hitLabel} +${hitScore} points in ${reactionTime} ms. Keep going for a bigger high score.`);
  } else {
    setStatus(`${hitLabel} +${hitScore} points in ${reactionTime} ms.`);
  }

  scheduleNextTarget(220);
}

function calculateHitScore(event) {
  const rect = elements.target.getBoundingClientRect();
  const radius = rect.width / 2;
  const offsetX = event.clientX - rect.left - radius;
  const offsetY = event.clientY - rect.top - radius;
  const distanceFromCenter = Math.hypot(offsetX, offsetY);
  const normalizedDistance = Math.min(distanceFromCenter / radius, 1);

  return Math.max(20, Math.round(100 - normalizedDistance * 80));
}

function describeHitQuality(hitScore) {
  if (hitScore >= 90) {
    return "Bullseye";
  }

  if (hitScore >= 70) {
    return "Clean hit";
  }

  return "Edge hit";
}

function animateTargetHit() {
  elements.target.classList.remove("hit");
  void elements.target.offsetWidth;
  elements.target.classList.add("hit");
}

function startMusicLoop(delay) {
  clearTimeout(state.timers.music);

  if (delay) {
    state.timers.music = window.setTimeout(runMusicPulse, delay);
    return;
  }

  runMusicPulse();
}

function runMusicPulse() {
  if (!isRoundActive() || !elements.musicToggle.checked) {
    return;
  }

  ensureAudioReady();

  if (!state.audioContext) {
    return;
  }

  const urgency = 1 - state.timeLeft / roundLength;
  const pulseInterval = Math.max(180, Math.round(760 - urgency * 520));
  const baseFrequency = 180 + urgency * 220 + (state.timeLeft <= 8 ? 90 : 0);
  const duration = 0.09 + urgency * 0.06;
  const volume = 0.018 + urgency * 0.05;

  playTone(baseFrequency, duration, volume);

  if (state.timeLeft <= 8) {
    state.timers.musicAccent = window.setTimeout(() => {
      playTone(baseFrequency * 1.18, 0.06, volume * 0.72);
    }, 90);
  }

  state.timers.music = window.setTimeout(runMusicPulse, pulseInterval);
}

function ensureAudioReady() {
  if (!elements.musicToggle.checked) {
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    return;
  }

  if (!state.audioContext) {
    state.audioContext = new AudioContextClass();
  }

  if (state.audioContext.state === "suspended") {
    state.audioContext.resume().catch(() => {
      return;
    });
  }
}

function playTone(frequency, duration, volume) {
  if (!state.audioContext) {
    return;
  }

  const startTime = state.audioContext.currentTime;
  const oscillator = state.audioContext.createOscillator();
  const gainNode = state.audioContext.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(frequency, startTime);
  oscillator.frequency.linearRampToValueAtTime(frequency + 28, startTime + duration);

  gainNode.gain.setValueAtTime(0.0001, startTime);
  gainNode.gain.exponentialRampToValueAtTime(volume, startTime + 0.02);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(gainNode);
  gainNode.connect(state.audioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.03);
}

function clearAllTimers() {
  clearTimeout(state.timers.spawn);
  clearTimeout(state.timers.hide);
  clearTimeout(state.timers.music);
  clearTimeout(state.timers.musicAccent);
  clearInterval(state.timers.countdown);

  state.timers.spawn = null;
  state.timers.hide = null;
  state.timers.music = null;
  state.timers.musicAccent = null;
  state.timers.countdown = null;
}

function isRoundActive() {
  return state.running && !state.paused && state.timeLeft > 0;
}

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

elements.startBtn.addEventListener("click", startGame);
elements.pauseBtn.addEventListener("click", pauseOrResumeGame);
elements.resetBtn.addEventListener("click", resetGame);
elements.difficulty.addEventListener("change", () => {
  updateDifficultyDisplay();
  updateStats();
});
elements.musicToggle.addEventListener("change", () => {
  if (!elements.musicToggle.checked) {
    clearTimeout(state.timers.music);
    clearTimeout(state.timers.musicAccent);
    return;
  }

  if (isRoundActive()) {
    startMusicLoop();
  }
});
elements.target.addEventListener("click", handleTargetClick);

updateDifficultyDisplay();
updateStats();
updateControls();
setSummary(
  "Round Recap",
  "Start a round to generate your score summary."
);
