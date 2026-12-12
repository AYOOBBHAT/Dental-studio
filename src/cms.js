import { cldMedia, cldImage, isVideo } from "./cloudinary.js";

/**
 * Content from Sanity. The page ships with built-in fallback content in index.html;
 * when VITE_SANITY_PROJECT_ID is set, published Sanity content replaces it at load time,
 * so editors see changes live without a redeploy.
 */
const PROJECT_ID = import.meta.env.VITE_SANITY_PROJECT_ID;
const DATASET = import.meta.env.VITE_SANITY_DATASET || "production";
const API_VERSION = "2025-02-19";

const QUERY = `{
  "settings": *[_id == "siteSettings"][0],
  "services": *[_type == "service"] | order(order asc),
  "steps": *[_type == "processStep"] | order(order asc),
  "testimonials": *[_type == "testimonial"] | order(order asc),
  "gallery": *[_type == "galleryItem" && defined(media.public_id)] | order(order asc)
}`;

export const ICONS = {
  tooth: '<path d="M32 6c-8 0-14 4-18 4S6 12 6 22c0 14 6 18 8 30 1 6 6 6 7 0l3-12c1-4 3-6 8-6s7 2 8 6l3 12c1 6 6 6 7 0 2-12 8-16 8-30 0-10-4-12-8-12s-10-4-18-4z"/>',
  aligner: '<rect x="10" y="22" width="44" height="20" rx="10"/><path d="M18 22v20M26 22v20M34 22v20M42 22v20"/>',
  sparkle: '<path d="M32 6v10M32 48v10M6 32h10M48 32h10M14 14l7 7M43 43l7 7M50 14l-7 7M21 43l-7 7"/><circle cx="32" cy="32" r="9"/>',
  implant: '<path d="M22 8h20l-2 18H24z"/><path d="M28 26v10M36 26v10M24 36h16l-3 20h-10z"/>',
  veneer: '<path d="M10 40c6-10 14-14 22-14s16 4 22 14"/><path d="M14 40c4 8 10 12 18 12s14-4 18-12"/>',
  kid: '<circle cx="32" cy="24" r="12"/><path d="M14 56c2-10 9-16 18-16s16 6 18 16"/>',
};

const $ = (s, root = document) => root.querySelector(s);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const setText = (sel, value) => {
  const n = $(sel);
  if (n && value) n.textContent = value;
};
const pad = (i) => String(i + 1).padStart(2, "0");

export const cmsEnabled = Boolean(PROJECT_ID);

