/* GRIM GANG GAMES — site behaviour. No dependencies. */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- under construction gate ----------
     Password is checked against its SHA-256 hash. To change it, run in a browser console:
     crypto.subtle.digest("SHA-256", new TextEncoder().encode("newpass")).then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("")))
     and paste the result below. Note: this only hides the page from casual visitors, it is not real security. */
  const GATE_HASH = "5dbe0a52bab70010ffebda2380380d42e9383f1acc5a8056d5695b0f0ee9bddd";
  const gate = $("#gate");
  if (gate && document.documentElement.classList.contains("locked")) {
    const pass = $("#gatePass");
    const err = $("#gateErr");
    pass.focus();
    $("#gateForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pass.value));
      const hex = [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
      if (hex === GATE_HASH) {
        try { localStorage.setItem("ggg-unlocked", "1"); } catch (_) {}
        document.documentElement.classList.remove("locked");
        gate.remove();
      } else {
        err.textContent = "Wrong password.";
        gate.classList.remove("is-wrong"); void gate.offsetWidth; gate.classList.add("is-wrong");
        pass.select();
      }
    });
  }

  /* ---------- year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- nav: border once scrolled, active link ---------- */
  const nav = $("#nav");
  const navToggle = $("#navToggle");
  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  navToggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  $$("#navLinks a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("click", (e) => { if (!nav.contains(e.target)) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); navToggle.focus(); }
  });

  const onScroll = () => nav.classList.toggle("is-stuck", window.scrollY > 30);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  const setNavH = () => {
    if (nav.classList.contains("is-open")) return; // keep the closed height so anchors don't overshoot
    document.documentElement.style.setProperty("--nav-h", nav.offsetHeight + "px");
  };
  setNavH();
  if ("ResizeObserver" in window) new ResizeObserver(setNavH).observe(nav);
  else window.addEventListener("resize", setNavH);

  const links = $$('.nav__links a[href^="#"]');
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((l) => l.setAttribute("aria-current", String(l.getAttribute("href") === "#" + en.target.id)));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((l) => {
    const s = document.getElementById(l.getAttribute("href").slice(1));
    if (s) spy.observe(s);
  });

  /* ---------- helpers ---------- */
  const glitch = (el) => {
    if (!el || reduceMotion) return;
    el.classList.remove("glitch"); void el.offsetWidth; el.classList.add("glitch");
  };
  document.addEventListener("animationend", (e) => {
    if (e.animationName === "glitch") e.target.classList.remove("glitch");
  });

  /* ---------- screenshot lightbox ---------- */
  const lb = $("#lightbox");
  const lbImg = $("#lightboxImg");
  const lbCount = $("#lightboxCount");
  const shots = $$("#shots .shot");
  let idx = 0;
  const show = (i) => {
    idx = (i + shots.length) % shots.length;
    lbImg.src = shots[idx].dataset.src;
    lbImg.alt = shots[idx].querySelector("img").alt;
    lbCount.textContent = `${idx + 1} / ${shots.length}`;
  };
  if (lb && typeof lb.showModal === "function") {
    shots.forEach((s, i) => s.addEventListener("click", () => { show(i); lb.showModal(); }));
    lb.addEventListener("click", (e) => {
      const act = e.target.closest("[data-lb]")?.dataset.lb;
      if (act === "prev") show(idx - 1);
      else if (act === "next") show(idx + 1);
      else if (act === "close" || e.target === lb) lb.close();
    });
    lb.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    });
  } else {
    shots.forEach((s) => s.addEventListener("click", () => window.open(s.dataset.src, "_blank")));
  }

  /* ---------- next project: TV static + decrypt attempts ---------- */
  const stat = $("#static");
  if (stat) {
    const sctx = stat.getContext("2d");
    const SW = 160, SH = 100;
    stat.width = SW; stat.height = SH;
    const img = sctx.createImageData(SW, SH);
    let onScreen = false, last = 0;
    const draw = (t) => {
      if (onScreen && t - last > 70) {
        last = t;
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const v = Math.random() * 255;
          d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
        }
        sctx.putImageData(img, 0, 0);
      }
      if (!reduceMotion) requestAnimationFrame(draw);
    };
    new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; if (reduceMotion && onScreen) draw(1000); }).observe(stat);
    requestAnimationFrame(draw);
  }

  const screen = $("#mysteryScreen");
  const hint = $("#mysteryHint");
  const denials = [
    "DECRYPTING… ACCESS DENIED.",
    "Still no. The gang does not snitch.",
    "Attempt #3 logged. We see you.",
    "You really want to know, huh? Good.",
    "Okay, one clue: it's a game.",
    "Follow us. That's the only key.",
  ];
  let tries = 0;
  const decrypt = () => {
    hint.textContent = denials[Math.min(tries, denials.length - 1)];
    tries++;
    glitch($("#mysteryQ"));
  };
  if (screen) {
    screen.addEventListener("click", decrypt);
    screen.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); decrypt(); } });
  }

  /* ---------- copy email ---------- */
  const copyBtn = $("#copyEmail");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.email);
        copyBtn.textContent = "Copied ✓";
      } catch {
        copyBtn.textContent = "Select it ←";
      }
      setTimeout(() => { copyBtn.textContent = "Copy"; }, 2200);
    });
  }

  /* ---------- Steam page not live yet: swap the label in place ---------- */
  $$("[data-soon]").forEach((b) => {
    const label = b.textContent;
    let t;
    b.addEventListener("click", () => {
      b.textContent = "Steam Page Opening Soon";
      clearTimeout(t);
      t = setTimeout(() => { b.textContent = label; }, 2500);
    });
  });

  /* ---------- newsletter: no backend on GitHub Pages, so hand off to the visitor's mail app ---------- */
  const newsForm = $("#newsForm");
  if (newsForm) {
    newsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = newsForm.elements.email.value.trim();
      const subject = encodeURIComponent("Newsletter signup");
      const body = encodeURIComponent(`Please add ${email} to the Grim Gang Games newsletter.`);
      window.location.href = `mailto:${newsForm.dataset.to}?subject=${subject}&body=${body}`;
    });
  }

  /* ---------- konami code: welcome to the gang ---------- */
  const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let pos = 0, gangT;
  const secret = $(".footer__secret");
  const secretHint = secret ? secret.textContent : "";
  document.addEventListener("keydown", (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = k === code[pos] ? pos + 1 : (k === code[0] ? 1 : 0);
    if (pos === code.length) {
      pos = 0;
      document.body.classList.add("gang-mode");
      const main = $("main");
      if (!reduceMotion && main) {
        main.classList.remove("shake"); void main.offsetWidth;
        main.classList.add("shake");
      }
      glitch($("#heroArt"));
      if (secret) secret.textContent = "☠ Welcome to the gang ☠";
      clearTimeout(gangT);
      gangT = setTimeout(() => {
        document.body.classList.remove("gang-mode");
        if (secret) secret.textContent = secretHint;
      }, 4000);
    }
  });
})();
