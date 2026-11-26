/* Larkline Estates prototype v2.
   Menu, header over the hero, sliders, scroll timeline, count-up numbers,
   curtain footer, valuation form and property filters. Plain JavaScript, no libraries. */
{
  const body = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Which agent covers which neighborhood (from Larkline's team list) */
  const AGENT_FOR = {
    'Tribeca': 'Daniel Reyes', 'SoHo': 'Daniel Reyes', 'Financial District': 'Daniel Reyes',
    'Upper West Side': 'Priya Nair', 'Upper East Side': 'Priya Nair', 'Gramercy': 'Priya Nair',
    'Midtown': 'Marcus Bell', 'Hudson Yards': 'Marcus Bell', 'Harlem': 'Marcus Bell',
    'West Village': 'Sofia Lindqvist', 'Chelsea': 'Sofia Lindqvist', 'East Village': 'Sofia Lindqvist'
  };

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    const setOpen = (open) => {
      body.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', () => setOpen(!body.classList.contains('nav-open')));
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    window.matchMedia('(min-width: 901px)').addEventListener('change', () => setOpen(false));
  }

  /* ---------- Header over the hero turns solid after scrolling ---------- */
  const overlayHeader = document.querySelector('.header-overlay');
  if (overlayHeader) {
    const update = () => overlayHeader.classList.toggle('is-scrolled', window.scrollY > 24);
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  /* ---------- Card scrollers (homes, agents) ---------- */
  document.querySelectorAll('[data-scroller]').forEach((wrap) => {
    const track = wrap.querySelector('.scroller');
    const step = () => {
      const item = track.firstElementChild;
      return item ? item.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : 300;
    };
    const go = (dir) => track.scrollBy({ left: dir * step(), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    wrap.querySelector('[data-prev]')?.addEventListener('click', () => go(-1));
    wrap.querySelector('[data-next]')?.addEventListener('click', () => go(1));
  });

  /* ---------- Bleed slider: snap, arrows, mouse dragging with inertia ---------- */
  document.querySelectorAll('[data-bleed]').forEach((section) => {
    const track = section.querySelector('.bleed-track');
    const prev = section.querySelector('[data-bleed-prev]');
    const next = section.querySelector('[data-bleed-next]');
    const slides = [...track.children];

    const startPad = () => parseFloat(getComputedStyle(track).paddingInlineStart) || 0;
    const slideStep = () => {
      if (slides.length < 2) return track.clientWidth;
      return slides[1].offsetLeft - slides[0].offsetLeft;
    };
    const maxScroll = () => track.scrollWidth - track.clientWidth;

    const updateButtons = () => {
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= maxScroll() - 2;
    };

    const scrollByStep = (dir) => {
      /* Snap to the next slide edge, measured from the content line */
      const index = Math.round(track.scrollLeft / slideStep()) + dir;
      const target = Math.max(0, Math.min(maxScroll(), slides[Math.max(0, Math.min(slides.length - 1, index))].offsetLeft - startPad()));
      track.scrollTo({ left: target, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    };
    prev.addEventListener('click', () => scrollByStep(-1));
    next.addEventListener('click', () => scrollByStep(1));
    track.addEventListener('scroll', () => requestAnimationFrame(updateButtons), { passive: true });
    window.addEventListener('resize', updateButtons);
    updateButtons();

    /* Mouse dragging (touch and pen scroll natively) */
    let dragging = false, moved = false, startX = 0, startLeft = 0, lastX = 0, lastT = 0, velocity = 0, raf = 0;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      cancelAnimationFrame(raf);
      dragging = true; moved = false;
      startX = lastX = e.clientX; startLeft = track.scrollLeft; lastT = performance.now(); velocity = 0;
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) { moved = true; track.classList.add('is-dragging'); }
      if (!moved) return;
      track.scrollLeft = startLeft - dx;
      const now = performance.now();
      velocity = (e.clientX - lastX) / Math.max(1, now - lastT);
      lastX = e.clientX; lastT = now;
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (!moved) return;
      let v = -velocity * 16; /* pixels per frame */
      const glide = () => {
        if (reduceMotion.matches || Math.abs(v) < 0.5) {
          track.classList.remove('is-dragging'); /* snap settles on the nearest slide */
          return;
        }
        track.scrollLeft += v;
        v *= 0.92;
        raf = requestAnimationFrame(glide);
      };
      glide();
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    /* A drag should not open the slide's link */
    track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
  });

  /* ---------- Scroll timeline: line fills to the middle of the screen ---------- */
  document.querySelectorAll('[data-timeline]').forEach((timeline) => {
    const track = timeline.querySelector('.timeline-track');
    const fill = timeline.querySelector('.timeline-fill');
    const steps = [...timeline.querySelectorAll('.timeline-step')];
    const markers = steps.map((s) => s.querySelector('.timeline-marker'));
    let first = 0, last = 0, ticking = false;

    const measure = () => {
      const box = timeline.getBoundingClientRect();
      const centre = (m) => { const r = m.getBoundingClientRect(); return r.top + r.height / 2 - box.top; };
      first = centre(markers[0]);
      last = centre(markers[markers.length - 1]);
      track.style.top = `${first}px`;
      track.style.height = `${last - first}px`;
    };

    const update = () => {
      ticking = false;
      const box = timeline.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      const length = last - first;
      const progress = Math.max(0, Math.min(length, middle - (box.top + first)));
      fill.style.height = `${progress}px`;
      steps.forEach((step, i) => {
        const r = markers[i].getBoundingClientRect();
        step.classList.toggle('is-active', r.top + r.height / 2 <= middle);
      });
    };

    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    measure(); update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { measure(); update(); });
    window.addEventListener('load', () => { measure(); update(); });
  });

  /* ---------- Count-up numbers ---------- */
  const counters = [...document.querySelectorAll('[data-count]')];
  if (counters.length) {
    const parse = (text) => {
      const m = text.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s);
      if (!m) return null;
      const raw = m[2];
      const decimals = raw.includes('.') ? raw.split('.')[1].length : 0;
      return { prefix: m[1], suffix: m[3], value: parseFloat(raw.replace(/,/g, '')), decimals, grouped: raw.includes(',') };
    };
    const format = (n, p) => {
      const s = n.toLocaleString('en-US', { minimumFractionDigits: p.decimals, maximumFractionDigits: p.decimals, useGrouping: p.grouped });
      return p.prefix + s + p.suffix;
    };

    counters.forEach((el) => {
      const final = el.textContent.trim();
      const p = parse(final);
      if (!p) return;
      el.setAttribute('aria-label', final);
      el.dataset.final = final;
      el._parsed = p;
      if (reduceMotion.matches) return;
      /* Screen readers keep the final value; the visible copy counts */
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = final;
      const shown = document.createElement('span');
      shown.setAttribute('aria-hidden', 'true');
      shown.textContent = format(0, p);
      el.replaceChildren(sr, shown);
      el._display = shown;
    });

    const run = (el, delay) => {
      const p = el._parsed;
      if (!p) return;
      if (reduceMotion.matches || !el._display) { el.textContent = el.dataset.final; return; }
      const duration = 1600;
      setTimeout(() => {
        const start = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          if (t < 1) {
            el._display.textContent = format(p.value * eased, p);
            requestAnimationFrame(tick);
          } else {
            el.textContent = el.dataset.final; /* back to the original plain text */
          }
        };
        requestAnimationFrame(tick);
      }, delay);
    };

    const seen = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      visible.forEach((el, i) => { seen.unobserve(el); run(el, i * 150); });
    }, { threshold: 0.4 });
    counters.forEach((el) => seen.observe(el));
  }

  /* ---------- Curtain footer ---------- */
  const footer = document.querySelector('.site-footer');
  const wrap = document.querySelector('.page-wrap');
  if (footer && wrap) {
    const inner = footer.querySelector('.footer-inner');
    let footerHeight = 0;

    const layout = () => {
      body.classList.remove('curtain-on');
      wrap.style.marginBottom = '';
      footerHeight = footer.offsetHeight;
      /* A footer taller than the screen stays a normal footer */
      const fits = footerHeight < window.innerHeight - 40;
      body.classList.toggle('curtain-on', fits);
      wrap.style.marginBottom = fits ? `${footerHeight}px` : '';
      parallax();
    };

    const parallax = () => {
      if (!body.classList.contains('curtain-on') || reduceMotion.matches) {
        inner.style.transform = ''; inner.style.opacity = '';
        return;
      }
      const shown = window.innerHeight - wrap.getBoundingClientRect().bottom;
      const t = Math.max(0, Math.min(1, shown / footerHeight));
      inner.style.transform = `translateY(${(1 - t) * 60}px)`;
      inner.style.opacity = String(0.3 + 0.7 * t);
    };

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; parallax(); }); }
    }, { passive: true });
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    reduceMotion.addEventListener('change', parallax);
    layout();

    /* Keyboard users: tabbing into the footer scrolls it fully into view */
    footer.addEventListener('focusin', () => {
      if (body.classList.contains('curtain-on')) {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'auto' });
      }
    });
  }

  /* ---------- Valuation form: three steps, errors next to each field ---------- */
  const form = document.getElementById('valuation-form');
  if (form) {
    const steps = [...form.querySelectorAll('.form-step')];
    const bars = [...form.querySelectorAll('.progress-bar')];
    const label = form.querySelector('[data-step-label]');
    const names = ['Your home', 'Timing', 'Your details'];
    let current = 0;

    const show = (i, focus = true) => {
      steps.forEach((s, n) => { s.hidden = n !== i; });
      bars.forEach((b, n) => b.classList.toggle('is-done', n <= i));
      if (label) label.textContent = `Step ${i + 1} of ${steps.length}: ${names[i]}`;
      current = i;
      const first = steps[i].querySelector('input, select, textarea');
      if (focus && first) first.focus({ preventScroll: true });
    };

    const check = (field) => {
      const input = field.querySelector('input, select, textarea');
      let ok = true;
      if (input.type === 'radio') ok = !!field.querySelector('input:checked');
      else if (input.required) ok = input.value.trim() !== '' && input.checkValidity();
      field.classList.toggle('has-error', !ok);
      if (input.type !== 'radio') input.setAttribute('aria-invalid', String(!ok));
      return ok;
    };

    const valid = (step) => {
      const fields = [...step.querySelectorAll('[data-required]')];
      const results = fields.map(check);
      const firstBad = fields[results.indexOf(false)];
      if (firstBad) firstBad.querySelector('input, select, textarea').focus();
      return results.every(Boolean);
    };

    form.querySelectorAll('[data-required]').forEach((field) => {
      ['change', 'input'].forEach((type) => field.addEventListener(type, () => {
        if (field.classList.contains('has-error')) check(field);
      }));
    });
    form.querySelectorAll('[data-next-step]').forEach((btn) => btn.addEventListener('click', () => {
      if (valid(steps[current])) show(current + 1);
    }));
    form.querySelectorAll('[data-prev-step]').forEach((btn) => btn.addEventListener('click', () => show(current - 1)));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!valid(steps[current])) return;
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      submit.textContent = 'Sending...';
      const data = new FormData(form);
      const area = String(data.get('neighborhood'));
      const request = { first: String(data.get('name')).trim().split(' ')[0], area, agent: AGENT_FOR[area] || '' };
      try { sessionStorage.setItem('larkline-valuation', JSON.stringify(request)); } catch (err) { /* storage blocked: thank-you page shows the general text */ }
      setTimeout(() => { window.location.href = 'valuation-thank-you.html'; }, 600);
    });

    show(0, false);
  }

  /* ---------- Thank-you page ---------- */
  const thanks = document.querySelector('[data-thanks]');
  if (thanks) {
    let request = null;
    try { request = JSON.parse(sessionStorage.getItem('larkline-valuation') || 'null'); } catch (err) { request = null; }
    if (request && request.first) thanks.querySelector('[data-name]').textContent = `, ${request.first}`;
    if (request && request.agent) {
      thanks.querySelector('[data-agent]').textContent =
        `${request.agent} covers ${/Side|District|Village/.test(request.area) ? 'the ' : ''}${request.area} and will contact you to plan a visit to your home.`;
    }
  }

  /* ---------- Properties: filters and sorting ---------- */
  const grid = document.querySelector('[data-results]');
  if (grid) {
    const cards = [...grid.children];
    const hoodSelect = document.getElementById('filter-hood');
    const typeSelect = document.getElementById('filter-type');
    const sortSelect = document.getElementById('filter-sort');
    const chips = [...document.querySelectorAll('[data-status]')].filter((el) => el.classList.contains('chip'));
    const count = document.querySelector('[data-count-label]');
    const empty = document.querySelector('[data-empty]');
    const agentNote = document.querySelector('[data-agent-note]');
    let status = 'For sale';
    let agent = '';

    const apply = () => {
      const hood = hoodSelect.value, type = typeSelect.value;
      let shown = 0;
      cards.forEach((card) => {
        const ok = (!hood || card.dataset.hood === hood)
          && (!type || card.dataset.type === type)
          && (status === 'All' || card.dataset.status === status)
          && (!agent || card.dataset.agent === agent);
        card.hidden = !ok;
        if (ok) shown += 1;
      });
      const dir = sortSelect.value === 'low' ? 1 : -1;
      cards.sort((a, b) => dir * (Number(a.dataset.price) - Number(b.dataset.price))).forEach((c) => grid.appendChild(c));
      count.textContent = `${shown} ${shown === 1 ? 'home' : 'homes'}`;
      empty.hidden = shown !== 0;
      if (agentNote) agentNote.hidden = !agent;
    };

    chips.forEach((chip) => chip.addEventListener('click', () => {
      status = chip.dataset.status;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      apply();
    }));
    [hoodSelect, typeSelect, sortSelect].forEach((s) => s.addEventListener('change', apply));
    document.querySelector('[data-reset]')?.addEventListener('click', () => {
      hoodSelect.value = ''; typeSelect.value = ''; agent = ''; status = 'All';
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.status === 'All')));
      apply();
    });

    /* A link like properties.html#tribeca or #daniel-reyes opens with that filter */
    const fromHash = () => {
      const key = decodeURIComponent(location.hash.slice(1));
      if (!key) return;
      if ([...hoodSelect.options].some((o) => o.value === key)) hoodSelect.value = key;
      else if (cards.some((c) => c.dataset.agent === key)) agent = key;
      else return;
      status = 'All';
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.status === 'All')));
    };
    fromHash();
    window.addEventListener('hashchange', () => { agent = ''; hoodSelect.value = ''; fromHash(); apply(); });
    apply();
  }
}
