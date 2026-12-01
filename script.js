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

// Hovering over the mayfly (or tapping it) sends it off: it flies a smooth arc above the recording and lands
// somewhere else on its top edge, facing the way it flew. It stays put for visitors who asked for less motion.
function mayfly() {
  const fly = document.querySelector('.fly');
  const wing = fly?.querySelector('.wing');
  if (!fly || !wing || reducedMotion || !fly.animate) return;
  let at = 0.94;
  let face = 1; // 1 faces left, as drawn; -1 faces right.
  let flying = false;

  // A point on the flight at t in 0..1: steady across, a cubic curve up and over, and a small bob that fades in and out.
  const ease = (t) => (1 - Math.cos(Math.PI * t)) / 2;
  function point(t, dx, lift, bob) {
    const u = 1 - t;
    const x = dx * t;
    const y = 3 * u * u * t * (-lift * 1.35) + 3 * u * t * t * (-lift * 1.35) + Math.sin(t * Math.PI * 3) * bob * Math.sin(t * Math.PI);
    return [x, y];
  }

  function takeOff() {
    if (flying) return;
    flying = true;
    let to;
    do to = 0.04 + Math.random() * 0.92; while (Math.abs(to - at) < 0.33);
    const size = fly.getBoundingClientRect().width;
    const dx = (to - at) * (fly.parentElement.clientWidth - size);
    const lift = size * 0.9 + Math.abs(dx) * 0.1;
    face = dx < 0 ? 1 : -1;

    // Sample the curve finely so the compositor plays it at an even pace; the body pitches with its climb and dive.
    const steps = 60;
    const frames = [];
    for (let i = 0; i <= steps; i++) {
      const t = ease(i / steps);
      const [x, y] = point(t, dx, lift, size * 0.03);
      const [x2, y2] = point(Math.min(1, t + 0.01), dx, lift, size * 0.03);
      const climb = Math.atan2(-(y2 - y), Math.abs(x2 - x) || 1) * 180 / Math.PI;
      const pitch = Math.max(-18, Math.min(18, climb * 0.5)) * Math.sin(Math.PI * i / steps);
      frames.push({ transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${(pitch * face).toFixed(2)}deg) scaleX(${face})` });
    }

    const flap = wing.animate(
      [{ transform: 'rotate(0deg) scaleY(1)' }, { transform: 'rotate(-14deg) scaleY(0.3)' }],
      { duration: 60, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    const path = fly.animate(frames, { duration: 1700 + Math.abs(dx) * 1.3, easing: 'linear', fill: 'forwards' });
    path.onfinish = () => {
      // Settle at the new perch, then let the flight go so the perch holds through resizes.
      at = to;
      fly.style.setProperty('--at', at);
      fly.style.setProperty('--face', face);
      path.cancel();
      setTimeout(() => { flap.cancel(); flying = false; }, 180);
    };
  }

  fly.addEventListener('pointerenter', takeOff);
  fly.addEventListener('click', takeOff);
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

  // Full screen plays the recording on its own, with the browser's controls; on the way back the button follows whatever was chosen there.
  const wide = document.querySelector('[data-wide]');
  const enter = video.requestFullscreen ? () => video.requestFullscreen() : video.webkitEnterFullscreen && (() => video.webkitEnterFullscreen());
  if (!wide || !enter) return;
  wide.hidden = false;
  wide.addEventListener('click', async () => {
    try {
      await enter();
      if (!paused) play();
    } catch { /* the browser said no; the recording stays where it is */ }
  });
  const back = () => { if (!document.fullscreenElement) show(video.paused); };
  document.addEventListener('fullscreenchange', back);
  video.addEventListener('webkitendfullscreen', () => show(video.paused));
}

// The left and right arrow keys step back and forth a section, like slides.
// They leave alone anything that uses the arrows itself: text fields, sideways scrollers, and full screen.
function arrowKeys() {
  const sections = [...new Set(document.querySelectorAll('#top, main > section, .close'))];
  const nav = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  let aim = null;
  let settle;
  // Where a section starts on the page, leaving out the slide-up it does while it is revealed.
  const top = (el) => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
  addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || document.fullscreenElement) return;
    for (let el = event.target; el instanceof Element && el !== document.documentElement; el = el.parentElement) {
      if (el.matches('input, textarea, select, [contenteditable], video')) return;
      if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return;
    }
    // The section in view is the last one whose top has reached just under the nav,
    // unless a press is still scrolling: then quick presses count on from where that one is going.
    let here = aim;
    if (here === null) {
      here = 0;
      sections.forEach((section, i) => { if (top(section) <= scrollY + nav() + 2) here = i; });
    }
    aim = Math.max(0, Math.min(sections.length - 1, here + step));
    event.preventDefault();
    scrollTo({ top: top(sections[aim]) - nav() });
    clearTimeout(settle);
    settle = setTimeout(() => { aim = null; }, 1200);
  });
  addEventListener('scrollend', () => { clearTimeout(settle); aim = null; });
}

// Copies the extension's image name, and says so for a moment over the button.
function copyInstall() {
  const button = document.querySelector('[data-copy]');
  const code = document.querySelector('[data-copy-text]');
  const note = code.querySelector('.copy-note');
  const said = button.getAttribute('aria-label');
  // The name is the code's text without its button and note.
  const name = () => {
    const copy = code.cloneNode(true);
    copy.querySelectorAll('button, .copy-note').forEach((el) => el.remove());
    return copy.textContent;
  };
  let hide;
  const tell = (words) => {
    clearTimeout(hide);
    note.textContent = words;
    note.classList.add('shown');
    hide = setTimeout(() => {
      note.classList.remove('shown');
      button.classList.remove('copied');
      button.setAttribute('aria-label', said);
    }, 2000);
  };
  button.addEventListener('click', async () => {
    if (await copyText(name())) {
      button.classList.add('copied');
      button.setAttribute('aria-label', 'Copied');
      tell('Copied');
    } else {
      // Only when the browser allows neither way: the name is selected, to copy by hand.
      const range = document.createRange();
      range.setStart(code, 0);
      range.setEndBefore(button);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      tell('Selected: press Ctrl+C or ⌘C');
    }
  });
}

// The clipboard API needs a secure page and the browser's leave, which an editor's built-in browser
// or a page over plain http may not give. Then an off-screen field is copied the older way,
// so nothing on the page gets selected.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const back = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position: fixed; top: 0; left: 0; opacity: 0; font-size: 16px; pointer-events: none;';
    document.body.append(field);
    field.select();
    field.setSelectionRange(0, text.length);
    let done = false;
    try { done = document.execCommand('copy'); } catch { done = false; }
    field.remove();
    getSelection().removeAllRanges();
    back?.focus({ preventScroll: true });
    return done;
  }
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
arrowKeys();
phones();
architecture();
demoVideo();
mayfly();
copyInstall();
markToday();
