const root = document.documentElement;
const topbar = document.getElementById('topbar');
const hero = document.querySelector('.hero');

// ---------- Top bar: clear at the very top, black while over the hero, white after it ----------
let ticking = false;
const updateBar = () => {
  ticking = false;
  const pastHero = hero.getBoundingClientRect().bottom <= topbar.offsetHeight;
  topbar.classList.toggle('is-solid', pastHero);
  topbar.classList.toggle('is-dark', !pastHero && window.scrollY > 4);
};
window.addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(updateBar); }
}, { passive: true });
updateBar();

// ---------- Mobile menu ----------
const toggle = topbar.querySelector('.menu-toggle');
const toggleText = toggle.querySelector('.menu-toggle-text');
const nav = document.getElementById('site-nav');
const behindMenu = [document.querySelector('main'), document.querySelector('footer')];
const desktop = window.matchMedia('(min-width: 768px)');

const setMenu = (open, { returnFocus = false } = {}) => {
  topbar.classList.toggle('is-open', open);
  root.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggleText.textContent = open ? 'Close' : 'Menu';
  behindMenu.forEach((el) => { el.inert = open; });
  if (open) nav.querySelector('a').focus();
  else if (returnFocus) toggle.focus();
};

toggle.addEventListener('click', () => setMenu(!topbar.classList.contains('is-open')));
nav.addEventListener('click', (event) => {
  if (event.target.closest('a') && topbar.classList.contains('is-open')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && topbar.classList.contains('is-open')) setMenu(false, { returnFocus: true });
});
desktop.addEventListener('change', (event) => { if (event.matches) setMenu(false); });

// ---------- Highlight the nav link for the section in view ----------
const navLinks = new Map(
  [...nav.querySelectorAll('a[href^="#"]')].map((link) => [link.hash.slice(1), link])
);

const setActive = (id) => {
  navLinks.forEach((link, key) => {
    const isActive = key === id;
    link.classList.toggle('is-active', isActive);
    if (isActive) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
};

if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) setActive(entry.target.id);   // "top" (the hero) clears the marker
    }
  }, { rootMargin: '-40% 0px -55% 0px' });

  [hero, ...[...navLinks.keys()].map((id) => document.getElementById(id))]
    .filter(Boolean)
    .forEach((section) => sectionObserver.observe(section));
}

// ---------- Reveal on scroll: fade-ups, red section lines, line drawings ----------
const revealTargets = document.querySelectorAll('[data-reveal], .section-label, .draw');

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });
  revealTargets.forEach((el) => revealObserver.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add('is-in'));
}

// ---------- Drive / Sport mode (the gear shifter in the top bar) ----------
const shifter = document.querySelector('.shifter');
const shiftLights = document.querySelector('.shift-lights');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const isSport = () => root.dataset.mode === 'sport';

const syncShifter = () => {
  const sport = isSport();
  shifter.setAttribute('aria-pressed', String(sport));
  shifter.title = sport ? 'Shift to Drive' : 'Shift to Sport';
};

// Light the strip under the bar, left to right, then flash red
const revLights = () => {
  shiftLights.classList.remove('is-revving');
  void shiftLights.offsetWidth;            // restart the animation if it is still running
  shiftLights.classList.add('is-revving');
};

// Count the key figures up from zero, like a gauge sweep
const revSpecs = () => {
  document.querySelectorAll('.spec dd').forEach((dd) => {
    const final = dd.dataset.value ?? (dd.dataset.value = dd.textContent);
    const match = final.match(/^([\d,]+)(.*)$/s);
    if (!match) return;
    const target = Number(match[1].replace(/,/g, ''));
    const grouped = match[1].includes(',');
    const suffix = match[2];
    const start = performance.now();
    const duration = 900;
    const frame = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const value = Math.round(target * (1 - (1 - t) ** 3));   // ease out
      dd.textContent = (grouped ? value.toLocaleString('en-US') : String(value)) + suffix;
      if (t < 1) requestAnimationFrame(frame);
      else dd.textContent = final;
    };
    requestAnimationFrame(frame);
  });
};

// Until someone has shifted once (a saved mode), the S lamp pulses to invite a click
let hasShifted = true;
try { hasShifted = localStorage.getItem('mode') !== null; } catch (error) { /* storage blocked: skip the hint */ }
shifter.classList.toggle('is-inviting', !hasShifted);

let shiftTimer;
const setMode = (sport) => {
  shifter.classList.remove('is-inviting');           // the hint has done its job
  root.classList.add('mode-shifting');               // cross-fade colors for half a second
  clearTimeout(shiftTimer);
  shiftTimer = setTimeout(() => root.classList.remove('mode-shifting'), 600);

  if (sport) root.dataset.mode = 'sport';
  else delete root.dataset.mode;
  try { localStorage.setItem('mode', sport ? 'sport' : 'drive'); } catch (error) { /* private mode: just don't remember */ }
  syncShifter();

  if (sport && !reducedMotion.matches) {
    revLights();
    revSpecs();
  }
};

shifter.addEventListener('click', () => setMode(!isSport()));
syncShifter();

// ---------- Wake the free-tier analyzer (Render sleeps it after 15 idle min) ----------
const warmLinks = document.querySelectorAll('a[data-warm]');
if (warmLinks.length) {
  const warmed = new Set();
  const warm = (url) => {
    if (warmed.has(url)) return;
    warmed.add(url);
    fetch(url, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
  };
  window.addEventListener('load', () => warmLinks.forEach((a) => warm(a.href)), { once: true });
}