export async function loadContent({ timeout = 3500 } = {}) {
  if (!PROJECT_ID) return null;
  const url = `https://${PROJECT_ID}.apicdn.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(QUERY)}&perspective=published`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Sanity responded ${res.status}`);
    const { result } = await res.json();
    render(result || {});
    return result;
  } catch (err) {
    console.warn("[cms] Using built-in content:", err.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function render({ settings: s, services, steps, testimonials, gallery }) {
  if (s) renderSettings(s);
  if (services?.length) renderServices(services);
  if (steps?.length) renderSteps(steps);
  // testimonials: when the CMS is connected, only real ones are shown
  renderTestimonials(testimonials || []);
  if (gallery?.length) renderGallery(gallery);
}

function renderSettings(s) {
  if (s.seoTitle) document.title = s.seoTitle;
  if (s.seoDescription) $('meta[name="description"]')?.setAttribute("content", s.seoDescription);

  if (s.studioName) {
    // "Dental Studio" -> "Dental" + italic "Studio"
    // "Bright Smile Studio" -> "Bright Smile" + italic "Studio"
    const parts = s.studioName.trim().split(/\s+/);
    const last = parts.length > 1 ? parts.pop() : "";
    const first = parts.join(" ");
    document.querySelectorAll("[data-brand]").forEach((n) => {
      n.replaceChildren(document.createTextNode(first), el(n.dataset.brand || "em", n.dataset.brandClass || "", last));
    });
    // keep the giant footer wordmark on one line for longer names
    const giant = $(".footer__giant");
    if (giant) giant.style.fontSize = `${Math.min(13.2, 158 / s.studioName.replace(/\s/g, "").length)}vw`;
  }
  setText(".tag span", s.announcement);
  const words = document.querySelectorAll(".hero__title .word");
  [s.heroLine1, s.heroLine2, s.heroLine3].forEach((t, i) => t && words[i] && (words[i].textContent = t));
  setText(".hero__lead", s.heroLead);

  if (s.marquee?.length) {
    const line = s.marquee.join(" ✦ ") + " ✦ ";
    document.querySelectorAll(".marquee__track span").forEach((n) => (n.textContent = line));
  }
  setText(".manifesto", s.manifesto);

  if (s.stats?.length) {
    const grid = $(".about__grid");
    grid.replaceChildren(...s.stats.map((st) => {
      const d = el("div", "stat");
      const num = el("span", "stat__num", "0");
      num.dataset.count = st.value;
      d.append(num, el("span", "stat__plus", st.suffix || ""), el("span", "stat__label", st.label || ""));
      return d;
    }));
  }

  // showreel video
  if (s.showreelVideo?.public_id || s.showreelPoster?.public_id) {
    const sec = $(".showreel");
    setText(".showreel__title", s.showreelTitle);
    const frame = $(".showreel__media");
    const media = s.showreelVideo?.public_id
      ? cldMedia(s.showreelVideo, { w: 1920 })
      : cldMedia(s.showreelPoster, { w: 1920, sizes: "100vw" });
    if (media && isVideo(s.showreelVideo) && s.showreelPoster?.public_id) media.poster = cldImage(s.showreelPoster, { w: 1920 });
    if (media) {
      frame.replaceChildren(media);
      sec.hidden = false;
    }
  }

  // contact
  const contact = $("[data-contact]");
  if (contact) {
    if (s.address) setLines($("[data-address]"), s.address);
    if (s.hours) setLines($("[data-hours]"), s.hours);
    if (s.phone || s.email) {
      const box = $("[data-reach]");
      box.replaceChildren();
      if (s.phone) box.append(link(`tel:${s.phone.replace(/[^+\d]/g, "")}`, s.phone), el("br"));
      if (s.email) box.append(link(`mailto:${s.email}`, s.email));
    }
    if (s.socials?.length) {
      const box = $("[data-socials]");
      box.replaceChildren();
      s.socials.forEach((so, i) => {
        if (i) box.append(el("br"));
        const a = link(so.url || "#", so.label || so.url);
        a.target = "_blank";
        a.rel = "noopener";
        box.append(a);
      });
    }
  }
}

function setLines(node, text) {
  if (!node) return;
  node.replaceChildren();
  text.split("\n").forEach((l, i) => {
    if (i) node.append(el("br"));
    node.append(document.createTextNode(l));
  });
}

function link(href, text) {
  const a = el("a", "", text);
  a.href = href;
  a.dataset.hover = "";
  return a;
}

function renderServices(list) {
  const track = $(".services__track");
  track.replaceChildren(...list.map((sv, i) => {
    const color = sv.color && sv.color !== "glass" ? ` card--${sv.color}` : "";
    const card = el("article", "card" + color);
    card.dataset.tilt = "";
    card.dataset.cursor = "Explore";
    card.append(el("div", "card__glow"));
    if (sv.media?.public_id) {
      const wrap = el("div", "card__media");
      const m = cldMedia(sv.media, { w: 800, h: 1000, alt: sv.title, sizes: "400px" });
      if (m) {
        wrap.append(m);
        card.append(wrap);
        card.classList.add("has-media");
      }
    }
    card.append(el("span", "card__num", pad(i)));
    const icon = el("div", "card__icon");
    icon.innerHTML = `<svg viewBox="0 0 64 64">${ICONS[sv.icon] || ICONS.tooth}</svg>`;
    card.append(icon, el("h3", "", sv.title), el("p", "", sv.description || ""), el("span", "card__cta", "Discover →"));
    return card;
  }));
}

function renderSteps(list) {
  const box = $(".process__steps");
  box.replaceChildren(...list.map((st, i) => {
    const d = el("div", "step");
    d.dataset.step = i;
    d.append(el("span", "step__num", pad(i)), el("h3", "", st.title), el("p", "", st.description || ""));
    return d;
  }));
}

function renderTestimonials(list) {
  const sec = $(".stories");
  if (!list.length) {
    sec.hidden = true;
    return;
  }
  const variants = ["", " quote--mint", " quote--dark"];
  $(".stories__grid").replaceChildren(...list.map((t, i) => {
    const f = el("figure", "quote" + variants[i % 3]);
    f.dataset.tilt = "";
    const bq = el("blockquote", "", `“${t.quote}”`);
    const cap = el("figcaption");
    let avatar;
    if (t.photo?.public_id) {
      avatar = el("img", "avatar");
      avatar.src = cldImage(t.photo, { w: 120, h: 120, gravity: "face" });
      avatar.alt = "";
      avatar.loading = "lazy";
    } else {
      avatar = el("span", "avatar", t.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase());
      avatar.style.setProperty("--h", (i * 100 + 160) % 360);
    }
    cap.append(avatar, document.createTextNode(t.name), el("small", "", t.treatment || ""));
    f.append(bq, cap);
    return f;
  }));
}

function renderGallery(list) {
  const sec = $(".gallery");
  const grid = $(".gallery__grid");
  grid.replaceChildren(...list.map((g) => {
    const f = el("figure", `gallery__item gallery__item--${g.size || "normal"}`);
    f.dataset.cursor = isVideo(g.media) ? "Play" : "View";
    const frame = el("div", "gallery__frame");
    const w = g.size === "wide" ? 1600 : 900;
    const m = cldMedia(g.media, { w, alt: g.title, sizes: g.size === "wide" ? "(max-width: 860px) 95vw, 66vw" : "(max-width: 860px) 95vw, 33vw" });
    if (m) frame.append(m);
    const cap = el("figcaption");
    cap.append(el("strong", "", g.title), el("span", "", g.caption || ""));
    f.append(frame, cap);
    return f;
  }));
  sec.hidden = false;
}
