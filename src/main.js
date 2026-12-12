import "./style.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ToothScene } from "./scene.js";
import { loadContent } from "./cms.js";

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(hover: none)").matches;
document.body.classList.add("is-loading");

// Pull published content (text + Cloudinary media) from Sanity before building animations.
// Falls back to the built-in content if Sanity is not configured or unreachable.
await loadContent();

/* ---------------- Smooth scroll ---------------- */
const lenis = new Lenis({ duration: 1.2, smoothWheel: !reduceMotion });
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
lenis.stop();

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    if (id.length < 2 && id !== "#") return;
    e.preventDefault();
    lenis.scrollTo(id === "#" || id === "#top" ? 0 : id, { offset: 0, duration: 1.6 });
  });
});

/* ---------------- 3D scene ---------------- */
let scene3d = null;
try {
  scene3d = new ToothScene(document.getElementById("webgl"));
} catch (err) {
  console.warn("WebGL unavailable, continuing without 3D.", err);
}

/* ---------------- Loader ---------------- */
function runLoader() {
  const num = document.getElementById("loader-num");
  const bar = document.getElementById("loader-bar");
  const counter = { v: 0 };
  const tl = gsap.timeline();
  tl.to(counter, {
    v: 100, duration: reduceMotion ? 0.2 : 2.2, ease: "power3.inOut",
    onUpdate: () => {
      num.textContent = Math.round(counter.v);
      bar.style.width = counter.v + "%";
    },
  })
    .to("#loader", { clipPath: "inset(0 0 100% 0)", duration: 1.1, ease: "expo.inOut" }, "+=0.15")
    .add(() => {
      document.body.classList.remove("is-loading");
      lenis.start();
      introHero();
    }, "-=0.6")
    .set("#loader", { display: "none" });
}
gsap.set("#loader", { clipPath: "inset(0 0 0% 0)" });

/* ---------------- Hero intro ---------------- */
gsap.set(".hero__title .word, .book__title .word", { yPercent: 110 });
gsap.set(".reveal-up, .hero__meta, .hero__scroll", { autoAlpha: 0, y: 30 });
gsap.set(".nav", { yPercent: -120 });

function introHero() {
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  tl.to(".hero__title .word", { yPercent: 0, duration: 1.6, stagger: 0.12 })
    .to(".nav", { yPercent: 0, duration: 1.2 }, 0.2)
    .to(".hero__meta, .reveal-up, .hero__scroll", { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.5);
  if (scene3d && window.scrollY < 50) {
    tl.fromTo(scene3d.state, { scale: 0.2, spin: -Math.PI * 1.5, y: -1.5 }, { scale: 1, spin: 0, y: -0.1, duration: 2.2, ease: "expo.out" }, 0);
  }
}

/* ---------------- 3D scroll choreography ---------------- */
// Every segment is an explicit fromTo between full poses, so scrubbing
// forwards/backwards (or reloading mid-page) never jumps.
const PI = Math.PI;
const base = { wire: 0, scan: 0, tint: 0, glow: 0, explode: 0, ring: 1, tilt: 0 };
const POSES = {
  hero:     { ...base, x: 1.5,  y: -0.1, scale: 1,    spin: 0 },
  about:    { ...base, x: -1.9, y: 0.4,  scale: 0.7,  spin: 2 * PI, tilt: 0.2 },
  services: { ...base, x: 2.1,  y: 1.0,  scale: 0.42, spin: 3 * PI, tilt: -0.3, ring: 0.6 },
  process:  { ...base, x: -1.7, y: -0.75, scale: 0.75, spin: 4 * PI, ring: 0 },
};
POSES.scanned  = { ...POSES.process, wire: 1, scan: 1 };
POSES.designed = { ...POSES.scanned, wire: 0, tint: 1 };
POSES.crafted  = { ...POSES.designed, explode: 1, tint: 0.3, spin: 5 * PI };
POSES.glowing  = { ...POSES.crafted, explode: 0, tint: 0, glow: 1, ring: 1 };
POSES.stories  = { ...POSES.glowing, x: 2.4, y: 1.25, scale: 0.35, glow: 0, spin: 6 * PI };
POSES.book     = { ...POSES.stories, x: 1.6, y: 0, scale: 0.95, spin: 8 * PI, tilt: 0.1, glow: 0.25 };
POSES.footer   = { ...POSES.book, y: 3.5, scale: 0.5 };

function segment(from, to, scrollTrigger) {
  gsap.fromTo(scene3d.state, { ...POSES[from] }, {
    ...POSES[to], ease: "none", immediateRender: false,
    scrollTrigger: { scrub: 1.2, ...scrollTrigger },
  });
}

function choreograph() {
  if (!scene3d) return;
  segment("hero", "about", { trigger: ".about", start: "top bottom", end: "center center" });
  segment("about", "services", { trigger: ".services", start: "top bottom", end: "top top" });
  segment("services", "process", { trigger: ".process", start: "top bottom", end: "top 45%" });

  // process steps: scan -> design tint -> exploded craft -> glow
  const steps = gsap.utils.toArray(".step");
  const stepPoses = [["process", "scanned"], ["scanned", "designed"], ["designed", "crafted"], ["crafted", "glowing"]];
  steps.forEach((step, i) => {
    if (!stepPoses[i]) return;
    const [a, b] = stepPoses[i];
    segment(a, b, { trigger: step, start: "top 70%", end: "center 50%" });
  });

  segment("glowing", "stories", { trigger: ".bigtext", start: "top bottom", end: "bottom top" });
  segment("stories", "book", { trigger: ".book", start: "top bottom", end: "top 10%" });
  segment("book", "footer", { trigger: ".footer", start: "top bottom", end: "top 30%" });
}

/* ---------------- Manifesto word reveal ---------------- */
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map((w) => `<span class="w">${w}</span>`).join(" ");
  return el.querySelectorAll(".w");
}
document.querySelectorAll("[data-split-words]").forEach((el) => {
  const words = splitWords(el);
  gsap.to(words, {
    opacity: 1, stagger: 0.1, ease: "none",
    scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: true },
  });
});

