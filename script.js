/* ============================================================
       1. Theme toggle (with sun-moon icon swap)
       ============================================================ */
    const root = document.documentElement;
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let updateSceneTheme, updateHeroTheme;

    const moonSVG = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
    const sunSVG  = '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.2" y1="4.2" x2="5.6" y2="5.6"></line><line x1="18.4" y1="18.4" x2="19.8" y2="19.8"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.2" y1="19.8" x2="5.6" y2="18.4"></line><line x1="18.4" y1="5.6" x2="19.8" y2="4.2"></line>';

    function syncThemeIcon() {
      const dark = root.dataset.theme === 'dark';
      themeIcon.innerHTML = dark ? moonSVG : sunSVG;
      themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      themeToggle.setAttribute('title', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
    syncThemeIcon();

    themeToggle.addEventListener('click', () => {
      const dark = root.dataset.theme !== 'dark';
      root.dataset.theme = dark ? 'dark' : 'light';
      syncThemeIcon();
      updateSceneTheme?.();
      updateHeroTheme?.();
    });

    /* ============================================================
       2. Mobile drawer
       ============================================================ */
    const navToggle = document.getElementById('nav-toggle');
    const mobileDrawer = document.getElementById('mobile-drawer');
    navToggle.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    mobileDrawer.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      mobileDrawer.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    }));

    /* ============================================================
       3. Topbar scroll behaviour + reading bar + active nav link
       ============================================================ */
    const topbar = document.getElementById('site-topbar');
    const readingBar = document.getElementById('reading-bar');
    const navLinks = Array.from(document.querySelectorAll('.nav-desktop .nav-link'));
    const linkSections = navLinks.map(link => link.hash ? document.querySelector(link.hash) : null);
    let activeLink = navLinks[0];
    let previousY = window.scrollY;
    let travel = 0;
    let scrollQueued = false;

    function updateScroll() {
      scrollQueued = false;
      const maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
      const y = Math.max(0, Math.min(window.scrollY, maxScroll));
      const delta = y - previousY;
      previousY = y;
      travel = delta * travel < 0 ? delta : travel + delta;

      if (y > 8) topbar.classList.add('is-scrolled');
      else topbar.classList.remove('is-scrolled');

      const headerHeight = topbar.offsetHeight;
      if (y <= headerHeight || travel <= -8) {
        topbar.classList.remove('is-hidden');
        topbar.classList.remove('is-peeking');
      } else if (travel >= 12) {
        topbar.classList.add('is-hidden');
      }

      const marker = y + Math.max(headerHeight + 32, window.innerHeight * 0.35);
      let current = navLinks[0];
      navLinks.forEach((link, i) => {
        const sec = linkSections[i];
        if (sec && sec.offsetTop <= marker) current = link;
      });
      if (maxScroll && y >= maxScroll - 1) current = navLinks[navLinks.length - 1];
      if (current && current !== activeLink) {
        if (activeLink) activeLink.removeAttribute('aria-current');
        current.setAttribute('aria-current', 'location');
        activeLink = current;
      }
      readingBar.style.transform = `scaleX(${maxScroll ? y / maxScroll : 0})`;
    }
    function queueScrollUpdate() {
      if (!scrollQueued) requestAnimationFrame(updateScroll);
      scrollQueued = true;
    }
    window.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      if (event.clientY <= 20 && topbar.classList.contains('is-hidden')) {
        topbar.classList.add('is-peeking');
      } else if (topbar.classList.contains('is-peeking') && event.clientY > topbar.offsetHeight) {
        topbar.classList.remove('is-peeking');
      }
    }, { passive: true });
    root.addEventListener('pointerleave', () => topbar.classList.remove('is-peeking'));
    window.addEventListener('scroll', queueScrollUpdate, { passive: true });
    window.addEventListener('resize', queueScrollUpdate);
    updateScroll();

    /* ============================================================
       4. Reveal on scroll
       ============================================================ */
    if ('IntersectionObserver' in window && !reducedMotion.matches) {
      const reveal = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          reveal.unobserve(entry.target);
        });
      }, { threshold: 0.05, rootMargin: '0px 0px -5% 0px' });
      document.querySelectorAll('.reveal').forEach(el => {
        // Reveal immediately if the element is already inside the viewport on load.
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.95 && r.bottom > 0) {
          el.classList.add('is-visible');
        } else {
          reveal.observe(el);
        }
      });
    } else {
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
    }

    /* ============================================================
       5. Magnetic cursor
       ============================================================ */
    const cursorDot = document.getElementById('cursor-dot');
    const cursorRing = document.getElementById('cursor-ring');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    let mouseX = -100, mouseY = -100, ringX = -100, ringY = -100;

    if (finePointer.matches && !reducedMotion.matches) {
      window.addEventListener('mousemove', e => {
        mouseX = e.clientX; mouseY = e.clientY;
        cursorDot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;
      });
      function loop() {
        ringX += (mouseX - ringX) * 0.18;
        ringY += (mouseY - ringY) * 0.18;
        cursorRing.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
        requestAnimationFrame(loop);
      }
      loop();
      document.querySelectorAll('[data-magnetic]').forEach(el => {
        el.addEventListener('mouseenter', () => {
          cursorRing.classList.add('is-hover');
          cursorDot.classList.add('is-hover');
        });
        el.addEventListener('mouseleave', () => {
          cursorRing.classList.remove('is-hover');
          cursorDot.classList.remove('is-hover');
        });
      });
    } else {
      cursorDot.style.display = 'none';
      cursorRing.style.display = 'none';
    }

    /* ============================================================
       6. Card tilt (preserve pointer-fine hover only)
       ============================================================ */
    const canTilt = window.matchMedia('(hover: hover) and (pointer: fine)');
    document.querySelectorAll('.tilt-box').forEach(box => {
      box.addEventListener('mousemove', event => {
        if (!canTilt.matches || reducedMotion.matches) return;
        const rect = box.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        box.style.transform = `perspective(900px) rotateX(${-y * 5}deg) rotateY(${x * 5}deg) translateY(-3px)`;
      });
      box.addEventListener('mouseleave', () => { box.style.transform = ''; });
    });

    /* ============================================================
       7. Hero typewriter
       ============================================================ */
    const typeEl = document.getElementById('typewriter');
    const phrases = [
      'Computer Science & 3D Creative Technologist',
      'Systems programmer · C & Python',
      'Real-time 3D in Unreal Engine 5',
      'Modeling, rigging & PBR in Blender',
      'Offline-first browser tooling',
    ];
    let pi = 0, ci = 0, deleting = false;
    function tick() {
      const word = phrases[pi];
      if (!deleting) {
        ci++;
        if (ci > word.length) { deleting = true; setTimeout(tick, 1800); return; }
      } else {
        ci--;
        if (ci < 0) {
          deleting = false;
          pi = (pi + 1) % phrases.length;
        }
      }
      typeEl.textContent = word.substring(0, ci);
      setTimeout(tick, deleting ? 35 : 70);
    }
    if (!reducedMotion.matches) tick();
    else typeEl.textContent = phrases[0];

    /* ============================================================
       8. Marquee duplicate for seamless loop
       ============================================================ */
    const marqueeMask = document.getElementById('marquee-mask');
    marqueeMask.innerHTML += marqueeMask.innerHTML;

    /* ============================================================
       9. Count-up stats
       ============================================================ */
    function animateCount(el) {
      const target = parseInt(el.dataset.count, 10);
      const duration = 1100;
      const start = performance.now();
      function step(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased);
        if (t < 1) requestAnimationFrame(step);
        else el.textContent = target;
      }
      requestAnimationFrame(step);
    }
    if ('IntersectionObserver' in window && !reducedMotion.matches) {
      const statObs = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          statObs.unobserve(entry.target);
        });
      }, { threshold: 0.6 });
      document.querySelectorAll('[data-count]').forEach(el => statObs.observe(el));
    }

    /* ============================================================
       10. Hero crystal — lightweight Three.js wireframe
       ============================================================ */
    document.addEventListener('DOMContentLoaded', () => {
      if (!window.THREE) return;
      const canvas = document.getElementById('hero-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('webgl2', { antialias: true, alpha: true }) || canvas.getContext('webgl', { antialias: true, alpha: true });
      if (!ctx) return;
      const renderer = new THREE.WebGLRenderer({ canvas, context: ctx, antialias: true, alpha: true, stencil: false, powerPreference: 'low-power' });
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.set(0, 0, 6.8);

      const group = new THREE.Group();
      scene.add(group);

      // Outer icosahedron cage
      const cageGeo = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.85, 1));
      const cageMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.85 });
      const cage = new THREE.LineSegments(cageGeo, cageMat);
      group.add(cage);

      // Inner dodecahedron cage
      const innerGeo = new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(1.0, 0));
      const innerMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.55 });
      const inner = new THREE.LineSegments(innerGeo, innerMat);
      group.add(inner);

      // Glowing core
      const coreMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85 });
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), coreMat);
      group.add(core);

      // Orbital ring
      const ringMat = new THREE.MeshBasicMaterial();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.012, 8, 120), ringMat);
      ring.rotation.set(1.5, 0.3, 0);
      group.add(ring);

      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.008, 8, 120), ringMat);
      ring2.rotation.set(1.2, -0.6, 0.4);
      group.add(ring2);

      function resizeHero() {
        const { clientWidth: w, clientHeight: h } = canvas;
        if (!w || !h) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
      }
      resizeHero();
      if ('ResizeObserver' in window) new ResizeObserver(resizeHero).observe(canvas);
      else window.addEventListener('resize', resizeHero);

      updateHeroTheme = () => {
        const dark = root.dataset.theme === 'dark';
        cageMat.color.setHex(dark ? 0xff4d4d : 0xc2382a);
        innerMat.color.setHex(dark ? 0xff8a4d : 0xa84830);
        coreMat.color.setHex(dark ? 0xff4d4d : 0xc2382a);
        ringMat.color.setHex(dark ? 0xff6b4d : 0x9a4830);
      };
      updateHeroTheme();

      let frameId = 0;
      let inView = true;
      function draw(t) {
        frameId = 0;
        if (!inView || document.hidden) return;
        const time = t || 0;
        if (!reducedMotion.matches) {
          group.rotation.y += 0.004;
          group.rotation.x = Math.sin(time * 0.0004) * 0.18;
          inner.rotation.y -= 0.007;
          inner.rotation.z += 0.003;
          core.scale.setScalar(1 + Math.sin(time * 0.002) * 0.12);
          ring.rotation.z += 0.0012;
          ring2.rotation.x += 0.0009;
        }
        renderer.render(scene, camera);
        if (inView && !document.hidden) frameId = requestAnimationFrame(draw);
      }
      if ('IntersectionObserver' in window) {
        const vis = new IntersectionObserver(([e]) => {
          inView = e.isIntersecting;
          if (inView && !frameId) frameId = requestAnimationFrame(draw);
        });
        vis.observe(canvas);
      }
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && inView && !frameId) frameId = requestAnimationFrame(draw);
      });
      if (inView) frameId = requestAnimationFrame(draw);

      // Parallax on mousemove (desktop only)
      if (finePointer.matches && !reducedMotion.matches) {
        canvas.parentElement.addEventListener('mousemove', e => {
          const rect = canvas.getBoundingClientRect();
          const x = (e.clientX - rect.left) / rect.width - 0.5;
          const y = (e.clientY - rect.top) / rect.height - 0.5;
          camera.position.x = x * 0.8;
          camera.position.y = -y * 0.8;
          camera.lookAt(0, 0, 0);
        });
      }
    });

    /* ============================================================
       11. Three.js sculpture viewer (preserved interactive panel)
       ============================================================ */
    document.addEventListener('DOMContentLoaded', () => {
      if (!window.THREE) return;
      const viewport = document.getElementById('three-viewport');
      if (!viewport) return;
      const canvas = document.createElement('canvas');
      const options = { antialias: true, alpha: true, stencil: false, powerPreference: 'low-power' };
      const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
      if (!context) return;

      const renderer = new THREE.WebGLRenderer({ canvas, context, ...options });
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      const keyLight = new THREE.DirectionalLight(0xfff8ef, 0.64);
      keyLight.position.set(-4, 6, 7);
      const rimLight = new THREE.DirectionalLight(0xffe1cb, 0.6);
      rimLight.position.set(5, -1, -4);
      scene.add(new THREE.AmbientLight(0xffffff, 0.42), keyLight, rimLight);

      const sculptureGroup = new THREE.Group();
      scene.add(sculptureGroup);
      const knotGeo = new THREE.TorusKnotGeometry(1.15, 0.34, 160, 24, 2, 3);
      const coreMat = new THREE.MeshStandardMaterial({ roughness: 0.54, metalness: 0.11, flatShading: true });
      const cageEdges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.05, 1));
      const wireMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.75 });
      const cageLines = new THREE.LineSegments(cageEdges, wireMat);
      const ringMat = new THREE.MeshBasicMaterial();
      const orbitalRing = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.012, 8, 120), ringMat);
      sculptureGroup.add(new THREE.Mesh(knotGeo, coreMat), cageLines, orbitalRing);

      viewport.replaceChildren(canvas);
      viewport.tabIndex = 0;
      viewport.title = 'Drag to orbit. Click, then scroll to zoom. Or use the arrow keys and +/−.';
      viewport.setAttribute('aria-description', viewport.title);
      document.getElementById('three-controls').hidden = false;
      viewport.querySelector('.viewer-empty')?.remove();

      let inView = !('IntersectionObserver' in window);
      let drag = null;
      let frameId = 0;
      let previousTime = 0;

      function requestDraw() {
        if (!frameId && inView && !document.hidden) frameId = requestAnimationFrame(draw);
      }
      function draw(time) {
        frameId = 0;
        if (!inView || document.hidden) return;
        if (!drag && !reducedMotion.matches) {
          requestDraw();
          const elapsed = Math.min(time - previousTime, 50);
          if (elapsed < 30) return;
          sculptureGroup.rotation.y += elapsed * 0.00012;
          cageLines.rotation.y -= elapsed * 0.00009;
          orbitalRing.rotation.z += elapsed * 0.00011;
        }
        previousTime = time;
        renderer.render(scene, camera);
      }
      if ('IntersectionObserver' in window) {
        const visibility = new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          requestDraw();
        });
        visibility.observe(viewport);
      }
      document.addEventListener('visibilitychange', requestDraw);
      reducedMotion.addEventListener('change', requestDraw);

      updateSceneTheme = () => {
        const dark = root.dataset.theme === 'dark';
        coreMat.color.setHex(dark ? 0xEAE6DC : 0x413E3A);
        wireMat.color.setHex(dark ? 0xD96B43 : 0xC25934);
        ringMat.color.setHex(dark ? 0x858177 : 0x8F8C82);
        requestDraw();
      };
      updateSceneTheme();

      function resizeSculpture() {
        const { clientWidth: width, clientHeight: height } = viewport;
        if (!width || !height) return;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        requestDraw();
      }
      resizeSculpture();
      if ('ResizeObserver' in window) new ResizeObserver(resizeSculpture).observe(viewport);
      else window.addEventListener('resize', resizeSculpture);

      function resetView() {
        sculptureGroup.rotation.set(0.24, -0.08, 0);
        cageLines.rotation.y = 0;
        orbitalRing.rotation.set(1.6, 0.5, 0);
        camera.position.z = 7.65;
        requestDraw();
      }
      resetView();
      document.getElementById('reset-3d-view').addEventListener('click', resetView);
      const wireframeBtn = document.getElementById('toggle-wireframe');
      wireframeBtn.addEventListener('click', () => {
        coreMat.wireframe = !coreMat.wireframe;
        wireframeBtn.setAttribute('aria-pressed', String(coreMat.wireframe));
        requestDraw();
      });

      viewport.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        drag = { x: event.clientX, y: event.clientY };
        viewport.setPointerCapture(event.pointerId);
      });
      viewport.addEventListener('pointermove', event => {
        if (!drag || !viewport.hasPointerCapture(event.pointerId)) return;
        sculptureGroup.rotation.y += (event.clientX - drag.x) * 0.008;
        sculptureGroup.rotation.x += (event.clientY - drag.y) * 0.008;
        drag.x = event.clientX;
        drag.y = event.clientY;
        requestDraw();
      });
      viewport.addEventListener('lostpointercapture', () => { drag = null; requestDraw(); });

      function zoom(delta) {
        camera.position.z = Math.max(4, Math.min(10, camera.position.z + delta));
        requestDraw();
      }
      viewport.addEventListener('wheel', event => {
        if (document.activeElement !== viewport || event.ctrlKey) return;
        const previousZ = camera.position.z;
        zoom(event.deltaY * 0.003);
        if (camera.position.z !== previousZ) event.preventDefault();
      }, { passive: false });
      viewport.addEventListener('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        switch (event.key) {
          case 'ArrowLeft':  sculptureGroup.rotation.y -= 0.15; break;
          case 'ArrowRight': sculptureGroup.rotation.y += 0.15; break;
          case 'ArrowUp':    sculptureGroup.rotation.x -= 0.15; break;
          case 'ArrowDown':  sculptureGroup.rotation.x += 0.15; break;
          case '+': case '=': zoom(-0.5); break;
          case '-':          zoom(0.5);  break;
          default: return;
        }
        event.preventDefault();
        requestDraw();
      });
    });

    /* ============================================================
       12. Copy buttons + toast
       ============================================================ */
    const toast = document.getElementById('toast');
    let toastTimer;
    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
    }
    document.querySelectorAll('.copy-btn').forEach(button => {
      button.addEventListener('click', async () => {
        const url = button.dataset.copyUrl;
        try {
          await navigator.clipboard.writeText(url);
          showToast('Copied → ' + url);
        } catch {
          showToast('Copy failed — long-press the link instead.');
        }
      });
    });

    /* ============================================================
       13. Footer year
       ============================================================ */
    document.getElementById('year').textContent = new Date().getFullYear();