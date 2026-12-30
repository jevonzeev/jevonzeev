/*
 * Daemon: a small pet with three states.
 *
 *   SLEEPING  rests until woken; fatigue goes down.
 *   HUMAN     awake; gets tired and falls asleep at 100% fatigue.
 *   WEREWOLF  triggered by high energy; burns energy until it calms down.
 *
 * Uses $, t, lang and store from app.js. app.js calls startDaemon().
 */

const STATES = {
  SLEEPING: { sprite: 'assets/sleeping.jpg', label: 'statusSleeping' },
  HUMAN: { sprite: 'assets/human.jpg', label: 'statusHuman' },
  WEREWOLF: { sprite: 'assets/werewolf.jpg', label: 'statusWerewolf' },
};

const SAVE_KEY = 'wj_pet';
const TICK_MS = 26000;
const MELODY_MS = 1200;
const REACTION_MS = 800;
const WOLF_ENERGY = 80; // at or above this, coffee or commits turn him
const CALM_ENERGY = 50; // below this, the wolf turns back on its own
const ENERGY_PER_COMMIT = 15;

// Change per minute in each state.
const DRIFT = {
  SLEEPING: { sleepiness: -1, energy: 0, happiness: -0.2 },
  HUMAN: { sleepiness: 0.8, energy: -0.3, happiness: -1 },
  WEREWOLF: { sleepiness: 0, energy: -1, happiness: -1 },
};

const pet = {
  form: 'SLEEPING',
  sleepiness: 60,
  energy: 10,
  happiness: 50,
  commits: null,
  lastTick: Date.now(),
};

let isFirstVisit = true;
let isPlayingMelody = false;
let hintKey = null;

const clamp = (value) => Math.min(100, Math.max(0, value));

/* ---------- Saving and loading ---------- */

function loadPet() {
  let saved;
  try {
    saved = JSON.parse(store.get(SAVE_KEY));
  } catch {
    return; // damaged save: keep the defaults
  }
  if (!saved) return;

  isFirstVisit = false;
  if (Object.hasOwn(STATES, saved.form)) pet.form = saved.form;
  for (const key of ['sleepiness', 'energy', 'happiness']) {
    if (Number.isFinite(saved[key])) pet[key] = clamp(saved[key]);
  }
  if (Number.isFinite(saved.lastTick)) pet.lastTick = saved.lastTick;
}

/** Apply changes, keep stats within 0-100, save and redraw. */
function updatePet(changes = {}, hint = null) {
  Object.assign(pet, changes);
  for (const key of ['sleepiness', 'energy', 'happiness']) {
    pet[key] = clamp(pet[key]);
  }
  if (hint) hintKey = hint;
  store.set(SAVE_KEY, JSON.stringify(pet));
  renderPet();
}

/* ---------- Drawing ---------- */

function renderPet() {
  const { sprite, label } = STATES[pet.form];
  const stage = $('stage');
  const state = pet.form.toLowerCase();

  // Only touch the artwork when the state really changes.
  if (stage.dataset.state !== state) {
    stage.dataset.state = state;
    $('sprite').src = sprite;
    stage.classList.remove('swap');
    void stage.offsetWidth; // restarts the CSS animation
    stage.classList.add('swap');
  }
  if ($('state-label').textContent !== t(label)) {
    $('state-label').textContent = t(label);
  }

  renderMeter('sleepy', pet.sleepiness);
  renderMeter('energy', pet.energy);
  renderMeter('happy', pet.happiness);
  $('commits-val').textContent = pet.commits ?? '–';
  $('hint').textContent = hintKey ? t(hintKey) : '';

  renderButtons();
}

function renderMeter(name, value) {
  $(`${name}-val`).textContent = `${Math.round(value)}%`;
  $(`${name}-bar`).value = value;
}

/** Show only the buttons that belong to the current state. */
function renderButtons() {
  const focused = document.activeElement;

  for (const button of document.querySelectorAll('[data-show]')) {
    button.hidden = button.dataset.show !== pet.form;
    button.disabled = isPlayingMelody;
  }
  $('supply').hidden = pet.form === 'SLEEPING';

  // Keep keyboard users in place when the button they pressed disappears.
  if (focused?.dataset.show && focused.hidden) {
    document.querySelector(`[data-show="${pet.form}"]`)?.focus({ preventScroll: true });
  }
}

/** Float an emoji up over the pet. */
function react(emoji) {
  const bubble = document.createElement('span');
  bubble.className = 'reaction';
  bubble.textContent = emoji;
  bubble.setAttribute('aria-hidden', 'true');
  $('stage').append(bubble);
  setTimeout(() => bubble.remove(), REACTION_MS);
}