/* ---------------- Counters ---------------- */
document.querySelectorAll("[data-count]").forEach((el) => {
  const target = +el.dataset.count;
  const obj = { v: 0 };
  gsap.to(obj, {
    v: target, duration: 2, ease: "power3.out",
    scrollTrigger: { trigger: el, start: "top 85%" },
    onUpdate: () => (el.textContent = Math.round(obj.v)),
  });
});
gsap.from(".stat", {
  y: 60, autoAlpha: 0, stagger: 0.1, duration: 1.2, ease: "expo.out",
  scrollTrigger: { trigger: ".about__grid", start: "top 85%" },
});

/* ---------------- Horizontal services ---------------- */
const track = document.querySelector(".services__track");
const hTween = gsap.to(track, {
  x: () => -(track.scrollWidth - window.innerWidth + parseFloat(getComputedStyle(document.querySelector(".services__pin")).paddingLeft)),
  ease: "none",
  scrollTrigger: {
    trigger: ".services",
    pin: ".services__pin",
    start: "top top",
    end: () => "+=" + track.scrollWidth,
    scrub: 1,
    invalidateOnRefresh: true,
  },
});
// cards pop in as they enter horizontally
gsap.utils.toArray(".card").forEach((card, i) => {
  gsap.from(card, {
    rotate: i % 2 ? 6 : -6, y: 80, opacity: 0.2, ease: "none",
    scrollTrigger: { trigger: card, containerAnimation: hTween, start: "left 100%", end: "left 60%", scrub: true },
  });
});

/* ---------------- Showreel (Cloudinary video) ---------------- */
if (!document.querySelector(".showreel").hidden) {
  gsap.timeline({
    scrollTrigger: { trigger: ".showreel__frame", start: "top 85%", end: "center center", scrub: true },
  })
    .to(".showreel__frame", { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none" })
    .to(".showreel__media > *", { scale: 1, ease: "none" }, 0);
}

/* ---------------- Gallery (Cloudinary images & videos) ---------------- */
gsap.utils.toArray(".gallery__item").forEach((item, i) => {
  const frame = item.querySelector(".gallery__frame");
  const media = frame.firstElementChild;
  gsap.to(frame, {
    clipPath: "inset(0% 0 0 0 round 28px)", duration: 1.4, ease: "expo.inOut", delay: (i % 3) * 0.1,
    scrollTrigger: { trigger: item, start: "top 85%" },
  });
  if (media) {
    gsap.fromTo(media, { yPercent: -10 }, {
      yPercent: 0, ease: "none",
      scrollTrigger: { trigger: item, start: "top bottom", end: "bottom top", scrub: true },
    });
  }
});

// Play Cloudinary videos only while visible (saves bandwidth & battery)
const videoObserver = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting && !reduceMotion) target.play().catch(() => {});
    else target.pause();
  });
}, { threshold: 0.15 });
document.querySelectorAll(".showreel video, .gallery video").forEach((v) => videoObserver.observe(v));
// Card videos play on hover
document.querySelectorAll(".card__media video").forEach((v) => {
  const card = v.closest(".card");
  card.addEventListener("pointerenter", () => v.play().catch(() => {}));
  card.addEventListener("pointerleave", () => v.pause());
});

/* ---------------- Process steps ---------------- */
const stepEls = gsap.utils.toArray(".step");
stepEls.forEach((step) => {
  ScrollTrigger.create({
    trigger: step, start: "top 65%", end: "bottom 35%",
    toggleClass: { targets: step, className: "is-active" },
  });
});
gsap.to("#process-bar", {
  width: "100%", ease: "none",
  scrollTrigger: { trigger: ".process__steps", start: "top 60%", end: "bottom 70%", scrub: true },
});

