// Guitar strings
const STRINGS = [
  { name: "E4" },
  { name: "B3" },
  { name: "G3" },
  { name: "D3" },
  { name: "A2" },
  { name: "E2" }
];

// Every spelling is treated as a separate prompt.
// Example: G# and Ab are separate entries.
const CHROMATIC = [
  ["C", "B#"],
  ["C#", "Db"],
  ["D"],
  ["D#", "Eb"],
  ["E", "Fb"],
  ["F", "E#"],
  ["F#", "Gb"],
  ["G"],
  ["G#", "Ab"],
  ["A"],
  ["A#", "Bb"],
  ["B", "Cb"]
];

// Open-string pitches
const OPEN_SEMITONES = {
  E4: 4,
  B3: 11,
  G3: 7,
  D3: 2,
  A2: 9,
  E2: 4
};

const COOLDOWN_TURNS = 8;

// Timer duration in milliseconds.
// Default duration is 6 seconds.
let durationMs = 6000;

// HTML elements
const setupScreen = document.getElementById("setupScreen");
const practiceScreen = document.getElementById("practiceScreen");

const stringCards = [...document.querySelectorAll(".string-card")];

const selectAllBtn = document.getElementById("selectAllBtn");
const startBtn = document.getElementById("startBtn");

const setupError = document.getElementById("setupError");
const timeInput = document.getElementById("timeInput");
const timeError = document.getElementById("timeError");

const noteDisplay = document.getElementById("noteDisplay");
const turnLabel = document.getElementById("turnLabel");

const timerBar = document.getElementById("timerBar");
const secondsLeft = document.getElementById("secondsLeft");

const notesCount = document.getElementById("notesCount");
const stringsCount = document.getElementById("stringsCount");

const pauseBtn = document.getElementById("pauseBtn");
const nextBtn = document.getElementById("nextBtn");
const restartBtn = document.getElementById("restartBtn");
const backBtn = document.getElementById("backBtn");

const pauseMessage = document.getElementById("pauseMessage");

// Session variables
let selectedStrings = new Set(["E4"]);

let pool = [];
let history = [];
let current = null;

let turn = 0;
let paused = false;
let running = false;

let deadline = 0;
let remaining = durationMs;

let rafId = null;


// Get selected guitar strings
function getSelectedStrings() {
  return STRINGS.filter(string =>
    selectedStrings.has(string.name)
  );
}


// Create all possible notes for selected strings
function buildPool() {
  const result = [];

  for (const string of getSelectedStrings()) {
    const open = OPEN_SEMITONES[string.name];

    // Fret 0 through fret 12
    for (let fret = 0; fret <= 12; fret++) {

      const pitch = (open + fret) % 12;

      // Add every spelling separately
      for (const noteName of CHROMATIC[pitch]) {

        result.push({
          key: `${string.name}|${fret}|${noteName}`,
          string: string.name,
          fret: fret,
          noteName: noteName,
          label: `${string.name} – ${noteName}`
        });

      }
    }
  }

  return result;
}


// Choose a random note
function chooseNext() {

  // Block notes shown in the previous 8 turns
  const blocked = new Set(
    history
      .slice(-COOLDOWN_TURNS)
      .map(item => item.key)
  );

  const available = pool.filter(
    item => !blocked.has(item.key)
  );

  // The pool is large enough for the cooldown.
  return available[
    Math.floor(Math.random() * available.length)
  ];
}


// Display the next note
function showNextNote() {

  if (!running || pool.length === 0) {
    return;
  }

  // Save previous note in history
  if (current) {
    history.push(current);
  }

  // Choose new note
  current = chooseNext();

  turn++;

  // Update screen
  noteDisplay.textContent = current.label;

  turnLabel.textContent =
    `TURN ${String(turn).padStart(2, "0")}`;

  notesCount.textContent = String(turn);

  // Reset timer
  remaining = durationMs;

  deadline = performance.now() + remaining;

  updateTimer(durationMs);

  cancelAnimationFrame(rafId);

  rafId = requestAnimationFrame(tick);
}


// Update timer display
function updateTimer(ms) {

  const clamped = Math.max(
    0,
    Math.min(durationMs, ms)
  );

  secondsLeft.textContent =
    (clamped / 1000).toFixed(1);

  timerBar.style.transform =
    `scaleX(${clamped / durationMs})`;
}