/* ---------- Actions (one per button) ---------- */

function wake() {
  react('❗');
  updatePet(
    {
      form: 'HUMAN',
      sleepiness: pet.sleepiness - 20,
      happiness: pet.happiness + 5,
    },
    'hintAwake',
  );
}

function petJohn() {
  react('🐾');
  updatePet({ happiness: pet.happiness + 12 }, 'hintPetHuman');
}

function calm() {
  react('🐾');
  updatePet({ form: 'HUMAN', energy: Math.min(pet.energy, CALM_ENERGY) }, 'hintPetWolf');
}

function feedBurger() {
  react('🍔');
  const sleepiness = pet.sleepiness + 30;
  const fallsAsleep = sleepiness >= 100;
  updatePet(
    {
      form: fallsAsleep ? 'SLEEPING' : pet.form,
      sleepiness,
      happiness: pet.happiness + 8,
    },
    fallsAsleep ? 'hintBurgerTooMuch' : 'hintBurger',
  );
}

function feedCoffee() {
  react('☕');
  const energy = pet.energy + 35;
  const turnsWolf = energy >= WOLF_ENERGY;
  updatePet(
    {
      form: turnsWolf ? 'WEREWOLF' : pet.form,
      energy,
      sleepiness: pet.sleepiness - 10,
    },
    turnsWolf ? 'hintCoffeeWolf' : 'hintCoffee',
  );
}

function feedSteak() {
  react('🥩');
  updatePet(
    {
      form: 'HUMAN',
      energy: pet.energy - 40,
      sleepiness: pet.sleepiness - 20,
      happiness: pet.happiness + 15,
    },
    'hintSteak',
  );
}

function playMelody() {
  react('🎵');

  const moon = document.createElement('img');
  moon.className = 'moon';
  moon.src = 'assets/moon.jpg';
  moon.alt = '';
  $('stage').append(moon);

  isPlayingMelody = true;
  renderPet();

  setTimeout(() => {
    moon.remove();
    isPlayingMelody = false;
    updatePet(
      {
        form: 'SLEEPING',
        energy: pet.energy - 50,
        happiness: pet.happiness + 20,
      },
      'hintMelody',
    );
  }, MELODY_MS);
}

function readLog() {
  const stories = PET_STORIES[lang];
  $('log-text').textContent = stories[Math.floor(Math.random() * stories.length)];
  $('log-dialog').showModal();
}

const ACTIONS = {
  poke: wake,
  ping: petJohn,
  calm,
  burger: feedBurger,
  coffee: feedCoffee,
  steak: feedSteak,
  melody: playMelody,
  log: readLog,
};

/* ---------- Time and GitHub activity ---------- */

/** Move the stats forward by however long it has been. */
function tick() {
  const now = Date.now();
  const minutes = Math.max(0, now - pet.lastTick) / 60000;
  const drift = DRIFT[pet.form];

  const changes = {
    lastTick: now,
    sleepiness: pet.sleepiness + drift.sleepiness * minutes,
    energy: pet.energy + drift.energy * minutes,
    happiness: pet.happiness + drift.happiness * minutes,
  };
  let hint = null;

  if (pet.form === 'HUMAN' && changes.sleepiness >= 100) {
    changes.form = 'SLEEPING';
    hint = 'hintOutOfSteam';
  } else if (pet.form === 'WEREWOLF' && changes.energy < CALM_ENERGY) {
    changes.form = 'HUMAN';
    hint = 'hintPetWolf';
  }

  updatePet(changes, hint);
}

/** Called once with this week's commit count. */
function setCommits(total) {
  const changes = { commits: total };

  // A new visitor starts in the state that matches the week's activity.
  if (isFirstVisit && !hintKey && total > 0) {
    changes.energy = total * ENERGY_PER_COMMIT;
    changes.form = changes.energy >= WOLF_ENERGY ? 'WEREWOLF' : 'HUMAN';
  }
  updatePet(changes);
}

function startDaemon() {
  loadPet();

  // Load all artwork up front so a state change never shows a blank frame.
  for (const { sprite } of Object.values(STATES)) {
    new Image().src = sprite;
  }

  for (const button of document.querySelectorAll('[data-action]')) {
    button.addEventListener('click', ACTIONS[button.dataset.action]);
  }
  $('log-dialog').addEventListener('close', () => updatePet({}, 'hintLogClosed'));

  tick();
  setInterval(tick, TICK_MS);
}
