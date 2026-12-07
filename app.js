const GITHUB_USERNAME = 'jevonzeev';
const PROXY_URL = 'https://wolfofjah.gilazeev444.workers.dev';

const PRIORITY_REPOS = [
  'floccusbackupguard',
  'lafvin4drobotarm',
  'voteideaboard',
  'jevonzeev',
];

const HIDDEN_REPOS = [
  'first-contributions',
];

const SPRITE_MAP = {
  SLEEPING: 'assets/sleeping.jpg',
  HUMAN: 'assets/human.jpg',
  WEREWOLF: 'assets/werewolf.jpg',
};

const STATUS_MAP = {
  SLEEPING: { label: 'Sleeping', css: 'sleeping' },
  HUMAN: { label: 'Awake', css: 'human' },
  WEREWOLF: { label: 'Werewolf Mode', css: 'werewolf' },
};

const STORIES = [
  'John audited Linux services until midnight and passed out at the keyboard.',
  'A clean commit history beats a clever hack every single time.',
  'One hundred commits in a week and Werewolf John still refused to touch production on Friday.',
  'Lock down permissions first and debug second.',
];

let allLoadedRepos = [];
let activeCategory = 'ALL';

let pet = {
  form: 'SLEEPING',
  sleepiness: 60,
  energy: 10,
  happiness: 50,
  commits: 0,
  lastTick: Date.now(),
};

function saveState() {
  try {
    localStorage.setItem('wj_pet', JSON.stringify(pet));
  } catch (err) {
    // Ignore storage quota or private mode errors
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem('wj_pet');
    if (!raw) return;

    const saved = JSON.parse(raw);
    const elapsedMinutes = (Date.now() - (saved.lastTick || Date.now())) / 60000;

    saved.sleepiness = Math.min(100, (saved.sleepiness ?? 60) + elapsedMinutes * 0.4);
    saved.happiness = Math.max(0, (saved.happiness ?? 50) - elapsedMinutes * 0.3);
    saved.lastTick = Date.now();
    pet = Object.assign(pet, saved);
  } catch (err) {
    // Fallback to default state if stored JSON is invalid
  }
}

function tick() {
  const now = Date.now();
  const elapsedMinutes = (now - pet.lastTick) / 60000;
  pet.lastTick = now;

  pet.happiness = Math.max(0, pet.happiness - elapsedMinutes * 1.0);

  if (pet.form === 'HUMAN') {
    pet.sleepiness = Math.min(100, pet.sleepiness + elapsedMinutes * 0.8);
    pet.energy = Math.max(0, pet.energy - elapsedMinutes * 0.3);

    if (pet.sleepiness >= 100) {
      pet.form = 'SLEEPING';
      setHint('John ran out of steam and fell asleep.');
    }
  }

  saveState();
  updatePetUI();
}

function actionPoke() {
  showReaction('!');
  pet.form = 'HUMAN';
  pet.sleepiness = Math.max(0, pet.sleepiness - 20);
  pet.happiness = Math.min(100, pet.happiness + 5);
  setHint('John is awake and ready.');
  saveState();
  updatePetUI();
}

function actionPet() {
  showReaction('+');
  pet.happiness = Math.min(100, pet.happiness + 12);
  setHint(pet.form === 'WEREWOLF' ? 'The werewolf settles down a bit.' : 'Happiness increased.');
  saveState();
  updatePetUI();
}

function actionFeedBurger() {
  showReaction('+');
  pet.sleepiness = Math.min(100, pet.sleepiness + 30);
  pet.happiness = Math.min(100, pet.happiness + 8);
  if (pet.sleepiness >= 100) {
    pet.form = 'SLEEPING';
    setHint('Too much burger. John fell asleep.');
  } else {
    setHint('Burger fed. Sleepiness increased.');
  }
  saveState();
  updatePetUI();
}

function actionFeedCoffee() {
  showReaction('+');
  pet.energy = Math.min(100, pet.energy + 35);
  pet.sleepiness = Math.max(0, pet.sleepiness - 10);
  pet.happiness = Math.min(100, pet.happiness + 5);

  if (pet.energy >= 80) {
    pet.form = 'WEREWOLF';
    setHint('Energy overload. Werewolf mode active.');
  } else {
    setHint('Coffee fed. Energy boosted.');
  }
  saveState();
  updatePetUI();
}

function actionFeedSteak() {
  showReaction('+');
  pet.form = 'HUMAN';
  pet.energy = Math.max(0, pet.energy - 40);
  pet.sleepiness = Math.max(0, pet.sleepiness - 20);
  pet.happiness = Math.min(100, pet.happiness + 15);
  setHint('Steak fed. John returns to human form.');
  saveState();
  updatePetUI();
}

