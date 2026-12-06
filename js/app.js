/* FairFormula Skincare — storefront logic (no dependencies) */
(() => {
  'use strict';

  const WHATSAPP = '918104715850';
  const PRICE = 499;
  const KEY = 'ff_cart_v1';
  const BRAND = 'FairFormula Skincare';

  const PRODUCTS = [
    {
      id: 'cleansing-gel', name: 'Gentle Cleansing Gel', size: '120 ml', tag: 'Cleanse', tone: 'rose',
      img: 'assets/cleansing.png', h: 330, th: 98, mini: 66,
      benefits: ['Deep cleanses', 'Refreshes', 'Maintains skin balance']
    },
    {
      id: 'face-cream', name: 'Nourishing Face Cream', size: '50 g', tag: 'Nourish', tone: 'butter',
      img: 'assets/cream.png', h: 190, th: 62, mini: 44,
      benefits: ['Glow', 'Hydrate', 'Strengthen']
    },
    {
      id: 'daily-moisturiser', name: 'Daily Moisturiser', size: '120 ml', tag: 'Hydrate', tone: 'lav',
      img: 'assets/moisturiser.png', h: 290, th: 98, mini: 66,
      benefits: ['Long-lasting hydration', 'Soft & smooth skin']
    }
  ];
  const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  const inr = n => '₹' + Number(n).toLocaleString('en-IN');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- cart store ---------- */
  const Cart = {
    get() {
      try {
        const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
        return raw.filter(i => byId[i.id] && i.qty > 0);
      } catch (e) { return []; }
    },
    save(items) {
      try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* private mode */ }
      document.dispatchEvent(new CustomEvent('cart:change'));
    },
    add(id, n = 1) {
      const items = this.get();
      const hit = items.find(i => i.id === id);
      hit ? hit.qty = Math.min(hit.qty + n, 20) : items.push({ id, qty: n });
      this.save(items);
    },
    set(id, qty) {
      let items = this.get();
      items = qty <= 0 ? items.filter(i => i.id !== id) : items.map(i => i.id === id ? { ...i, qty: Math.min(qty, 20) } : i);
      this.save(items);
    },
    clear() { this.save([]); },
    count() { return this.get().reduce((a, i) => a + i.qty, 0); },
    total() { return this.count() * PRICE; }
  };

  /* ---------- WhatsApp message builder ---------- */
  function waLink(items) {
    const lines = items.map((i, n) => {
      const p = byId[i.id];
      return `${n + 1}. ${p.name} (${p.size}) x ${i.qty} = ${inr(i.qty * PRICE)}`;
    });
    const total = items.reduce((a, i) => a + i.qty * PRICE, 0);
    const msg =
`Hello ${BRAND}! I would like to place an order.

*Order details*
${lines.join('\n')}

*Total: ${inr(total)}*

*My details*
Name:
Mobile number:
Delivery address:
Pincode:

Please confirm availability, delivery charges and payment details. Thank you!`;
    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  }
  const waGeneral = () => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hello ${BRAND}! I have a question about your products.`)}`;

  /* ---------- shared UI ---------- */
  const badge = $('#cartCount');
  function paintBadge(bump) {
    if (!badge) return;
    badge.textContent = Cart.count();
    if (bump) { badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); }
  }
  document.addEventListener('cart:change', () => paintBadge(false));
  window.addEventListener('storage', () => { paintBadge(false); document.dispatchEvent(new CustomEvent('cart:remote')); });
  paintBadge(false);

  const toastEl = $('#toast');
  let toastT;
  function toast(msg, withLink = true) {
    if (!toastEl) return;
    toastEl.innerHTML = `<i><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i><span>${msg}</span>${withLink ? '<a href="cart.html">View cart</a>' : ''}`;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  function flyToCart(fromEl, src) {
    const target = $('.cart-btn');
    if (!target || !fromEl || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
    const dot = document.createElement('img');
    dot.src = src; dot.className = 'fly'; dot.alt = '';
    const s = 54;
    Object.assign(dot.style, { width: s + 'px', height: s + 'px', left: (a.left + a.width / 2 - s / 2) + 'px', top: (a.top + a.height / 2 - s / 2) + 'px' });
    document.body.appendChild(dot);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const anim = dot.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * .5}px,${dy * .5 - 90}px) scale(.8)`, opacity: 1, offset: .55 },
      { transform: `translate(${dx}px,${dy}px) scale(.25)`, opacity: .2 }
    ], { duration: 850, easing: 'cubic-bezier(.5,0,.3,1)' });
    anim.onfinish = () => { dot.remove(); paintBadge(true); };
  }

  /* ---------- nav behaviour ---------- */
  const nav = $('.nav');
  const bar = $('.progress');
  const onScroll = () => {
    const y = scrollY;
    nav && nav.classList.toggle('is-stuck', y > 24);
    if (bar) bar.style.transform = `scaleX(${Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - innerHeight))})`;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const burger = $('.burger'), sheet = $('.sheet');
  if (burger && sheet) {
    const close = () => { burger.setAttribute('aria-expanded', 'false'); sheet.classList.remove('is-open'); document.body.style.overflow = ''; };
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', open);
      sheet.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    $$('a', sheet).forEach(a => a.addEventListener('click', close));
  }

  /* floating WhatsApp + footer links */
  $$('[data-wa-general]').forEach(a => { a.href = waGeneral(); a.target = '_blank'; a.rel = 'noopener'; });

  /* ---------- reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -5% 0px' })
    : null;
  const watchReveals = () => $$('[data-reveal]:not(.in)').forEach(el => io ? io.observe(el) : el.classList.add('in'));
  watchReveals();

  /* ---------- cursor glow (desktop) ---------- */
  const glow = $('.glow');
  if (glow && matchMedia('(pointer:fine)').matches) {
    let gx = 0, gy = 0, tx = 0, ty = 0;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; glow.style.opacity = 1; }, { passive: true });
    (function loop() { gx += (tx - gx) * .08; gy += (ty - gy) * .08; glow.style.transform = `translate(${gx}px,${gy}px)`; requestAnimationFrame(loop); })();
  }

  /* ==========================================================
     HOME PAGE
     ========================================================== */
  const grid = $('#productGrid');
  if (grid) {
    const swoosh = `<svg class="card__swoosh" viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 190C70 190 90 120 180 100S330 90 410 40V230H-10Z" fill="rgba(255,255,255,.55)"/><path d="M-10 215C90 215 120 150 210 135S340 130 410 90V230H-10Z" fill="rgba(255,255,255,.4)"/></svg>`;
    grid.innerHTML = PRODUCTS.map((p, i) => `
      <article class="card" data-tone="${p.tone}" data-id="${p.id}" data-reveal style="--d:${i * .12}">
        <div class="card__media">
          ${swoosh}
          <span class="chip chip--l">${p.tag}</span>
          <span class="chip chip--r">${p.size}</span>
          <img class="card__img" src="${p.img}" alt="${p.name}, ${p.size}" style="--h:${p.h}px" loading="lazy" width="345" height="851">
        </div>
        <div class="card__body">
          <div class="card__top">
            <h3>${p.name}</h3>
            <div class="price">${inr(PRICE)}<small>${p.size}</small></div>
          </div>
          <ul class="benefits">${p.benefits.map(b => `<li>${b}</li>`).join('')}</ul>
          <div class="card__cta">
            <button class="btn btn--ghost" data-add="${p.id}" type="button">
              <svg viewBox="0 0 24 24"><path d="M6 7h13l-1.4 8.2a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.7L6 4H3"/><circle cx="10" cy="20.2" r="1"/><circle cx="16" cy="20.2" r="1"/></svg>
              <span>Add to cart</span>
            </button>
            <a class="btn btn--grad" data-buy="${p.id}" href="#" target="_blank" rel="noopener">
              <span>Buy now</span>
              <svg class="arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
            </a>
          </div>
        </div>
      </article>`).join('');

    watchReveals();

    // buy-now → WhatsApp with just that product
    $$('[data-buy]', grid).forEach(a => { a.href = waLink([{ id: a.dataset.buy, qty: 1 }]); });

    // add to cart
    $$('[data-add]', grid).forEach(btn => btn.addEventListener('click', () => {
      const p = byId[btn.dataset.add];
      Cart.add(p.id);
      flyToCart($('.card__img', btn.closest('.card')), p.img);
      const label = $('span', btn);
      btn.classList.add('is-added'); label.textContent = 'Added ✓';
      clearTimeout(btn._t); btn._t = setTimeout(() => { btn.classList.remove('is-added'); label.textContent = 'Add to cart'; }, 1600);
      toast(`${p.name} added`);
    }));

    // 3D tilt (mouse only)
    if (matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      $$('.card__media', grid).forEach(m => {
        const img = $('.card__img', m);
        m.addEventListener('pointermove', e => {
          const r = m.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          img.style.transform = `translateY(-8px) scale(1.04) rotateY(${x * 16}deg) rotateX(${-y * 8}deg)`;
        });
        m.addEventListener('pointerleave', () => { img.style.transform = ''; });
      });
    }
  }

  // routine step shortcuts
  $$('[data-step-add]').forEach(btn => btn.addEventListener('click', () => {
    const p = byId[btn.dataset.stepAdd]; Cart.add(p.id); toast(`${p.name} added`);
  }));

  // hero parallax (mouse)
  const stage = $('.stage');
  if (stage && matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const layers = $$('[data-depth]', stage);
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      layers.forEach(l => { const d = +l.dataset.depth; l.style.transform = `translate(${x * d}px,${y * d * .6}px)`; });
    });
    stage.addEventListener('pointerleave', () => layers.forEach(l => l.style.transform = ''));
  }

  // count-up numbers
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count, pre = el.dataset.prefix || '';
    const run = () => {
      const t0 = performance.now(), dur = 1400;
      (function tick(t) {
        const k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 4)));
        el.textContent = pre + v; if (k < 1) requestAnimationFrame(tick);
      })(t0);
    };
    setTimeout(run, document.documentElement.classList.contains('no-splash') ? 400 : 1900);
  });

  // magnetic buttons (desktop)
  if (matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    $$('.btn--grad,.btn--ink,.cart-btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .14}px,${(e.clientY - r.top - r.height / 2) * .22}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ==========================================================
     CART PAGE
     ========================================================== */
  const linesEl = $('#lines');
  if (linesEl) {
    const layout = $('#cartLayout'), empty = $('#empty'), more = $('#more'), miniEl = $('#mini');
    const elCount = $('#sumCount'), elSub = $('#sumSub'), elTotal = $('#sumTotal'), elTitle = $('#cartTitleCount');
    const checkout = $('#checkout');
    const minus = '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>';
    const plus = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';

    function render() {
      const items = Cart.get();
      const n = Cart.count();
      empty.classList.toggle('show', items.length === 0);
      layout.hidden = items.length === 0;
      elTitle.textContent = n ? `${n} item${n > 1 ? 's' : ''}` : '';

      linesEl.innerHTML = items.map((i, k) => {
        const p = byId[i.id];
        return `
        <article class="line" data-id="${p.id}" data-tone="${p.tone}" style="animation-delay:${k * .06}s">
          <div class="line__img"><img src="${p.img}" alt="${p.name}" style="--h:${p.th}px"></div>
          <div class="line__main">
            <h3>${p.name}</h3>
            <small>${p.size} · ${p.tag}</small>
            <span class="line__unit">${inr(PRICE)} each</span>
          </div>
          <button class="line__rm" data-rm="${p.id}" aria-label="Remove ${p.name}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          <div class="line__foot">
            <div class="qty" role="group" aria-label="Quantity">
              <button data-dec="${p.id}" aria-label="Decrease quantity">${minus}</button>
              <output>${i.qty}</output>
              <button data-inc="${p.id}" aria-label="Increase quantity">${plus}</button>
            </div>
            <div class="line__total">${inr(i.qty * PRICE)}</div>
          </div>
        </article>`;
      }).join('');

      elCount.textContent = n;
      elSub.textContent = inr(Cart.total());
      elTotal.textContent = inr(Cart.total());
      checkout.href = items.length ? waLink(items) : '#';

      const missing = PRODUCTS.filter(p => !items.some(i => i.id === p.id));
      more.hidden = !items.length || !missing.length;
      miniEl.innerHTML = missing.map(p => `
        <div class="mini__i" data-tone="${p.tone}">
          <div class="t"><img src="${p.img}" alt="" style="--h:${p.mini}px"></div>
          <div><b>${p.name}</b><small>${p.size} · ${inr(PRICE)}</small></div>
          <button data-quick="${p.id}" aria-label="Add ${p.name}">${plus}</button>
        </div>`).join('');
    }

    linesEl.classList.add('is-first'); setTimeout(() => linesEl.classList.remove('is-first'), 1100);
    linesEl.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      const get = id => Cart.get().find(i => i.id === id);
      if (t.dataset.inc) Cart.set(t.dataset.inc, get(t.dataset.inc).qty + 1);
      else if (t.dataset.dec) Cart.set(t.dataset.dec, get(t.dataset.dec).qty - 1);
      else if (t.dataset.rm) {
        const row = t.closest('.line'); row.classList.add('out');
        setTimeout(() => Cart.set(t.dataset.rm, 0), 320);
      }
    });
    miniEl.addEventListener('click', e => {
      const t = e.target.closest('[data-quick]'); if (!t) return;
      Cart.add(t.dataset.quick); toast(`${byId[t.dataset.quick].name} added`, false);
    });
    $('#clear').addEventListener('click', () => { if (Cart.count() && confirm('Remove everything from your cart?')) Cart.clear(); });
    checkout.addEventListener('click', e => { if (!Cart.count()) e.preventDefault(); });

    document.addEventListener('cart:change', render);
    document.addEventListener('cart:remote', render);
    render();
  }
})();