// Timer animation
function tick(now) {

  if (!running || paused) {
    return;
  }

  remaining = Math.max(0, deadline - now);

  updateTimer(remaining);

  // Time finished
  if (remaining <= 0) {
    showNextNote();
    return;
  }

  rafId = requestAnimationFrame(tick);
}


// Start practice session
function startSession() {

  // Check string selection
  if (selectedStrings.size === 0) {
    setupError.textContent =
      "Please select at least one string.";
    return;
  }

  // Validate timer input
  const chosenSeconds = Number(timeInput.value);

  if (
    !Number.isInteger(chosenSeconds) ||
    chosenSeconds < 1 ||
    chosenSeconds > 20
  ) {
    timeError.textContent =
      "Please enter a whole number between 1 and 20.";
    return;
  }

  // Save selected duration
  durationMs = chosenSeconds * 1000;

  timeError.textContent = "";
  setupError.textContent = "";

  // Prepare session
  pool = buildPool();

  history = [];
  current = null;

  turn = 0;

  paused = false;
  running = true;

  remaining = durationMs;

  // Update string count
  stringsCount.textContent =
    String(selectedStrings.size);

  // Switch screens
  setupScreen.classList.add("hidden");
  practiceScreen.classList.remove("hidden");

  pauseBtn.textContent = "Ⅱ Pause";

  pauseMessage.classList.add("hidden");

  // Show first note
  showNextNote();
}


// Pause or resume
function pauseSession() {

  if (!running) {
    return;
  }

  if (!paused) {

    // Pause
    paused = true;

    remaining = Math.max(
      0,
      deadline - performance.now()
    );

    cancelAnimationFrame(rafId);

    pauseBtn.textContent = "▶ Resume";

    pauseMessage.classList.remove("hidden");

  } else {

    // Resume
    paused = false;

    deadline = performance.now() + remaining;

    pauseBtn.textContent = "Ⅱ Pause";

    pauseMessage.classList.add("hidden");

    rafId = requestAnimationFrame(tick);
  }
}


// Stop session
function stopSession() {

  running = false;
  paused = false;

  cancelAnimationFrame(rafId);
}


// Restart session
function restartSession() {

  if (!running) {
    return;
  }

  pool = buildPool();

  history = [];

  turn = 0;

  current = null;

  paused = false;

  pauseBtn.textContent = "Ⅱ Pause";

  pauseMessage.classList.add("hidden");

  showNextNote();
}


// Select or deselect strings
stringCards.forEach(card => {

  card.addEventListener("click", () => {

    const name = card.dataset.string;

    if (selectedStrings.has(name)) {
      selectedStrings.delete(name);
    } else {
      selectedStrings.add(name);
    }

    card.classList.toggle(
      "selected",
      selectedStrings.has(name)
    );

    selectAllBtn.textContent =
      selectedStrings.size === STRINGS.length
        ? "Clear all"
        : "Select all";

    setupError.textContent = "";
  });

});


// Select all or clear all strings
selectAllBtn.addEventListener("click", () => {

  if (selectedStrings.size === STRINGS.length) {

    selectedStrings.clear();

  } else {

    selectedStrings = new Set(
      STRINGS.map(string => string.name)
    );

  }

  stringCards.forEach(card => {

    card.classList.toggle(
      "selected",
      selectedStrings.has(card.dataset.string)
    );

  });

  selectAllBtn.textContent =
    selectedStrings.size === STRINGS.length
      ? "Clear all"
      : "Select all";

  setupError.textContent = "";
});


// Clear timer error while editing
timeInput.addEventListener("input", () => {
  timeError.textContent = "";
});


// Button events
startBtn.addEventListener("click", startSession);

pauseBtn.addEventListener("click", pauseSession);


// Skip current note
nextBtn.addEventListener("click", () => {

  if (running && !paused) {
    showNextNote();
  }

});


// Restart button
restartBtn.addEventListener("click", restartSession);


// Return to setup screen
backBtn.addEventListener("click", () => {

  stopSession();

  practiceScreen.classList.add("hidden");

  setupScreen.classList.remove("hidden");
});