/* ---------------- Big text rows ---------------- */
document.querySelectorAll(".bigtext__row").forEach((row) => {
  const dir = +row.dataset.dir;
  gsap.fromTo(row, { xPercent: dir > 0 ? 0 : -30 }, {
    xPercent: dir > 0 ? -30 : 0, ease: "none",
    scrollTrigger: { trigger: ".bigtext", start: "top bottom", end: "bottom top", scrub: true },
  });
});

/* ---------------- Section titles & quotes ---------------- */
gsap.utils.toArray(".section-title").forEach((t) => {
  gsap.from(t, {
    y: 100, rotate: 3, autoAlpha: 0, duration: 1.4, ease: "expo.out",
    scrollTrigger: { trigger: t, start: "top 85%" },
  });
});
gsap.utils.toArray(".quote").forEach((q, i) => {
  gsap.from(q, {
    y: 120, rotate: i % 2 ? -4 : 4, autoAlpha: 0, duration: 1.4, ease: "expo.out",
    scrollTrigger: { trigger: q, start: "top 90%" },
  });
});
ScrollTrigger.create({
  trigger: ".book__title", start: "top 80%", once: true,
  onEnter: () => gsap.to(".book__title .word", { yPercent: 0, duration: 1.4, stagger: 0.12, ease: "expo.out" }),
});
gsap.from(".book__form > *", {
  y: 40, autoAlpha: 0, stagger: 0.08, duration: 1, ease: "expo.out",
  scrollTrigger: { trigger: ".book__form", start: "top 85%" },
});
gsap.from(".footer__giant", {
  yPercent: 60, ease: "none",
  scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true },
});
gsap.to(".marquee", {
  rotate: 2, ease: "none",
  scrollTrigger: { trigger: ".marquee", start: "top bottom", end: "bottom top", scrub: true },
});

/* ---------------- Nav hide on scroll down ---------------- */
let lastY = 0;
lenis.on("scroll", ({ scroll }) => {
  const nav = document.querySelector(".nav");
  nav.classList.toggle("is-hidden", scroll > lastY && scroll > 200);
  lastY = scroll;
});

/* ---------------- Cursor ---------------- */
if (!isTouch) {
  const cursor = document.getElementById("cursor");
  const dot = document.getElementById("cursor-dot");
  const label = document.getElementById("cursor-label");
  const xTo = gsap.quickTo(cursor, "x", { duration: 0.5, ease: "power3" });
  const yTo = gsap.quickTo(cursor, "y", { duration: 0.5, ease: "power3" });
  const dxTo = gsap.quickTo(dot, "x", { duration: 0.1 });
  const dyTo = gsap.quickTo(dot, "y", { duration: 0.1 });
  window.addEventListener("pointermove", (e) => {
    xTo(e.clientX); yTo(e.clientY); dxTo(e.clientX); dyTo(e.clientY);
  });
  document.querySelectorAll("a, button, [data-hover], .chip").forEach((el) => {
    el.addEventListener("pointerenter", () => cursor.classList.add("is-hover"));
    el.addEventListener("pointerleave", () => cursor.classList.remove("is-hover"));
  });
  document.querySelectorAll("[data-cursor]").forEach((el) => {
    el.addEventListener("pointerenter", () => {
      label.textContent = el.dataset.cursor;
      cursor.classList.add("is-label");
    });
    el.addEventListener("pointerleave", () => cursor.classList.remove("is-label"));
  });
}

/* ---------------- Magnetic buttons ---------------- */
if (!isTouch) {
  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    const xTo = gsap.quickTo(el, "x", { duration: 0.8, ease: "elastic.out(1, 0.35)" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.8, ease: "elastic.out(1, 0.35)" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.35);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
    });
    el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });
}

/* ---------------- 3D tilt cards ---------------- */
if (!isTouch) {
  document.querySelectorAll("[data-tilt]").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", `${(px - 0.5) * 16}deg`);
      el.style.setProperty("--rx", `${(0.5 - py) * 16}deg`);
      el.style.setProperty("--gx", `${px * 100}%`);
      el.style.setProperty("--gy", `${py * 100}%`);
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    });
  });
}

/* ---------------- Booking form ---------------- */
document.getElementById("book-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const btn = form.querySelector("button");
  gsap.timeline()
    .to(btn, { scale: 0.92, duration: 0.15 })
    .to(btn, { scale: 1, duration: 0.8, ease: "elastic.out(1, 0.4)" })
    .add(() => {
      document.getElementById("book-success").classList.add("is-visible");
      form.reset();
    }, 0.2);
  if (scene3d) {
    gsap.fromTo(scene3d.state, { glow: 1.6 }, { glow: 0.25, duration: 1.6, ease: "expo.out" });
  }
});

/* ---------------- Boot ---------------- */
choreograph();
const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
Promise.race([fontsReady, new Promise((r) => setTimeout(r, 2500))]).then(() => {
  ScrollTrigger.refresh();
  runLoader();
});
