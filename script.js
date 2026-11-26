// =========================================================
// KEROLES ABRAM — INTERACTIONS
// =========================================================

(function () {
  "use strict";

  const root = document.documentElement;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  clearTimeout(window.siteFailSafe);
  root.classList.add("js");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;


  // 1. PRELOADER

  const preloader = $("#preloader");
  setTimeout(() => preloader.classList.add("hide"), reducedMotion ? 0 : 900);


  // 2. FULL SCREEN MENU

  const menu = $("#menu");
  const menuToggle = $("#menuToggle");
  const behindMenu = [$("#main"), $(".site-footer")];

  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    root.classList.toggle("locked", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    $(".menu-label", menuToggle).textContent = open ? "Close" : "Menu";
    behindMenu.forEach(element => { element.inert = open; });
    if (open) menu.scrollTop = 0;
  }

  const menuIsOpen = () => root.classList.contains("menu-open");

  menuToggle.addEventListener("click", () => setMenu(!menuIsOpen()));

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menuIsOpen()) {
      setMenu(false);
      menuToggle.focus();
    }
  });


  // 3. SCROLL REVEAL

  const canObserve = "IntersectionObserver" in window;

  const revealObserver = canObserve && new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      $$("[data-count]", entry.target).forEach(countUp);
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.05 });


  // 4. ANIMATED COUNTERS

  function countUp(element) {
    const target = Number(element.dataset.count);
    if (reducedMotion) { element.textContent = target; return; }

    const start = performance.now();
    function step(now) {
      const progress = Math.max(0, Math.min((now - start) / 1400, 1));
      element.textContent = Math.round(target * (1 - Math.pow(1 - progress, 4)));
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }


  // 5. PAGES (each section opens as its own page)

  const pages = $$(".page");
  const pageIds = pages.map(page => page.id);
  const sectionLinks = $$(".quick-links a, .menu-list a");
  const pagerPrev = $("#pagerPrev");
  const pagerNext = $("#pagerNext");

  const idFromHash = () => {
    const id = window.location.hash.slice(1);
    return pageIds.includes(id) ? id : "home";
  };

  let currentId = "";

  function setPagerLink(link, page) {
    link.hidden = !page;
    if (!page) return;
    link.href = "#" + page.id;
    $("strong", link).textContent = page.dataset.title;
  }

  function showPage(id, moveFocus) {
    closeDialog();
    if (id === currentId) {
      window.scrollTo(0, 0);
      return;
    }
    currentId = id;

    pages.forEach(page => page.classList.toggle("active", page.id === id));

    const index = pageIds.indexOf(id);
    const page = pages[index];

    $$(".reveal", page).forEach((element, i) => {
      element.style.animationDelay = Math.min(i * 60, 420) + "ms";
      if (revealObserver) revealObserver.observe(element);
      else element.classList.add("visible");
    });

    sectionLinks.forEach(link => {
      if (link.getAttribute("href") === "#" + id) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    setPagerLink(pagerPrev, pages[index - 1]);
    setPagerLink(pagerNext, pages[index + 1]);

    document.title = id === "home"
      ? "Keroles Abram | Social Media Manager"
      : page.dataset.title + " | Keroles Abram";

    window.scrollTo(0, 0);
    onScroll();

    if (moveFocus) {
      const heading = $("h1", page);
      if (heading) heading.focus({ preventScroll: true });
    }

    if (id === "experience") layoutRing();
  }

  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const id = link.getAttribute("href").slice(1);

    if (id === "main") {            // "Skip to content" link
      event.preventDefault();
      $("#main").focus();
      return;
    }

    if (!pageIds.includes(id)) return;

    event.preventDefault();
    setMenu(false);
    if (window.location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    showPage(id, true);
  });

  // Browser back and forward buttons
  function syncWithAddress() {
    setMenu(false);
    showPage(idFromHash(), false);
  }
  window.addEventListener("popstate", syncWithAddress);
  window.addEventListener("hashchange", syncWithAddress);


  // 6. TOP BAR AND SCROLL PROGRESS

  const topbar = $("#topbar");
  const progressBar = $("#scrollProgress");

  function onScroll() {
    topbar.classList.toggle("scrolled", window.scrollY > 40);
    const scrollable = root.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0;
    progressBar.style.transform = "scaleX(" + progress + ")";
  }
  window.addEventListener("scroll", onScroll, { passive: true });


  // 7. 3D CARD TILT (mouse only; touch screens get a press effect from CSS)

  if (finePointer && !reducedMotion) {
    $$("[data-tilt]").forEach(card => {
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        const strength = rect.width > 500 ? 4 : 10;
        card.style.setProperty("--ty", ((x - 0.5) * strength) + "deg");
        card.style.setProperty("--tx", ((0.5 - y) * strength) + "deg");
        card.style.setProperty("--mx", (x * 100) + "%");
        card.style.setProperty("--my", (y * 100) + "%");
      });
      card.addEventListener("pointerleave", () => {
        card.style.removeProperty("--tx");
        card.style.removeProperty("--ty");
      });
    });
  }


  // 8. POINTER POSITION (used by the hero stage and the background)

  const pointer = { x: 0, y: 0, lastMove: -10000 };

  window.addEventListener("pointermove", event => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    pointer.lastMove = performance.now();
  }, { passive: true });


  // 9. HERO 3D STAGE

  const rig = $("#rig");
  let rigX = 0;
  let rigY = -10;

  function updateStage(time) {
    const idle = time - pointer.lastMove > 2500;
    const aimY = idle ? Math.sin(time / 1900) * 14 : pointer.x * 17;
    const aimX = idle ? Math.cos(time / 2600) * 5 : -pointer.y * 9;
    rigY += (aimY - rigY) * 0.06;
    rigX += (aimX - rigX) * 0.06;
    rig.style.setProperty("--ry", rigY.toFixed(2) + "deg");
    rig.style.setProperty("--rx", rigX.toFixed(2) + "deg");
  }


  // 10. 3D AUDIENCE RING

  const ringStage = $("#ringStage");
  const ring = $("#ring");
  const ringCards = $$(".ring-card", ring);
  const ringButtons = $$("#audienceList button");
  const stepAngle = 360 / ringCards.length;

  let angle = 0;
  let targetAngle = 0;
  let radius = 260;
  let drag = null;
  let autoRotate = !reducedMotion;
  let lastAutoStep = performance.now();
  let selected = -1;

  function layoutRing() {
    const width = ringCards[0].offsetWidth;
    if (!width) return;
    radius = Math.round(width * (width > 200 ? 1.15 : 0.98));
    drawRing(true);
  }

  function drawRing(force) {
    ring.style.transform = "translateZ(" + (-radius) + "px) rotateY(" + angle.toFixed(2) + "deg)";

    ringCards.forEach((card, i) => {
      // Angle of this card compared with the viewer, between -180 and 180
      const relative = ((i * stepAngle + angle) % 360 + 540) % 360 - 180;
      const facing = Math.cos(relative * Math.PI / 180);
      // Side cards turn slightly towards the viewer so their numbers stay readable
      card.style.transform = "rotateY(" + (i * stepAngle) + "deg) translateZ(" + radius +
        "px) rotateY(" + (-relative * 0.4).toFixed(2) + "deg)";
      card.style.opacity = (0.35 + 0.65 * Math.max(0, facing)).toFixed(2);
    });

    const front = ((Math.round(-angle / stepAngle) % ringCards.length) + ringCards.length) % ringCards.length;
    if (front !== selected || force) {
      selected = front;
      ringButtons.forEach((button, i) => button.classList.toggle("current", i === front));
    }
  }

  function stopAuto() { autoRotate = false; }

  function turn(direction) {
    stopAuto();
    targetAngle = (Math.round(targetAngle / stepAngle) - direction) * stepAngle;
    if (reducedMotion) { angle = targetAngle; drawRing(); }
  }

  $("#ringNext").addEventListener("click", () => turn(1));
  $("#ringPrev").addEventListener("click", () => turn(-1));

  ringButtons.forEach(button => {
    button.addEventListener("click", () => {
      stopAuto();
      const wanted = -Number(button.dataset.index) * stepAngle;
      // Take the shortest way round
      targetAngle = wanted + Math.round((targetAngle - wanted) / 360) * 360;
      if (reducedMotion) { angle = targetAngle; drawRing(); }
    });
  });

  ringStage.addEventListener("pointerdown", event => {
    stopAuto();
    drag = { startX: event.clientX, startAngle: angle };
    ringStage.classList.add("dragging");
    ringStage.setPointerCapture(event.pointerId);
  });

  ringStage.addEventListener("pointermove", event => {
    if (!drag) return;
    angle = targetAngle = drag.startAngle + (event.clientX - drag.startX) * 0.4;
    drawRing();
  });

  function endDrag() {
    if (!drag) return;
    drag = null;
    ringStage.classList.remove("dragging");
    targetAngle = Math.round(angle / stepAngle) * stepAngle;
    if (reducedMotion) { angle = targetAngle; drawRing(); }
  }
  ringStage.addEventListener("pointerup", endDrag);
  ringStage.addEventListener("pointercancel", endDrag);

  function updateRing(time) {
    if (autoRotate && time - lastAutoStep > 2800) {
      targetAngle -= stepAngle;
      lastAutoStep = time;
    }
    if (!drag && Math.abs(targetAngle - angle) > 0.05) {
      angle += (targetAngle - angle) * 0.09;
      drawRing();
    }
  }


  // 11. 3D BACKGROUND (points moving through depth)

  const canvas = $("#space");
  const context = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let points = [];

  function buildSpace() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const newWidth = canvas.clientWidth;
    const rebuild = newWidth !== width;     // ignore the mobile address bar changing height
    width = newWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    if (rebuild) {
      const total = width < 700 ? 55 : 120;
      points = Array.from({ length: total }, () => ({
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2,
        z: Math.random()
      }));
    }
    drawSpace(0);
  }

  function drawSpace(delta) {
    if (!context) return;
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#d9c39c";
    const shiftX = pointer.x * 30;
    const shiftY = pointer.y * 20;

    points.forEach(point => {
      point.z -= delta * 0.000035;
      if (point.z <= 0.02) point.z = 1;
      const depth = 0.25 + point.z;
      const x = width / 2 + (point.x * width * 0.42 - shiftX) / depth;
      const y = height / 2 + (point.y * height * 0.42 - shiftY) / depth;
      if (x < 0 || x > width || y < 0 || y > height) return;
      context.globalAlpha = Math.max(0, Math.min(1, (1 - point.z) * 1.4)) * 0.5;
      context.beginPath();
      context.arc(x, y, 1.1 / depth + 0.3, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
  }

  window.addEventListener("resize", () => {
    buildSpace();
    layoutRing();
    onScroll();
  });


  // 12. ONE ANIMATION LOOP (the browser pauses it in hidden tabs)

  let previousTime = performance.now();

  function frame(time) {
    const delta = Math.max(0, Math.min(time - previousTime, 50));
    previousTime = time;

    if (!menuIsOpen()) {
      drawSpace(delta);
      if (currentId === "home" && window.scrollY < window.innerHeight * 1.5) updateStage(time);
      if (currentId === "experience") updateRing(time);
    }
    requestAnimationFrame(frame);
  }


  // 13. DETAILS WINDOW (projects and gallery)

  const dialog = $("#dialog");
  const dialogBody = $("#dialogBody");
  let opener = null;

  function openDialog(content, from) {
    opener = from;
    dialogBody.replaceChildren(content);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    dialog.scrollTop = 0;
    root.classList.add("locked");
  }

  function afterClose() {
    const video = $("video", dialogBody);
    if (video) video.pause();
    dialogBody.replaceChildren();
    if (!menuIsOpen()) root.classList.remove("locked");
    if (opener && opener.offsetParent) opener.focus({ preventScroll: true });
    opener = null;
  }

  function closeDialog() {
    if (!dialog.hasAttribute("open")) return;
    if (typeof dialog.close === "function") dialog.close();
    else { dialog.removeAttribute("open"); afterClose(); }
  }

  dialog.addEventListener("close", afterClose);
  $("#dialogClose").addEventListener("click", closeDialog);
  dialog.addEventListener("click", event => {
    if (event.target === dialog) closeDialog();   // click on the dark area
  });

  $$(".project").forEach(project => {
    const button = $(".project-open", project);
    button.addEventListener("click", () => {
      openDialog($("template", project).content.cloneNode(true), button);
    });
  });


  // 14. GALLERY

  const tiles = $$(".tile");

  $$(".filters button").forEach(button => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      $$(".filters button").forEach(other => other.setAttribute("aria-pressed", String(other === button)));
      tiles.forEach(tile => {
        tile.hidden = filter !== "all" && tile.dataset.cat !== filter;
        if (!tile.hidden) tile.classList.add("visible");
      });
      onScroll();
    });
  });

  tiles.forEach(tile => {
    tile.addEventListener("click", () => {
      const image = $("img", tile);
      let content;

      if (tile.dataset.video) {
        content = document.createElement("video");
        content.src = tile.dataset.video;
        content.controls = true;
        content.playsInline = true;
        if (image) content.poster = image.src;
      } else if (image) {
        content = image.cloneNode();
        content.removeAttribute("loading");
      } else {
        content = document.createElement("p");
        content.textContent = "This piece will be added soon.";
      }
      openDialog(content, tile);
    });
  });


  // 15. COPY EMAIL

  const copyButton = $("#copyEmail");

  copyButton.addEventListener("click", () => {
    const status = $("#copyStatus");
    const email = copyButton.dataset.email;
    const failed = () => { status.textContent = "Copy this address: " + email; };

    if (!navigator.clipboard) { failed(); return; }
    navigator.clipboard.writeText(email)
      .then(() => { status.textContent = "Email address copied."; })
      .catch(failed);
  });


  // 16. START

  $("#year").textContent = new Date().getFullYear();
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  buildSpace();
  showPage(idFromHash(), false);
  window.addEventListener("load", () => window.scrollTo(0, 0));

  if (!reducedMotion) requestAnimationFrame(frame);
})();
