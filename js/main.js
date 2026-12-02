/* Inspire ApotheCare · site script
   Loaded in <head> so the `js` class lands before first paint (no flash of
   hidden-then-shown content). Everything else waits for DOMContentLoaded.
   No libraries, no scroll listeners: IntersectionObserver + rAF only. */
document.documentElement.classList.add('js');
// Arriving from another page of this site? Skip the intro animations so page
// changes feel instant; first-time visitors still get the full entrance.
try {
  if (document.referrer && new URL(document.referrer).origin === location.origin) {
    document.documentElement.classList.add('quick');
  }
} catch { /* unusual referrer: just play the intro */ }

document.addEventListener('DOMContentLoaded', () => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Scroll reveals: play once, then stop observing ---------- */
  const onReveal = new Map();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      io.unobserve(e.target);
      onReveal.get(e.target)?.();
    }
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  document.querySelectorAll('.reveal, .stagger').forEach((el) => io.observe(el));

  /* ---------- Award counter: 1 → 6, timed with the year chips ---------- */
  const counter = document.querySelector('[data-count]');
  const award = document.querySelector('.award');
  if (counter && award && !reduce) {
    const target = Number(counter.dataset.count);
    counter.textContent = '1';
    onReveal.set(award, () => {
      let n = 1;
      setTimeout(function tick() {
        counter.textContent = String(++n);
        if (n < target) setTimeout(tick, 150);
      }, 450);
    });
  }

  /* ---------- Today's hours, computed in the stores' time zone ----------
     Shows today's scheduled hours rather than "open now", so it never
     claims a store is open on a holiday. Source: data-hours="1-5:9-18;6:9-13"
     (days 0=Sun…6=Sat, 24h hours). */
  const dayIdx = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const today = dayIdx[new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short' }).format(new Date())];
  const fmt = (h) => (h === 12 ? '12pm' : h > 12 ? `${h - 12}pm` : `${h}am`);
  const todayText = (schedule) => {
    let hours = null;
    for (const rule of schedule.split(';')) {
      const [days, span] = rule.split(':');
      const [a, b = a] = days.split('-').map(Number);
      if (today >= a && today <= b) hours = span.split('-').map(Number);
    }
    return hours ? `Today: ${fmt(hours[0])}–${fmt(hours[1])}` : 'Closed today';
  };
  document.querySelectorAll('.loc[data-hours]').forEach((loc) => {
    const out = loc.querySelector('.today');
    if (!out) return;
    out.textContent = todayText(loc.dataset.hours);
    out.classList.toggle('closed', out.textContent === 'Closed today');
    out.hidden = false;
  });

  /* ---------- Store picker: general "Call" buttons ask which store first ----------
     Links keep their tel: fallback (main store) so they still work without JS.
     Store-specific numbers and links marked data-direct dial straight away. */
  const STORES = [
    { name: 'N. Mulberry St', town: 'Elizabethtown', tag: 'Main store', tel: '+12707630303', phone: '(270) 763-0303', hours: '1-5:9-18' },
    { name: 'Woodland Dr', town: 'Elizabethtown', tag: 'Compounding', tel: '+12707390303', phone: '(270) 739-0303', hours: '1-5:9-18;6:9-13' },
    { name: 'N. Dixie Ave', town: 'Elizabethtown', tag: 'Open 7 days', tel: '+12709820303', phone: '(270) 982-0303', hours: '1-5:9-19;6:9-15;0:13-17' },
    { name: 'E Lincoln Trail Blvd', town: 'Radcliff', tel: '+12703520303', phone: '(270) 352-0303', hours: '1-5:9-19;6:9-15' },
    { name: 'Crutcher St', town: 'Vine Grove', tel: '+12708775111', phone: '(270) 877-5111', hours: '1-5:9-18;6:9-13' },
  ];
  const sheet = document.createElement('dialog');
  sheet.className = 'call-sheet';
  sheet.setAttribute('aria-labelledby', 'call-sheet-title');
  sheet.innerHTML = `
    <div class="cs-grip" aria-hidden="true"></div>
    <div class="cs-head">
      <div><h2 id="call-sheet-title">Which store would you like to call?</h2><p>Tap a store to call it. Hours may change on holidays.</p></div>
      <button type="button" class="cs-close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
    </div>
    <ul class="cs-list">${STORES.map((s) => `
      <li><a href="tel:${s.tel}" data-direct>
        <span class="cs-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#i-phone"/></svg></span>
        <span class="cs-info"><span class="cs-town">${s.town}${s.tag ? ` · ${s.tag}` : ''}</span><b>${s.name}</b><span class="cs-today">${todayText(s.hours)}</span></span>
        <span class="cs-num">${s.phone}</span>
      </a></li>`).join('')}
    </ul>`;
  document.body.append(sheet);

  const closeSheet = () => {
    if (!sheet.open) return;
    if (reduce) { sheet.close(); return; }
    sheet.classList.add('closing');
    setTimeout(() => { sheet.classList.remove('closing'); sheet.close(); }, 200);
  };
  sheet.querySelector('.cs-close').addEventListener('click', closeSheet);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); }); // tap on the backdrop
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(); }); // Esc, animated
  sheet.querySelectorAll('.cs-list a').forEach((a) => a.addEventListener('click', () => setTimeout(closeSheet, 300)));

  // General call buttons. Store cards keep their own direct numbers, and a number
  // written inside a sentence stays that exact number.
  const pickerTriggers = '.site-header a[href^="tel:"], .mobile-bar a[href^="tel:"], .hero a[href^="tel:"], .ins a[href^="tel:"], .cta-sec a[href^="tel:"], .help-list a[href^="tel:"], .site-footer a[href^="tel:"]';
  document.querySelectorAll(pickerTriggers).forEach((a) => {
    if (a.hasAttribute('data-direct')) return;
    a.setAttribute('aria-haspopup', 'dialog');
    a.addEventListener('click', (e) => {
      e.preventDefault();
      sheet.querySelector('#call-sheet-title').textContent = a.dataset.callTitle || 'Which store would you like to call?';
      sheet.showModal();
    });
  });

  /* ---------- Locations maps: load on demand ----------
     Each Google map is heavy (~1 MB of scripts). Phones load one when its
     "Show map" button is tapped; larger screens load them as they scroll near. */
  const mapBoxes = [...document.querySelectorAll('.loc-map[data-src]')];
  const loadMap = (box, focus) => {
    if (box.classList.contains('loaded')) return;
    const frame = document.createElement('iframe');
    frame.src = box.dataset.src;
    frame.title = box.dataset.title;
    frame.loading = 'lazy';
    frame.referrerPolicy = 'no-referrer-when-downgrade';
    frame.allowFullscreen = true;
    box.querySelector('.map-load')?.remove();
    box.append(frame);
    box.classList.add('loaded');
    if (focus) { box.tabIndex = -1; box.focus({ preventScroll: true }); }
  };
  mapBoxes.forEach((box) => box.querySelector('.map-load')?.addEventListener('click', () => loadMap(box, true)));
  if (mapBoxes.length && matchMedia('(min-width: 901px)').matches) {
    const mapIO = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { loadMap(e.target, false); mapIO.unobserve(e.target); }
    }, { rootMargin: '300px 0px' });
    mapBoxes.forEach((box) => mapIO.observe(box));
  }

  /* ---------- Delivery van fallback (no CSS scroll timelines) ---------- */
  const road = document.querySelector('.road');
  if (road && !reduce && !CSS.supports('animation-timeline: view()')) {
    road.classList.add('fb');
    const roadIO = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { road.classList.add('go'); roadIO.disconnect(); }
    }, { threshold: 0.6 });
    roadIO.observe(road.querySelector('.road-scene'));
  }

  /* ---------- Header shadow once the page has scrolled ---------- */
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('.hero');
  const bar = document.querySelector('.mobile-bar');
  const scrollMark = document.createElement('div');
  scrollMark.className = 'scroll-mark';
  scrollMark.setAttribute('aria-hidden', 'true');
  document.body.prepend(scrollMark);
  new IntersectionObserver(([e]) => {
    header.classList.toggle('scrolled', !e.isIntersecting);
  }).observe(scrollMark);

  /* ---------- Mobile quick-action bar ---------- */
  // Phones: the bar is always there (it replaces the header's call button)
  bar?.classList.add('show');

  /* ---------- Mobile menu ---------- */
  const menuBtn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  const menuLabel = menuBtn?.querySelector('.mb-label');
  const setMenu = (open) => {
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (menuLabel) menuLabel.textContent = open ? 'Close' : 'Menu';
  };
  menuBtn?.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  menu?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu?.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });
  // Tapping anywhere outside the open menu closes it
  document.addEventListener('click', (e) => {
    if (menu?.classList.contains('open') && !e.target.closest('#menu, .menu-btn')) setMenu(false);
  });

  /* ---------- Every page starts with the menu and store picker closed ----------
     pageswap/pagehide: tidy up before leaving, so the page transition and the
     browser's back/forward cache never capture an open menu.
     pageshow (persisted): a page restored with the Back button is reset too. */
  const resetOverlays = () => {
    if (menu && menuBtn) setMenu(false);
    if (sheet.open) { sheet.classList.remove('closing'); sheet.close(); }
  };
  addEventListener('pageswap', resetOverlays);
  addEventListener('pagehide', resetOverlays);
  addEventListener('pageshow', (e) => { if (e.persisted) resetOverlays(); });

  /* ---------- FAQ accordion: one open at a time ---------- */
  const qas = [...document.querySelectorAll('.qa')];
  qas.forEach((qa) => {
    const btn = qa.querySelector('button');
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      qas.forEach((other) => {
        other.classList.remove('open');
        other.querySelector('button').setAttribute('aria-expanded', 'false');
      });
      qa.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Nav pill: one highlight that glides between the top tabs ----------
     Follows hover/focus on desktop, otherwise rests on the current page's tab,
     or (on the homepage) on whichever section is in the middle of the screen. */
  const navEl = document.querySelector('.site-header nav');
  const links = [...document.querySelectorAll('.menu a')];
  if (navEl && links.length) {
    const pill = document.createElement('span');
    pill.className = 'nav-pill';
    pill.setAttribute('aria-hidden', 'true');
    navEl.prepend(pill);
    navEl.classList.add('has-pill');

    let current = links.find((a) => a.getAttribute('aria-current') === 'page') || null;
    let hovered = null;
    const place = (link) => {
      if (!link || link.offsetParent === null) { pill.classList.remove('on'); return; }
      const n = navEl.getBoundingClientRect();
      const r = link.getBoundingClientRect();
      pill.style.setProperty('--x', `${r.left - n.left}px`);
      pill.style.setProperty('--y', `${r.top - n.top}px`);
      pill.style.setProperty('--w', `${r.width}px`);
      pill.style.setProperty('--h', `${r.height}px`);
      pill.classList.add('on');
    };
    // The phone menu's highlight follows the same "where am I" as the desktop pill.
    // On the homepage, when no listed section is in view, that's Home.
    const homeLink = links.find((a) => a.closest('.menu-home') && a.pathname === location.pathname);
    const markCurrent = () => {
      const here = current || homeLink || null;
      links.forEach((a) => a.classList.toggle('is-current', a === here));
    };
    const update = () => { place(hovered || current); markCurrent(); };

    // Park the pill on the first tab (invisible) so its first appearance glides in
    place(links[0]);
    pill.classList.remove('on');
    update();
    requestAnimationFrame(() => pill.classList.add('ready'));
    document.fonts?.ready.then(update);
    let resizeFrame = 0;
    addEventListener('resize', () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(update);
    });

    links.forEach((a) => {
      a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = a; update(); } });
      a.addEventListener('focus', () => { hovered = a; update(); });
      a.addEventListener('blur', () => { hovered = null; update(); });
      a.addEventListener('click', () => { current = a; hovered = null; update(); });
    });
    navEl.addEventListener('pointerleave', () => { hovered = null; update(); });

    // Homepage scroll-spy: the tab for the section crossing the middle of the screen
    const byHash = new Map(links.filter((a) => a.hash && a.pathname === location.pathname)
      .map((a) => [a.hash.slice(1), a]));
    const spied = [...byHash.keys()].map((id) => document.getElementById(id)).filter(Boolean);
    if (spied.length) {
      const inBand = new Set();
      const spy = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inBand.add(e.target.id);
          else inBand.delete(e.target.id);
        }
        const id = spied.find((s) => inBand.has(s.id))?.id;
        current = id ? byHash.get(id) : null;
        update();
      }, { rootMargin: '-45% 0px -50% 0px' });
      spied.forEach((s) => spy.observe(s));
    }
  }

  /* ---------- Back to top: appears after ~1.5 screens, ring shows scroll progress ---------- */
  const sentinel = document.createElement('div');
  sentinel.className = 'top-sentinel';
  sentinel.setAttribute('aria-hidden', 'true');
  document.body.prepend(sentinel);

  const toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'to-top';
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.innerHTML = '<svg class="tt-ring" viewBox="0 0 56 56" aria-hidden="true"><circle class="tt-track" cx="28" cy="28" r="25"/><circle class="tt-fill" cx="28" cy="28" r="25" pathLength="100"/></svg>'
    + '<svg class="tt-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.append(toTop);

  new IntersectionObserver(([e]) => {
    // The marker spans the first 1.5 screens; once it's fully out of view, show the button
    toTop.classList.toggle('show', !e.isIntersecting);
  }).observe(sentinel);

  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    // Send keyboard focus back to the top too, so the next Tab starts at the header
    document.querySelector('.brand')?.focus({ preventScroll: true });
  });

  /* ---------- Logo and phone-menu "Home": on the homepage, glide back to the top ---------- */
  document.querySelectorAll('.brand, .menu-home a').forEach((link) => link.addEventListener('click', (e) => {
    const url = new URL(e.currentTarget.href);
    if (url.pathname !== location.pathname) return; // other pages: normal link home
    e.preventDefault();
    // Drop any #section from the address first: changing it mid-scroll cancels a smooth scroll
    history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- Email links: assembled at runtime so scrapers can't harvest them ---------- */
  document.querySelectorAll('a[data-m][data-d]').forEach((a) => {
    const addr = `${a.dataset.m}@${a.dataset.d}`;
    const subject = a.dataset.subject || 'Employment application';
    a.href = `mailto:${addr}?subject=${encodeURIComponent(subject)}`;

    // Also show the address with a Copy button, for computers with no mail app set up
    const row = document.createElement('p');
    row.className = 'email-copy';
    const text = document.createElement('span');
    text.className = 'email-addr';
    text.textContent = addr;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = 'Copy';
    btn.setAttribute('aria-label', `Copy email address ${addr}`);
    const status = document.createElement('span');
    status.className = 'sr-only';
    status.setAttribute('aria-live', 'polite');
    row.append(text, btn, status);
    a.after(row);

    let resetTimer = 0;
    btn.addEventListener('click', async () => {
      let ok = false;
      try {
        await navigator.clipboard.writeText(addr);
        ok = true;
      } catch {
        // Older browsers or non-secure pages: select the text and use the legacy copy command
        const range = document.createRange();
        range.selectNodeContents(text);
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        ok = document.execCommand('copy');
      }
      btn.textContent = ok ? 'Copied!' : 'Selected';
      btn.classList.toggle('done', ok);
      status.textContent = ok ? 'Email address copied' : 'Address selected, press Command C or Control C to copy';
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('done'); status.textContent = ''; }, 2200);
    });
  });

  /* ---------- 404 page: tap the capsule to spill it, tap the van to honk ---------- */
  const pillBtn = document.querySelector('.nf-pill');
  if (pillBtn && !reduce) {
    const spill = () => { pillBtn.classList.remove('play'); void pillBtn.offsetWidth; pillBtn.classList.add('play'); };
    setTimeout(spill, 1500); // once on arrival, after the capsule lands
    pillBtn.addEventListener('click', spill);
  }
  // Phones: the quick-action bar steps aside while the van scene is on screen
  const nfRoad = document.querySelector('.nf-road');
  const quickBar = document.querySelector('.mobile-bar');
  if (nfRoad && quickBar) {
    new IntersectionObserver(([e]) => {
      quickBar.classList.toggle('away', e.isIntersecting);
    }).observe(nfRoad);
  }
  const vanBtn = document.querySelector('.nf-van');
  if (vanBtn) {
    const bubble = vanBtn.querySelector('.nf-bubble');
    let resetBubble = 0;
    vanBtn.addEventListener('click', () => {
      bubble.textContent = 'Beep beep!';
      vanBtn.classList.remove('honk');
      void vanBtn.offsetWidth; // restart the animation on every tap
      vanBtn.classList.add('honk');
      clearTimeout(resetBubble);
      resetBubble = setTimeout(() => { bubble.textContent = '?'; }, 1800);
    });
  }

  /* ---------- Hero parallax: desktop mouse only, rAF-throttled ---------- */
  if (finePointer && !reduce && hero) {
    const layers = [...hero.querySelectorAll('[data-depth]')];
    let frame = 0, x = 0, y = 0;
    const apply = () => {
      frame = 0;
      for (const el of layers) {
        const d = Number(el.dataset.depth);
        el.style.setProperty('--px', `${(x * d).toFixed(1)}px`);
        el.style.setProperty('--py', `${(y * d).toFixed(1)}px`);
      }
    };
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      x = (e.clientX - r.left) / r.width - 0.5;
      y = (e.clientY - r.top) / r.height - 0.5;
      if (!frame) frame = requestAnimationFrame(apply);
    });
    hero.addEventListener('pointerleave', () => { x = 0; y = 0; if (!frame) frame = requestAnimationFrame(apply); });
  }
});