function actionMoonlitMelody() {
  showReaction('~');
  flashMoonOverlay();
  setTimeout(() => {
    pet.form = 'SLEEPING';
    pet.energy = Math.max(0, pet.energy - 50);
    pet.happiness = Math.min(100, pet.happiness + 20);
    setHint('Moonlit melody played. John is sleeping.');
    saveState();
    updatePetUI();
  }, 1200);
}

function openStory() {
  const story = STORIES[Math.floor(Math.random() * STORIES.length)];
  openStoryDialog(story, () => {
    pet.form = 'SLEEPING';
    pet.sleepiness = 100;
    pet.happiness = Math.min(100, pet.happiness + 10);
    setHint('Log closed. John went back to sleep.');
    saveState();
    updatePetUI();
  });
}

function updatePetUI() {
  const display = document.getElementById('pet-display');
  const sprite = document.getElementById('pet-sprite');
  const statusLbl = document.getElementById('pet-status-label');
  const formVal = document.getElementById('form-val');
  const energyVal = document.getElementById('energy-val');
  const energyBar = document.getElementById('energy-bar');
  const commitsVal = document.getElementById('commits-val');
  const sleepyVal = document.getElementById('sleepy-val');
  const sleepyBar = document.getElementById('sleepy-bar');
  const happyVal = document.getElementById('happy-val');
  const happyBar = document.getElementById('happy-bar');
  const controls = document.getElementById('pet-controls');

  sprite.src = SPRITE_MAP[pet.form];
  sprite.alt = 'Werewolf John state: ' + pet.form.toLowerCase();
  display.className = 'state-' + pet.form.toLowerCase();

  const status = STATUS_MAP[pet.form];
  statusLbl.textContent = status.label;
  statusLbl.className = 'pet-status ' + status.css;

  formVal.textContent = pet.form;
  energyVal.textContent = Math.round(pet.energy) + '%';
  commitsVal.textContent = pet.commits;
  sleepyVal.textContent = Math.round(pet.sleepiness) + '%';
  happyVal.textContent = Math.round(pet.happiness) + '%';

  setBar(energyBar, pet.energy);
  setBar(sleepyBar, pet.sleepiness);
  setBar(happyBar, pet.happiness);

  updateFoodTray();

  controls.innerHTML = '';
  buildButtons(controls);
}

function setBar(barEl, value) {
  barEl.style.width = value + '%';
  barEl.classList.remove('level-low', 'level-mid', 'level-high');
  if (value >= 66) {
    barEl.classList.add('level-high');
  } else if (value >= 33) {
    barEl.classList.add('level-mid');
  } else {
    barEl.classList.add('level-low');
  }
}

function updateFoodTray() {
  const tray = document.getElementById('food-tray');
  const itemBurger = document.getElementById('food-burger');
  const itemCoffee = document.getElementById('food-coffee');
  const itemSteak = document.getElementById('food-steak');
  const itemMoon = document.getElementById('food-moon');

  if (pet.form === 'SLEEPING') {
    tray.style.display = 'none';
  } else if (pet.form === 'HUMAN') {
    tray.style.display = '';
    itemBurger.style.display = '';
    itemCoffee.style.display = '';
    itemSteak.style.display = 'none';
    itemMoon.style.display = 'none';
  } else {
    tray.style.display = '';
    itemBurger.style.display = 'none';
    itemCoffee.style.display = 'none';
    itemSteak.style.display = '';
    itemMoon.style.display = '';
  }
}

function buildButtons(controls) {
  if (pet.form === 'SLEEPING') {
    controls.appendChild(makeBtn('Poke', 'poke-btn', actionPoke));
  } else if (pet.form === 'HUMAN') {
    controls.appendChild(makeBtn('Read Log', 'story-btn', openStory));
    controls.appendChild(makeBtn('Pet', 'poke-btn', actionPet));
  } else {
    controls.appendChild(makeBtn('Calm Wolf', 'poke-btn', actionPet));
  }
}

function makeBtn(label, className, handler) {
  const btn = document.createElement('button');
  btn.className = 'pet-btn ' + className;
  btn.textContent = label;
  btn.addEventListener('click', handler);
  return btn;
}

function setHint(text) {
  const el = document.getElementById('pet-hint');
  if (el) el.textContent = text;
}

function showReaction(symbol) {
  const display = document.getElementById('pet-display');
  const el = document.createElement('div');
  el.className = 'reaction-overlay';
  el.textContent = symbol;
  display.appendChild(el);
  setTimeout(() => el.remove(), 750);
}

