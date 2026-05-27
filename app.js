/* Cinematic premium interactions for the portfolio.
   - GSAP + ScrollTrigger section reveals
   - Smooth scrolling + nav behavior
   - Mouse parallax + cursor glow
   - 2D particle canvas (fast)
   - 3D card tilt + magnetic hover
*/

(() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const loading = document.getElementById('loading');
  const app = document.getElementById('app');
  const navbar = document.getElementById('navbar');
  const canvas = document.getElementById('bg');

  const state = {
    mouseX: window.innerWidth / 2,
    mouseY: window.innerHeight / 2,
    scrollY: 0,
    vw: window.innerWidth,
    vh: window.innerHeight,
    rafId: 0,
  };

  // -------------------- Loading -> Enter --------------------
  function enterSite() {
    if (prefersReduced) {
      if (loading) loading.style.display = 'none';
      if (app) app.dataset.appLoaded = 'true';
      return;
    }

    if (!loading || !app) return;

    gsap.to('#loading', {
      opacity: 0,
      duration: 0.6,
      ease: 'power2.out',
      onComplete: () => {
        loading.style.display = 'none';
        app.dataset.appLoaded = 'true';
      },
    });

    gsap.from('#loading .loading-logo', {
      y: 10,
      opacity: 0,
      duration: 0.8,
      ease: 'power3.out',
    });
  }

  function initLoading() {
    if (!loading) return;

    // Fake boot sequence: wait a short time, then enter.
    // This keeps the cinematic first impression.
    const bootTime = prefersReduced ? 0 : 1200;
    setTimeout(enterSite, bootTime);
  }

  // -------------------- Smooth scrolling for anchors --------------------
  function setupSmoothNav() {
    const links = document.querySelectorAll('[data-smooth]');
    links.forEach((a) => {
      a.addEventListener('click', (e) => {
        const href = a.getAttribute('href');
        if (!href || !href.startsWith('#')) return;
        const target = document.querySelector(href);
        if (!target) return;

        e.preventDefault();
        const y = target.getBoundingClientRect().top + window.scrollY - 88;
        window.scrollTo({ top: y, behavior: prefersReduced ? 'auto' : 'smooth' });

        // mobile close
        const mobile = document.querySelector('.nav-mobile');
        if (mobile && mobile.style.display === 'block') mobile.style.display = 'none';
      });
    });

    const hamburger = document.querySelector('.nav-hamburger');
    const mobileNav = document.querySelector('.nav-mobile');

    if (hamburger && mobileNav) {
      hamburger.addEventListener('click', () => {
        const isOpen = mobileNav.style.display === 'block';
        mobileNav.style.display = isOpen ? 'none' : 'block';
      });

      // Close on link click
      mobileNav.querySelectorAll('a[data-smooth]').forEach((a) => {
        a.addEventListener('click', () => {
          mobileNav.style.display = 'none';
        });
      });
    }
  }

  // -------------------- Navbar glass on scroll --------------------
  function setupNavbar() {
    if (!navbar) return;
    const onScroll = () => {
      state.scrollY = window.scrollY || 0;
      const sc = state.scrollY > 10;
      navbar.classList.toggle('scrolled', sc);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // -------------------- Cursor glow --------------------
  function setupCursorGlow() {
    if (prefersReduced) return;

    const glow = document.querySelector('.cursor-glow');
    if (!glow) return;

    let x = state.mouseX;
    let y = state.mouseY;
    let vx = x;
    let vy = y;

    function onMove(e) {
      x = e.clientX;
      y = e.clientY;
    }

    window.addEventListener('mousemove', onMove, { passive: true });

    const tick = () => {
      vx += (x - vx) * 0.16;
      vy += (y - vy) * 0.16;

      glow.style.left = `${vx}px`;
      glow.style.top = `${vy}px`;

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }

  // -------------------- Mouse parallax (hero, cards) --------------------
  function setupParallax() {
    if (prefersReduced) return;

    const heroRight = document.querySelector('.hero-right');
    const orb = document.querySelector('.hero-orb');
    const tiltEls = document.querySelectorAll('[data-tilt]');

    function setMouseFromEvent(e) {
      state.mouseX = e.clientX;
      state.mouseY = e.clientY;
    }

    window.addEventListener('mousemove', setMouseFromEvent, { passive: true });

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    function animate() {
      const mx = state.mouseX;
      const my = state.mouseY;

      const px = (mx / window.innerWidth) * 2 - 1; // -1..1
      const py = (my / window.innerHeight) * 2 - 1;

      // hero right parallax
      if (heroRight) {
        gsap.set(heroRight, {
          rotateY: px * 6,
          rotateX: -py * 6,
          transformPerspective: 900,
        });
      }

      if (orb) {
        gsap.set(orb, {
          rotateY: px * 10,
          rotateX: -py * 8,
        });
      }

      // cards tilt
      tiltEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = (mx - cx) / (rect.width / 2);
        const dy = (my - cy) / (rect.height / 2);
        const rX = clamp(-dy * 8, -10, 10);
        const rY = clamp(dx * 10, -12, 12);
        gsap.set(el, { rotateX: rX, rotateY: rY });
      });

      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  }

  // Magnetic + glow follow for hero primary button
  function setupMagneticButtons() {
    if (prefersReduced) return;
    document.querySelectorAll('.btn').forEach((btn) => {
      const glow = btn.querySelector('.btn-glow');
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const mx = ((e.clientX - r.left) / r.width) * 100;
        const my = ((e.clientY - r.top) / r.height) * 100;
        btn.style.setProperty('--mx', `${mx}%`);
        btn.style.setProperty('--my', `${my}%`);

        if (glow) glow.style.opacity = '1';
      });
      btn.addEventListener('mouseleave', () => {
        if (glow) glow.style.opacity = '';
      });
    });
  }

  // -------------------- Floating particle canvas --------------------
  function setupParticles() {
    if (!canvas) return;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = '100%';
    canvas.style.height = '100%';

    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    resize();

    const count = Math.floor(Math.max(40, Math.min(110, (w * h) / 18000)));
    const particles = new Array(count).fill(0).map(() => {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const z = Math.random();
      const speed = 0.15 + z * 0.55;
      const radius = 0.7 + z * 2.2;
      return { x, y, z, speed, r: radius, vx: -1 + Math.random() * 2 };
    });

    function draw(t) {
      const time = t * 0.001;
      ctx.clearRect(0, 0, w, h);

      // subtle cinematic vignette
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.25, 0, w * 0.5, h * 0.25, Math.max(w, h));
      grad.addColorStop(0, 'rgba(124,58,237,0.10)');
      grad.addColorStop(0.35, 'rgba(34,211,238,0.06)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx * p.speed;
        p.y += Math.sin(time + p.z * 10) * (0.18 + p.z * 0.18) * p.speed;

        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;

        const a = 0.15 + p.z * 0.55;
        const cx = p.x + Math.sin(time * 0.7 + p.z * 8) * 8 * p.z;
        const cy = p.y + Math.cos(time * 0.6 + p.z * 9) * 6 * p.z;

        // glow particle
        ctx.beginPath();
        ctx.fillStyle = `rgba(124,58,237,${a * 0.55})`;
        ctx.arc(cx, cy, p.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.fillStyle = `rgba(34,211,238,${a * 0.38})`;
        ctx.arc(cx + 1.3, cy - 0.8, p.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }

  // -------------------- GSAP Animations + ScrollTrigger --------------------
  function setupGSAP() {
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);

    // Hero entrance
    gsap.set('.hero-left, .hero-right', { opacity: 0, y: 16 });
    gsap.to('.hero-left', { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', delay: 0.05 });
    gsap.to('.hero-right', { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out' });

    // Subtle animated gradients / orbit rings
    gsap.to('.orb-ring.r1', { rotate: 360, duration: 8, repeat: -1, ease: 'none' });
    gsap.to('.orb-ring.r2', { rotate: -360, duration: 10, repeat: -1, ease: 'none' });
    gsap.to('.orb-ring.r3', { rotate: 360, duration: 12, repeat: -1, ease: 'none' });

    // Section reveal
    const revealEls = document.querySelectorAll('[data-reveal]');
    revealEls.forEach((el) => {
      gsap.to(el, {
        opacity: 1,
        y: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 85%',
          toggleActions: 'play none none reverse',
        },
      });
    });

    // Scroll-triggered hover-ish lift on project cards (cinematic)
    document.querySelectorAll('.project-card').forEach((card) => {
      gsap.from(card, {
        y: 16,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 90%',
          toggleActions: 'play none none reverse',
        },
      });
    });

    // Timeline cinematic fill
    const timelineLine = document.querySelector('.timeline-line');
    if (timelineLine) {
      gsap.fromTo(
        timelineLine,
        { scaleY: 0.15, transformOrigin: 'top' },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '#experience',
            start: 'top 70%',
            end: 'bottom 20%',
            scrub: true,
          },
        }
      );
    }

    // Skills bar animation
    document.querySelectorAll('[data-p]').forEach((bar) => {
      // bar is .bar-fill
      const p = Number(bar.getAttribute('data-p')) || 0;
      const parent = bar.closest('.bar');
      const targetWidth = `${p}%`;
      gsap.set(bar, { width: 0 });

      ScrollTrigger.create({
        trigger: parent,
        start: 'top 85%',
        onEnter: () => {
          gsap.to(bar, {
            width: targetWidth,
            duration: 1.05,
            ease: 'power3.out',
          });
        },
      });
    });

    // Counter animation for leadership numbers
    document.querySelectorAll('.num[data-count]').forEach((node) => {
      const end = Number(node.getAttribute('data-count')) || 0;
      node.textContent = '0';
      ScrollTrigger.create({
        trigger: '#leadership',
        start: 'top 75%',
        once: true,
        onEnter: () => {
          gsap.to(node, {
            duration: 1.35,
            ease: 'power3.out',
            innerText: end,
            modifiers: {
              innerText: (v) => Math.round(v).toString(),
            },
          });
        },
      });
    });

    // Float micro-motion (awards/leadership cards) synced to scroll a bit
    document.querySelectorAll('.lead-card, .award, .cloud-card').forEach((el) => {
      gsap.fromTo(
        el,
        { y: 14 },
        {
          y: -4,
          duration: 2.0,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            toggleActions: 'play pause resume pause',
          },
        }
      );
    });

    // Fix: avoid sticky jank from lots of triggers
    ScrollTrigger.refresh();
  }

  // -------------------- 3D card hover interactions --------------------
  function setup3DCardHover() {
    if (prefersReduced) return;

    document.querySelectorAll('[data-tilt]').forEach((el) => {
      el.style.willChange = 'transform';

      el.addEventListener('mouseenter', () => {
        gsap.to(el, { duration: 0.25, ease: 'power2.out', scale: 1.01 });
      });

      el.addEventListener('mouseleave', () => {
        gsap.to(el, { duration: 0.35, ease: 'power3.out', rotateX: 0, rotateY: 0, scale: 1 });
      });

      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const mx = (e.clientX - r.left) / r.width;
        const my = (e.clientY - r.top) / r.height;
        const dx = (mx - 0.5) * 2;
        const dy = (my - 0.5) * 2;
        gsap.to(el, {
          duration: 0.2,
          ease: 'power2.out',
          rotateX: -dy * 10,
          rotateY: dx * 12,
        });
      });
    });

    // Project cards parallax glow
    document.querySelectorAll('.project-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const mx = ((e.clientX - r.left) / r.width) * 100;
        const my = ((e.clientY - r.top) / r.height) * 100;
        card.style.setProperty('--mx', `${mx}%`);
        card.style.setProperty('--my', `${my}%`);
      });
    });
  }

  // -------------------- Initialize --------------------
  function init() {
    setupSmoothNav();
    setupNavbar();
    setupCursorGlow();
    setupParallax();
    setupMagneticButtons();
    setupParticles();
    setup3DCardHover();
    setupGSAP();
    initLoading();

    // Ensure mobile nav starts hidden
    const mobileNav = document.querySelector('.nav-mobile');
    if (mobileNav) mobileNav.style.display = 'none';

    // Ensure ScrollTrigger recalculates after load
    window.addEventListener('load', () => {
      if (!prefersReduced && window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 300);
    });
  }

  init();
})();

