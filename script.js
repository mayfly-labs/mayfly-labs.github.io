// The page's interactions: the two phones, the paths in the drawing, the recording and the copy button.

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Builds an element from a tag, its properties and its children, so anyone's text only ever lands as text.
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else if (key === 'style') el.style.cssText = value;
    else if (value === true) el.setAttribute(key, '');
    else if (value !== false && value != null) el.setAttribute(key, value);
  }
  el.append(...children.flat().filter((child) => child != null && child !== false));
  return el;
}

const ICONS = {
  check: '<path d="M5 12l5 5l10 -10"/>',
  plus: '<path d="M12 5l0 14"/><path d="M5 12l14 0"/>',
};

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'i');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name];
  return svg;
}

const clock = (at) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function ago(at) {
  const minutes = Math.round((Date.now() - at) / 60e3);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.round(minutes / 60)} h ago`;
}

function revealOnScroll() {
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      seen.unobserve(entry.target);
    }
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach((el) => seen.observe(el));
}

function navOnScroll() {
  const nav = document.querySelector('.nav');
  const update = () => nav.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', update, { passive: true });
  update();
}

// The two phones show the same app as two people see it. What one does reaches the other through your computer.
const APPS = {
  'baby-diary': {
    accent: '#D6336C',
    people: {
      a: { name: 'Ana' },
      b: { name: 'Bo' },
    },
    start: (now) => ({ feeds: [{ id: 'f2', at: now - 2.1 * 3600e3, side: 'left' }, { id: 'f1', at: now - 5.3 * 3600e3, side: 'right' }] }),
    apply(state, change) {
      const id = `f${Date.now()}`;
      state.feeds.unshift({ id, at: Date.now(), side: change.add });
      return id;
    },
    body(role, state, act) {
      const list = h('div', { class: 'entries' }, state.feeds.map((feed) =>
        h('div', { class: 'entry', 'data-key': feed.id }, h('span', {}, clock(feed.at)), h('span', {}, feed.side), h('span', { class: 'by' }, 'Ana'))));
      if (role === 'a') {
        const log = (side, label) => h('button', { class: 'app-button', type: 'button', onclick: () => act({ add: side }) }, icon('plus'), label);
        return [h('h5', {}, 'Log a feed'), h('div', { class: 'row2' }, log('left', 'Left'), log('right', 'Right')), h('h5', {}, 'Today'), list];
      }
      const last = state.feeds[0];
      return [h('div', { class: 'big', 'data-key': last.id }, h('h5', {}, 'Last feed'), h('strong', {}, ago(last.at)), `${last.side} side at `, h('span', { class: 'nowrap' }, clock(last.at))), h('h5', {}, 'Today'), list];
    },
  },
  'shopping-list': {
    accent: '#2F9E44',
    people: {
      a: { name: 'Ana' },
      b: { name: 'Bo' },
    },
    start: () => ({ items: [
      { id: 'i1', name: 'Oat milk', by: 'Bo', done: false },
      { id: 'i2', name: 'Eggs', by: 'Ana', done: true },
      { id: 'i3', name: 'Tomatoes', by: 'Ana', done: false },
      { id: 'i4', name: 'Coffee beans', by: 'Bo', done: false },
    ] }),
    apply(state, change, by) {
      if (change.toggle) {
        const item = state.items.find(({ id }) => id === change.toggle);
        item.done = !item.done;
        return item.id;
      }
      const id = `i${Date.now()}`;
      state.items.push({ id, name: change.add, by, done: false });
      return id;
    },
    body(role, state, act, drafts) {
      const add = h('form', { class: 'add', onsubmit: (event) => {
        event.preventDefault();
        const name = drafts[role].trim();
        drafts[role] = '';
        if (name) act({ add: name });
      } },
      h('input', { name: 'item', placeholder: 'Add an item', maxlength: 40, autocomplete: 'off', 'aria-label': 'Add an item', value: drafts[role], oninput: (event) => { drafts[role] = event.target.value; } }),
      h('button', { class: 'app-button', type: 'submit' }, icon('plus'), 'Add'));
      const list = h('div', { class: 'entries' }, state.items.map((item) =>
        h('label', { class: item.done ? 'entry done' : 'entry', 'data-key': item.id },
          h('input', { type: 'checkbox', checked: item.done, onchange: () => act({ toggle: item.id }) }),
          h('span', {}, item.name), h('span', { class: 'by' }, item.by))));
      return [add, list];
    },
  },
  'study-plan': {
    accent: '#4263EB',
    people: {
      a: { name: 'Leo' },
      b: { name: 'Ana' },
    },
    start: () => ({ tasks: [
      { id: 't1', day: 'Mon', name: 'Maths worksheet', done: true },
      { id: 't2', day: 'Tue', name: 'Read 20 pages', done: true },
      { id: 't3', day: 'Wed', name: 'Spelling list', done: false },
      { id: 't4', day: 'Thu', name: 'Science notes', done: false },
      { id: 't5', day: 'Fri', name: 'Piano practice', done: false },
    ] }),
    apply(state, change) {
      const task = state.tasks.find(({ id }) => id === change.toggle);
      task.done = !task.done;
      return task.id;
    },
    body(role, state, act) {
      if (role === 'a') {
        return [h('h5', {}, 'This week'), h('div', { class: 'entries' }, state.tasks.map((task) =>
          h('label', { class: task.done ? 'entry done' : 'entry', 'data-key': task.id },
            h('input', { type: 'checkbox', checked: task.done, onchange: () => act({ toggle: task.id }) }),
            h('span', {}, task.name), h('span', { class: 'by' }, task.day))))];
      }
      const done = state.tasks.filter((task) => task.done).length;
      return [
        h('div', { class: 'big' }, h('h5', {}, "Leo's week"), h('strong', {}, `${done} of ${state.tasks.length} done`), h('div', { class: 'bar' }, h('span', { style: `width:${(done / state.tasks.length) * 100}%` }))),
        h('div', { class: 'entries' }, state.tasks.map((task) =>
          h('div', { class: 'entry', 'data-key': task.id }, h('span', { class: task.done ? 'tick' : 'tick no' }, icon('check')), h('span', {}, task.name), h('span', { class: 'by' }, task.day)))),
      ];
    },
  },
};

function phones() {
  const root = document.querySelector('[data-phones]');
  const screens = { a: root.querySelector('[data-role="a"]'), b: root.querySelector('[data-role="b"]') };
  const beam = root.querySelector('.beam');
  const buttons = document.querySelectorAll('button[data-app]');
  const state = Object.fromEntries(Object.entries(APPS).map(([name, app]) => [name, app.start(Date.now())]));
  const drafts = { a: '', b: '' };
  let current = 'baby-diary';

  // Puts focus back where it was, since a phone's screen is drawn afresh after each change.
  function render(role, changed) {
    const app = APPS[current];
    const active = screens[role].contains(document.activeElement) ? document.activeElement : null;
    const activeKey = active?.closest('[data-key]')?.dataset.key;
    screens[role].style.setProperty('--accent', app.accent);
    screens[role].replaceChildren(
      h('div', { class: 'statusbar' }, h('span', {}, clock(Date.now())), h('span', {}, current)),
      h('div', { class: 'appbar' }, h('h4', {}, `Hello, ${app.people[role].name}`), h('a', { href: '#apps', onclick: (event) => event.preventDefault() }, 'Sign out')),
      h('div', { class: 'screen-body' }, app.body(role, state[current], (change) => act(role, change), drafts)));
    if (active) (activeKey ? screens[role].querySelector(`[data-key="${activeKey}"] input`) : screens[role].querySelector(`[name="${active.name}"]`))?.focus();
    if (changed) screens[role].querySelectorAll(`[data-key="${changed}"]`).forEach((el) => el.classList.add('flash'));
  }

  function send(direction) {
    beam.className = 'beam';
    void beam.offsetWidth;
    beam.classList.add(direction);
  }

  function act(role, change) {
    const other = role === 'a' ? 'b' : 'a';
    const changed = APPS[current].apply(state[current], change, APPS[current].people[role].name);
    render(role);
    send(role === 'a' ? 'right' : 'left');
    setTimeout(() => render(other, changed), reducedMotion ? 0 : 650);
  }

  function select(name) {
    current = name;
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.app === name)));
    for (const role of ['a', 'b']) render(role);
  }

  buttons.forEach((button) => button.addEventListener('click', () => select(button.dataset.app)));
  select(current);
}

// Each path's words, in phrases that keep to one line where there is room. With no path picked, the whole drawing shows.
const FLOWS = {
  none: ['Pick a path to follow it'],
  make: ['Mayfly asks the model', 'and deploys what passes'],
  browser: ['Sign-in stands in front', 'of every app'],
  phone: ['Your phone comes in', 'over Tailscale with HTTPS'],
};

function architecture() {
  const drawing = document.querySelector('.arch');
  const says = document.querySelector('[data-flow-says]');
  const buttons = document.querySelectorAll('button[data-flow]');
  // One path at a time; pressing the picked one again puts the whole drawing back.
  buttons.forEach((button) => button.addEventListener('click', () => {
    const flow = button.getAttribute('aria-pressed') === 'true' ? 'none' : button.dataset.flow;
    if (flow === 'none') delete drawing.dataset.flow; else drawing.dataset.flow = flow;
    says.replaceChildren(...FLOWS[flow].flatMap((phrase, i) => [i ? ' ' : '', h('span', { class: 'ph' }, phrase)]));
    buttons.forEach((other) => other.setAttribute('aria-pressed', String(other.dataset.flow === flow)));
  }));
}

// Plays the recording while it's on screen, unless the visitor paused it or asked for less motion.
function demoVideo() {
  const video = document.querySelector('video[data-autoplay]');
  const button = document.querySelector('[data-play]');
  const label = button.querySelector('span');
  let paused;
  const show = (pause) => {
    paused = pause;
    button.classList.toggle('playing', !pause);
    label.textContent = pause ? 'Play' : 'Pause';
  };
  const play = () => video.play().catch(() => show(true));
  button.addEventListener('click', () => {
    show(!paused);
    if (paused) video.pause();
    else play();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
    else if (!paused) play();
  }, { threshold: 0.4 }).observe(video);
  show(reducedMotion);
}

function copyInstall() {
  const button = document.querySelector('[data-copy]');
  const code = document.querySelector('[data-copy-text]');
  const label = button.querySelector('span');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      label.textContent = 'Copied';
      setTimeout(() => { label.textContent = 'Copy'; }, 2000);
    } catch {
      getSelection().selectAllChildren(code);
    }
  });
}

// Marks the closures already past and puts today between them and the ones to come.
function markToday() {
  const list = document.querySelector('[data-timeline]');
  const today = new Date().toISOString().slice(0, 10);
  const items = [...list.children];
  items.forEach((item) => item.classList.toggle('past', item.dataset.date < today));
  const marker = h('li', { class: 'today' }, 'Today');
  const next = items.find((item) => item.dataset.date >= today);
  if (next) next.before(marker);
  else list.append(marker);
}

revealOnScroll();
navOnScroll();
phones();
architecture();
demoVideo();
copyInstall();
markToday();