function flashMoonOverlay() {
  const display = document.getElementById('pet-display');
  const overlay = document.createElement('div');
  overlay.className = 'moon-overlay';
  overlay.innerHTML = '<img src="assets/moon.jpg" alt="Moon" style="width:100%;height:100%;object-fit:cover;opacity:0.55;">';
  display.appendChild(overlay);
  setTimeout(() => overlay.remove(), 1200);
}

function openStoryDialog(story, onClose) {
  const dialog = document.getElementById('story-dialog');
  const storyText = document.getElementById('story-text');
  storyText.textContent = story;
  dialog.showModal();

  const closeBtn = document.getElementById('story-close-btn');
  function handleClose() {
    dialog.close();
    closeBtn.removeEventListener('click', handleClose);
    if (onClose) onClose();
  }
  closeBtn.addEventListener('click', handleClose);
}

async function ghGraphQL(query, variables) {
  const res = await fetch(PROXY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error('GitHub Proxy API Error');
  const json = await res.json();
  return json.data;
}

async function fetchRecentCommits() {
  const data = await ghGraphQL(
    'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}',
    { login: GITHUB_USERNAME }
  );
  const days = data.user.contributionsCollection.contributionCalendar.weeks
    .reduce((acc, week) => acc.concat(week.contributionDays), []);
  const lastSevenDays = days.slice(-7);
  const total = lastSevenDays.reduce((sum, day) => sum + day.contributionCount, 0);
  return { total };
}

function sanitizeDescription(text) {
  if (!text) return 'Repository source and documentation.';
  return text.replace(/\(Developed with artificial intelligence\)/gi, '').trim();
}

async function fetchRepos() {
  const data = await ghGraphQL(
    'query($login:String!){user(login:$login){repositories(first:30,orderBy:{field:UPDATED_AT,direction:DESC},privacy:PUBLIC){nodes{name description url openGraphImageUrl primaryLanguage{name} repositoryTopics(first:5){nodes{topic{name}}}}}}}',
    { login: GITHUB_USERNAME }
  );

  const repos = data.user.repositories.nodes
    .filter((repo) => !HIDDEN_REPOS.includes(repo.name.toLowerCase()))
    .map((repo) => {
      const folder = repo.name.toLowerCase() === 'jevonzeev' ? 'jevonzeev' : repo.name;
      const file = folder + '.jpg';
      const coverUrl = 'https://raw.githubusercontent.com/' + GITHUB_USERNAME + '/' + folder + '/main/doc/' + file;

      return {
        name: repo.name,
        description: sanitizeDescription(repo.description),
        url: repo.url,
        image: coverUrl,
        fallbackImage: repo.openGraphImageUrl,
        language: repo.primaryLanguage ? repo.primaryLanguage.name : null,
        topics: repo.repositoryTopics.nodes.map((item) => item.topic.name),
      };
    });

  repos.sort((a, b) => {
    const rankA = PRIORITY_REPOS.indexOf(a.name.toLowerCase());
    const rankB = PRIORITY_REPOS.indexOf(b.name.toLowerCase());
    if (rankA === -1 && rankB === -1) return 0;
    if (rankA === -1) return 1;
    if (rankB === -1) return -1;
    return rankA - rankB;
  });

  return repos;
}

function categorize(repo) {
  if (repo.topics && repo.topics.length > 0) {
    const primary = repo.topics[0];
    return primary.charAt(0).toUpperCase() + primary.slice(1).replace(/-/g, ' ');
  }
  return repo.language || 'General';
}

function renderCategoryTabs(repos) {
  const counts = {};
  repos.forEach((repo) => {
    const cat = categorize(repo);
    counts[cat] = (counts[cat] || 0) + 1;
  });

  const tabsContainer = document.getElementById('category-tabs');
  if (!tabsContainer) return;
  tabsContainer.innerHTML = '';

  const allTab = document.createElement('button');
  allTab.className = 'category-tab active';
  allTab.textContent = 'All (' + repos.length + ')';
  allTab.addEventListener('click', () => {
    setActiveTab(allTab);
    activeCategory = 'ALL';
    applyFilters();
  });
  tabsContainer.appendChild(allTab);

  Object.keys(counts).forEach((cat) => {
    const tab = document.createElement('button');
    tab.className = 'category-tab';
    tab.textContent = cat + ' (' + counts[cat] + ')';
    tab.addEventListener('click', () => {
      setActiveTab(tab);
      activeCategory = cat;
      applyFilters();
    });
    tabsContainer.appendChild(tab);
  });
}

function applyFilters() {
  const input = document.getElementById('repo-search');
  const query = input ? input.value.toLowerCase().trim() : '';

  const filtered = allLoadedRepos.filter((repo) => {
    const matchesCategory = activeCategory === 'ALL' || categorize(repo) === activeCategory;
    const matchesText = !query ||
      repo.name.toLowerCase().includes(query) ||
      repo.description.toLowerCase().includes(query) ||
      (repo.language && repo.language.toLowerCase().includes(query));
    return matchesCategory && matchesText;
  });

  renderProjects(filtered);
}

function renderProjects(repos) {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;
  grid.innerHTML = '';

  if (repos.length === 0) {
    grid.innerHTML = '<div class="empty-state"><p>No matching projects found.</p></div>';
    return;
  }

  repos.forEach((repo) => {
    const card = document.createElement('article');
    card.className = 'project-card';

    if (repo.image) {
      const img = document.createElement('img');
      img.className = 'project-image';
      img.src = repo.image;
      img.alt = repo.name + ' preview';
      img.loading = 'lazy';
      img.onerror = function() {
        if (repo.fallbackImage && this.src !== repo.fallbackImage) {
          this.src = repo.fallbackImage;
        } else {
          this.style.display = 'none';
        }
      };
      card.appendChild(img);
    }

    const content = document.createElement('div');
    content.className = 'project-content';

    const topMeta = document.createElement('div');
    topMeta.className = 'project-top-meta';

    const title = document.createElement('h3');
    title.className = 'project-title';
    title.textContent = repo.name;
    topMeta.appendChild(title);

    if (repo.language) {
      const lang = document.createElement('span');
      lang.className = 'project-lang';
      lang.textContent = repo.language;
      topMeta.appendChild(lang);
    }

    content.appendChild(topMeta);

    const desc = document.createElement('p');
    desc.className = 'project-description';
    desc.textContent = repo.description;
    content.appendChild(desc);

    const link = document.createElement('a');
    link.className = 'project-link';
    link.href = repo.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'View Repository';
    content.appendChild(link);

    card.appendChild(content);
    grid.appendChild(card);
  });
}

function setActiveTab(activeEl) {
  document.querySelectorAll('.category-tab').forEach((tab) => tab.classList.remove('active'));
  activeEl.classList.add('active');
}

function setupMotionEffects() {
  const progressBar = document.getElementById('scroll-progress');
  const backToTopBtn = document.getElementById('back-to-top');
  const avatarFrame = document.getElementById('avatar-frame');
  const trackedSections = Array.from(document.querySelectorAll('section[id], main[id]'));
  const navLinks = Array.from(document.querySelectorAll('.nav-link[data-section]'));
  const revealBlocks = document.querySelectorAll('.reveal-block');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const updateActiveNav = () => {
    const viewMid = window.scrollY + window.innerHeight * 0.35;
    let currentId = null;

    for (const sec of trackedSections) {
      if (sec.offsetTop <= viewMid) {
        currentId = sec.id;
      }
    }

    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('data-section') === currentId);
    });
  };

  const updateScrollState = () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrolledRatio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
    if (progressBar) {
      progressBar.style.width = (scrolledRatio * 100).toFixed(1) + '%';
    }
    if (backToTopBtn) {
      if (window.scrollY > 220) {
        backToTopBtn.classList.add('visible');
      } else {
        backToTopBtn.classList.remove('visible');
      }
    }
    if (avatarFrame && !reducedMotion) {
      const shift = Math.min(10, window.scrollY * 0.025);
      avatarFrame.style.setProperty('--avatar-shift', shift.toFixed(1) + 'px');
    }
    updateActiveNav();
  };

  window.addEventListener('scroll', updateScrollState, { passive: true });
  updateScrollState();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    revealBlocks.forEach((el) => observer.observe(el));
  } else {
    revealBlocks.forEach((el) => el.classList.add('is-visible'));
  }
}

async function init() {
  loadState();
  updatePetUI();
  setupMotionEffects();

  const searchInput = document.getElementById('repo-search');
  if (searchInput) {
    searchInput.addEventListener('input', applyFilters);
  }

  try {
    const commitData = await fetchRecentCommits();
    pet.commits = commitData.total;
    if (!localStorage.getItem('wj_pet')) {
      pet.energy = Math.min(100, commitData.total * 15);
      if (pet.energy >= 80) pet.form = 'WEREWOLF';
      else if (commitData.total > 0) pet.form = 'HUMAN';
    }
    updatePetUI();
  } catch (err) {
    console.error('Failed to load commit count:', err);
  }

  try {
    allLoadedRepos = await fetchRepos();
    renderCategoryTabs(allLoadedRepos);
    renderProjects(allLoadedRepos);
  } catch (err) {
    console.error('Failed to load repositories:', err);
  }

  setInterval(tick, 26000);
  saveState();
}

init();
