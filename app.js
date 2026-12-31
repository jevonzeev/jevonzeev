const USER = 'jevonzeev';
const PROXY_URL = 'https://wolfofjah.gilazeev444.workers.dev';
const HIDDEN_REPOS = ['first-contributions'];
const PRIORITY = ['floccusbackupguard', 'lafvin4drobotarm', 'voteideaboard', 'jevonzeev'];
const PRIVATE_ENTRIES = [{ name: 'tech-jcorp', url: 'https://tech-jcorp.org/', isPrivate: true, image: 'assets/tech-jcorp.jpeg' }];

const $ = (id) => document.getElementById(id);

// Browser storage can be blocked, so every access is guarded.
const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  },
};

let lang = store.get('jz_lang') === 'en' ? 'en' : 'he';
let repos = [];
let activeLang = null;
let loadStatus = 'loading';

const t = (key) => TEXT[lang][key] || key;

function applyLanguage() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  document.title = t('pageTitle');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document
    .querySelectorAll('[data-i18n-aria]')
    .forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  renderPet();
  renderProjects();
}

/* ---------- Archive (grouped by primary language) ---------- */

function description(repo) {
  const hebrew = PROJECT_DESCRIPTIONS_HE[repo.name.toLowerCase()];
  if (repo.isPrivate) return t('privateSourceNote');
  if (lang === 'he' && hebrew) return hebrew;
  return (
    (repo.description || '').replace(/\(Developed with artificial intelligence\)/gi, '').trim() ||
    t('noDescription')
  );
}

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function card(repo) {
  const article = element('article', 'panel card');
  if (repo.image) {
    const img = element('img');
    img.alt = '';
    img.src = repo.image;
    article.appendChild(img);
  } else if (!repo.isPrivate) {
    const img = element('img');
    img.alt = '';
    img.loading = 'lazy';
    const base = `https://raw.githubusercontent.com/${USER}/${repo.name}/main/doc/${repo.name}`;
    const extensions = ['jpg', 'jpeg', 'png'];
    img.onerror = () => {
      const next = extensions.shift();
      if (next) img.src = `${base}.${next}`;
      else img.remove();
    };
    img.onerror(); // loads the first extension
    article.appendChild(img);
  }
  const body = element('div', 'card-body');
  const title = element('h3', '', repo.name);
  title.dir = 'ltr';
  body.appendChild(title);
  if (repo.language) body.appendChild(element('bdi', 'lang-tag', repo.language));
  const text = element('p', '', description(repo));
  text.dir = 'auto';
  body.appendChild(text);
  const link = element('a', 'button', t(repo.isPrivate ? 'visitSite' : 'viewRepo'));
  link.href = repo.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  body.appendChild(link);
  article.appendChild(body);
  return article;
}

function renderProjects() {
  const all = [...repos, ...PRIVATE_ENTRIES];
  const tabs = $('tabs');
  tabs.replaceChildren();
  const languages = [...new Set(all.map((repo) => repo.language).filter(Boolean))].sort();
  [null, ...languages].forEach((name) => {
    const tab = element('button', 'tab');
    tab.append(element('bdi', '', name || t('all')));
    tab.type = 'button';
    tab.setAttribute('aria-pressed', String(activeLang === name));
    tab.onclick = () => {
      activeLang = name;
      renderProjects();
    };
    tabs.appendChild(tab);
  });

  const query = $('repo-search').value.toLowerCase().trim();
  const shown = all.filter(
    (repo) =>
      (!activeLang || repo.language === activeLang) &&
      `${repo.name} ${description(repo)} ${repo.language || ''}`.toLowerCase().includes(query),
  );
  $('grid').replaceChildren(...shown.map(card));

  const note =
    loadStatus === 'loading'
      ? 'loading'
      : loadStatus === 'error'
        ? 'loadError'
        : shown.length
          ? null
          : 'noResults';
  $('projects-note').textContent = note ? t(note) : '';
}

/* ---------- Data ---------- */

async function query(graphql) {
  const res = await fetch(PROXY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: graphql, variables: { login: USER } }),
  });
  if (!res.ok) throw new Error('Proxy error ' + res.status);
  return (await res.json()).data;
}

async function loadCommits() {
  const data = await query(
    'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{contributionCount}}}}}}',
  );
  const total = data.user.contributionsCollection.contributionCalendar.weeks
    .flatMap((week) => week.contributionDays)
    .slice(-7)
    .reduce((sum, day) => sum + day.contributionCount, 0);
  setCommits(total);
}

async function loadRepos() {
  try {
    const data = await query(
      'query($login:String!){user(login:$login){repositories(first:30,orderBy:{field:UPDATED_AT,direction:DESC},privacy:PUBLIC){nodes{name description url primaryLanguage{name}}}}}',
    );
    const rank = (repo) => {
      const i = PRIORITY.indexOf(repo.name.toLowerCase());
      return i === -1 ? PRIORITY.length : i;
    };
    repos = data.user.repositories.nodes
      .filter((repo) => !HIDDEN_REPOS.includes(repo.name.toLowerCase()))
      .map((repo) => ({ ...repo, language: repo.primaryLanguage?.name || null }))
      .sort((a, b) => rank(a) - rank(b));
    loadStatus = 'ready';
  } catch (err) {
    console.error(err);
    loadStatus = 'error';
  }
  renderProjects();
}

/* ---------- Start ---------- */

$('lang-toggle').addEventListener('click', () => {
  lang = lang === 'he' ? 'en' : 'he';
  store.set('jz_lang', lang);
  applyLanguage();
});
$('repo-search').addEventListener('input', renderProjects);
startDaemon();
applyLanguage();
loadCommits().catch((err) => console.error(err));
loadRepos();
