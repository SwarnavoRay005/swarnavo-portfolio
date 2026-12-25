(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof gsap !== "undefined";

  // Register the GSAP plugins that actually loaded
  if (hasGsap) {
    const plugins = [];
    if (typeof ScrollTrigger !== "undefined") plugins.push(ScrollTrigger);
    if (typeof SplitText !== "undefined") plugins.push(SplitText);
    gsap.registerPlugin(...plugins);
  }

  /* 1. Scroll progress bar (tied directly to scroll, so it runs for everyone) */
  function initProgress() {
    const bar = document.querySelector(".scroll-progress");
    if (!bar) return;
    let queued = false;

    function update() {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
      queued = false;
    }

    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* 2. Reveal on scroll */
  /* 2. Reveal on scroll */
  function initReveal() {
    if (!("IntersectionObserver" in window)) return;

    const selectors = [
      ".section-head",
      ".project-grid > li",
      ".about-grid > *",
      ".timeline > li",
      ".contact-grid > *",
    ].join(",");

    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          // Items that appear together get a short stagger (max 3 steps)
          entry.target.style.setProperty(
            "--reveal-delay",
            `${Math.min(order++, 3) * 90}ms`,
          );
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target); // animate once, then stop watching
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    // Hide and watch every matching element inside a scope, skipping ones already handled
    function watch(scope) {
      scope.querySelectorAll(selectors).forEach((el) => {
        if (el.classList.contains("reveal")) return;
        // JavaScript adds the class itself, so without JavaScript nothing is hidden
        el.classList.add("reveal");
        observer.observe(el);
      });
    }

    watch(document);

    // Content drawn later (the projects, from JSON) announces itself with this event
    document.addEventListener("content:rendered", (event) =>
      watch(event.detail.container),
    );
  }

  /* 3. Rotating role text (plays one pass, then rests on your full title) */
  function initRoleRotator() {
    const p = document.querySelector(".hero-role[data-roles]");
    if (!p) return;

    const original = p.textContent.trim();
    const roles = p.dataset.roles
      .split("|")
      .map((r) => r.trim())
      .filter(Boolean);
    if (!roles.length) return;

    const makeItem = (text, hidden) => {
      const span = document.createElement("span");
      span.textContent = text;
      if (hidden) span.setAttribute("aria-hidden", "true"); // screen readers only get the real title
      return span;
    };

    // All items share one grid cell, so the box is as big as the biggest one: no layout jump
    const items = [
      makeItem(original, false),
      ...roles.map((r) => makeItem(r, true)),
    ];
    items[0].classList.add("is-active");

    const stack = document.createElement("span");
    stack.className = "role-stack";
    stack.append(...items);
    p.textContent = "";
    p.append(stack);

    let current = 0;
    function show(next) {
      const previous = items[current];
      previous.classList.remove("is-active");
      previous.classList.add("is-leaving");
      setTimeout(() => previous.classList.remove("is-leaving"), 700);
      items[next].classList.add("is-active");
      current = next;
    }

    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      if (step >= items.length) {
        show(0); // back to the full title, then stop
        clearInterval(timer);
        return;
      }
      show(step);
    }, 2600);
  }

  /* 4. Smooth scrolling with Lenis (now driven by GSAP's ticker) */
  function initSmoothScroll() {
    if (typeof Lenis === "undefined") return; // CDN blocked: native scrolling still works

    const lenis = new Lenis({ lerp: 0.1 });

    if (hasGsap && typeof ScrollTrigger !== "undefined") {
      // One shared loop: GSAP's ticker drives Lenis, and Lenis tells ScrollTrigger where we are
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      // GSAP missing: fall back to Lenis's own loop
      const frame = (time) => {
        lenis.raf(time);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }

    // Lenis does not know about our sticky header, so jump links need an offset
    document.addEventListener("click", (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute("href");
      if (hash.length < 2) return;
      const target = document.getElementById(hash.slice(1));
      if (!target) return;

      e.preventDefault();
      const header = document.querySelector(".site-header");
      const offset = -((header ? header.offsetHeight : 0) + 16);
      lenis.scrollTo(target, { offset, duration: 1.2 });
      history.pushState(null, "", hash);

      // Move keyboard focus to the section, as a normal jump link would
      if (!target.hasAttribute("tabindex"))
        target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    });
  }

  /* 5. Signature moment: the hero introduces itself */
  function initHeroIntro() {
    // The class is set in <head>. If it is gone, reduced motion is on or the failsafe already ran.
    if (!root.classList.contains("hero-intro")) return;

    const title = document.querySelector("#hero-title");
    if (!hasGsap || typeof SplitText === "undefined" || !title) {
      root.classList.remove("hero-intro"); // GSAP did not load: just show the hero
      return;
    }

    const fontsReady = document.fonts
      ? document.fonts.ready
      : Promise.resolve();
    fontsReady.then(() => {
      if (!root.classList.contains("hero-intro")) return; // failsafe fired while we waited

      // Split after fonts load, or the letters would be measured in a fallback font
      const split = SplitText.create(title, {
        type: "words,chars",
        tag: "span",
        wordsClass: "split-word",
        charsClass: "split-char",
        aria: "auto",
      });

      // The buttons container moves as one piece: the buttons have their own CSS transitions
      const rest = [".hero-role", ".hero-lead", ".hero-actions"]
        .map((selector) => document.querySelector(selector))
        .filter(Boolean);

      // Set the starting state first, then reveal the hero, so nothing flashes
      gsap.set(split.chars, { autoAlpha: 0, yPercent: 80 });
      gsap.set(rest, { autoAlpha: 0, y: 24 });
      root.classList.remove("hero-intro");

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.to(split.chars, {
        autoAlpha: 1,
        yPercent: 0,
        duration: 0.9,
        stagger: 0.04,
      });
      tl.to(rest, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.1 }, 0.55);
    });
  }

  /* 6. Gentle scroll-linked drift on the hero photo (desktop only) */
  function initParallax() {
    if (!hasGsap || typeof ScrollTrigger === "undefined") return;
    if (!document.querySelector(".hero-photo")) return;

    gsap.matchMedia().add("(min-width: 821px)", () => {
      gsap.to(".hero-photo", {
        yPercent: -6,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    });
  }

  initProgress();
  if (reduce) return; // visitors who ask for less motion get none of the rest
  initReveal();
  initRoleRotator();
  initSmoothScroll();
  initHeroIntro();
  initParallax();
})();
