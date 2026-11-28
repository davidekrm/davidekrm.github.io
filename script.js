/* =========================================================
   davidekrm — interazioni del sito (nessuna dipendenza)
   Dati letti da:
     data/stats.js     -> window.DKRM_STATS
     data/videos.js    -> window.DKRM_VIDEOS
     data/featured.js  -> window.DKRM_FEATURED
     data/services.js  -> window.DKRM_SERVICES
   ========================================================= */
document.documentElement.classList.add("js");

const CHANNEL_URL = "https://www.youtube.com/@davidekrm";
const TIKTOK_URL = "https://www.tiktok.com/@davidekrm";
const EMAIL = "davidekrmcollab@gmail.com";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Gli embed YouTube richiedono http/https: da file:// i video si aprono su YouTube.
const canEmbed = location.protocol === "http:" || location.protocol === "https:";

/* ---------- utilità ---------- */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function svgIcon(id, className) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#${id}`);
  svg.append(use);
  return svg;
}

const rtf = new Intl.RelativeTimeFormat("it", { numeric: "auto" });
const dateFmt = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric" });
const shortDateFmt = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short" });
const decimalFmt = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 });

const daysAgo = (iso) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

function formatDate(iso) {
  if (!iso) return "";
  const d = daysAgo(iso);
  if (d < 1) return "oggi";
  if (d < 7) return rtf.format(-d, "day");
  if (d < 30) return rtf.format(-Math.floor(d / 7), "week");
  if (d < 365) return rtf.format(-Math.floor(d / 30), "month");
  return dateFmt.format(new Date(iso));
}

/** 2590 -> { num: 2.6, text: "2,6", suffix: "K" } */
function compact(n) {
  if (n >= 1e6) return { num: n / 1e6, decimals: n < 1e7 ? 1 : 0, suffix: "M" };
  if (n >= 1e4) return { num: n / 1e3, decimals: 0, suffix: "K" };
  if (n >= 1e3) return { num: n / 1e3, decimals: 1, suffix: "K" };
  return { num: n, decimals: 0, suffix: "" };
}
function compactText(n) {
  const c = compact(n);
  return `${new Intl.NumberFormat("it-IT", { maximumFractionDigits: c.decimals }).format(c.num)}${c.suffix}`;
}

const formatViews = (n) => (n == null ? "" : `${compactText(n)} visualizzazion${n === 1 ? "e" : "i"}`);

function formatDuration(sec) {
  if (!sec && sec !== 0) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = String(sec % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/* ---------- menu, header, navigazione attiva ---------- */

const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("site-nav");

function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("is-open", open);
  toggle.querySelector(".sr-only").textContent = open ? "Chiudi il menu" : "Apri il menu";
}
toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

const header = document.querySelector(".site-header");
const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

if ("IntersectionObserver" in window) {
  const links = new Map([...nav.querySelectorAll('ul a[href^="#"]')].map((a) => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.classList.remove("is-active"));
      links.get(entry.target.id)?.classList.add("is-active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
}

/* ---------- comparsa allo scroll ---------- */

const revealer = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" })
  : null;

function reveal(nodes) {
  [...nodes].forEach((node, i) => {
    node.classList.add("reveal");
    node.style.transitionDelay = `${(i % 4) * 80}ms`;
    revealer ? revealer.observe(node) : node.classList.add("is-visible");
  });
}

/* ---------- player YouTube leggero ---------- */

// Al primo passaggio del mouse "scaldiamo" le connessioni, così il player parte più in fretta.
let warmed = false;
function warmConnections() {
  if (warmed || !canEmbed) return;
  warmed = true;
  ["https://www.youtube-nocookie.com", "https://www.google.com", "https://i.ytimg.com"].forEach((href) => {
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = href;
    document.head.append(link);
  });
}

function playInline(wrapper, media, item) {
  if (wrapper.classList.contains("is-playing")) return;
  wrapper.classList.add("is-playing", "is-loading");
  const iframe = document.createElement("iframe");
  iframe.src = `https://www.youtube-nocookie.com/embed/${item.id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`;
  iframe.title = item.title;
  iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.addEventListener("load", () => {
    iframe.classList.add("is-ready");
    wrapper.classList.remove("is-loading");
  }, { once: true });
  media.querySelectorAll("img, .vcard-play, .vcard-badge, .vcard-duration, .hm-label, .hm-caption").forEach((n) => n.remove());
  media.removeAttribute("href");
  media.append(iframe);
}

function bindPlayer(wrapper, media, item) {
  media.addEventListener("pointerenter", warmConnections, { once: true });
  if (!canEmbed) return; // da file:// il link apre YouTube in una nuova scheda
  media.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    playInline(wrapper, media, item);
  });
}

function thumb(id, quality, alt = "") {
  const img = el("img", "is-pending");
  img.alt = alt;
  img.decoding = "async";
  img.src = `https://i.ytimg.com/vi/${id}/${quality}.jpg`;
  img.addEventListener("load", () => {
    // maxresdefault inesistente = immagine grigia 120x90: si passa alla versione standard
    if (quality === "maxresdefault" && img.naturalWidth <= 120) {
      img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
      return;
    }
    img.classList.remove("is-pending");
  });
  img.addEventListener("error", () => {
    if (!img.src.includes("hqdefault")) img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    else img.classList.remove("is-pending");
  });
  return img;
}

function mediaLink(item) {
  const a = el("a", "vcard-media");
  a.href = item.url;
  a.target = "_blank";
  a.rel = "noopener";
  a.setAttribute("aria-label", `Guarda: ${item.title}`);
  return a;
}

function metaRow(item) {
  const meta = el("p", "vcard-meta");
  [formatDate(item.published), formatViews(item.views)].filter(Boolean).forEach((t) => meta.append(el("span", null, t)));
  return meta;
}

/* ---------- dati ---------- */

// Titoli più puliti sul sito: via gli hashtag (su YouTube restano).
const cleanTitle = (t = "") => t.replace(/(^|\s)#[\p{L}\p{N}_]+/gu, "").replace(/\s{2,}/g, " ").replace(/[\s|·-]+$/, "").trim() || t;

const VIDEOS = window.DKRM_VIDEOS || { videos: [], shorts: [] };
const videos = Array.isArray(VIDEOS.videos) ? VIDEOS.videos.map((v) => ({ ...v, title: cleanTitle(v.title), type: "video" })) : [];
const shorts = Array.isArray(VIDEOS.shorts) ? VIDEOS.shorts.map((v) => ({ ...v, title: cleanTitle(v.title), type: "short" })) : [];
if (!window.DKRM_VIDEOS) console.info("[davidekrm] data/videos.js non trovato: esegui `npm run videos`.");

/* ---------- hero: ultimo video + ultimo short ---------- */

(function heroMedia() {
  const box = document.querySelector("[data-hero-media]");
  if (!box || !videos.length) return;

  function heroCard(item, cls, label, quality) {
    const card = mediaLink(item);
    card.className = `hm-card ${cls}`;
    card.append(thumb(item.id, quality), el("span", "vcard-play"), el("span", "hm-label", label), el("span", "hm-caption", item.title));
    bindPlayer(card, card, item);
    return card;
  }

  const nodes = [heroCard(videos[0], "hm-main", "Ultimo video", "maxresdefault")];
  if (shorts.length) nodes.push(heroCard(shorts[0], "hm-short", "Short", "hqdefault"));
  const sticker = el("span", "hm-sticker", "davidekrm");
  sticker.setAttribute("aria-hidden", "true");
  box.replaceChildren(...nodes, sticker);

  // leggero effetto profondità seguendo il mouse (solo desktop)
  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    const hero = document.querySelector(".hero");
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      box.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      box.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    hero.addEventListener("pointerleave", () => { box.style.setProperty("--mx", 0); box.style.setProperty("--my", 0); });
  }
})();

/* ---------- numeri ---------- */

(function stats() {
  const box = document.querySelector("[data-stats]");
  const data = window.DKRM_STATS;
  if (!box || !data) return;

  const yt = data.youtube || {};
  const tt = data.tiktok || {};
  const noteFor = (src) => {
    if (!src.updatedAt) return "";
    const d = shortDateFmt.format(new Date(src.updatedAt));
    return src.source === "api" ? `Aggiornato il ${d}` : `Dato al ${d}`;
  };

  const tiles = [];
  if (yt.subscribers != null) tiles.push({ value: yt.subscribers, label: "Iscritti YouTube", icon: "i-yt", note: noteFor(yt) });
  if (yt.videoCount != null) tiles.push({ value: yt.videoCount, label: "Video pubblicati", icon: "i-yt", note: noteFor(yt) });
  if (yt.viewCount != null) tiles.push({ value: yt.viewCount, label: "Visualizzazioni totali", icon: "i-yt", note: noteFor(yt) });
  if (tt.followers != null) tiles.push({ value: tt.followers, label: "Follower TikTok", icon: "i-tt", note: noteFor(tt) });
  else tiles.push({ cta: true, label: "Clip e curiosità ogni settimana", icon: "i-tt" });

  box.style.setProperty("--cols", Math.min(tiles.length, 4));

  tiles.slice(0, 4).forEach((t) => {
    const tile = el(t.cta ? "a" : "div", `stat${t.cta ? " stat--cta" : ""}`);
    const value = el("span", "stat-value");
    if (t.cta) {
      tile.href = TIKTOK_URL;
      tile.target = "_blank";
      tile.rel = "noopener";
      value.append("Seguimi su TikTok", el("span", null, "→"));
    } else {
      const c = compact(t.value);
      value.dataset.target = c.num;
      value.dataset.decimals = c.decimals;
      value.dataset.suffix = c.suffix;
      value.setAttribute("aria-label", compactText(t.value));
      value.textContent = reduceMotion ? compactText(t.value) : "0";
    }
    const label = el("span", "stat-label");
    label.append(svgIcon(t.icon), t.label);
    tile.append(value, label);
    if (t.note) tile.append(el("span", "stat-note", t.note));
    box.append(tile);
  });

  // conteggio animato quando i numeri entrano nello schermo
  function countUp(node) {
    const target = Number(node.dataset.target);
    const decimals = Number(node.dataset.decimals);
    const fmt = new Intl.NumberFormat("it-IT", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    const start = performance.now();
    const dur = 1400;
    (function frame(now) {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      node.textContent = fmt.format(target * eased);
      if (node.dataset.suffix) node.append(el("small", null, node.dataset.suffix));
      if (p < 1) requestAnimationFrame(frame);
    })(start);
  }

  const values = box.querySelectorAll(".stat-value[data-target]");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    values.forEach((v) => { v.textContent = v.getAttribute("aria-label"); });
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { countUp(entry.target); io.unobserve(entry.target); }
    });
  }, { threshold: 0.6 });
  values.forEach((v) => io.observe(v));
})();

/* ---------- in evidenza ---------- */

(function featured() {
  const box = document.querySelector("[data-featured]");
  if (!box) return;
  const cfg = window.DKRM_FEATURED || { mode: "auto", items: [] };
  const all = [...videos, ...shorts];
  const byId = new Map(all.map((v) => [v.id, v]));

  let picks = [];
  if (cfg.mode === "manual" && Array.isArray(cfg.items) && cfg.items.length) {
    picks = cfg.items.slice(0, 3).map((it) => {
      const known = byId.get(it.id) || {};
      const type = it.type || known.type || "video";
      return {
        ...known,
        id: it.id,
        type,
        title: it.title || known.title || "Guarda su YouTube",
        url: known.url || (type === "short" ? `https://www.youtube.com/shorts/${it.id}` : `https://www.youtube.com/watch?v=${it.id}`),
        label: it.label || "In evidenza",
      };
    });
  } else {
    // automatico: il video lungo più visto in apertura (formato orizzontale), poi i due contenuti più visti
    const byViews = (a, b) => (b.views || 0) - (a.views || 0);
    const topVideo = [...videos].sort(byViews)[0];
    const rest = all.filter((v) => v !== topVideo).sort(byViews).slice(0, topVideo ? 2 : 3);
    let shortLabelUsed = false;
    picks = [topVideo, ...rest].filter(Boolean).map((v, i) => {
      let label = "Tra i più visti";
      if (i === 0 && v.type === "video") label = "Il video più visto";
      else if (v.type === "short" && !shortLabelUsed) { label = "Lo short più visto"; shortLabelUsed = true; }
      return { ...v, label, rank: i + 1 };
    });
  }

  if (!picks.length) {
    document.getElementById("evidenza").hidden = true;
    return;
  }

  picks.forEach((item, i) => {
    const isShort = item.type === "short";
    const card = el("article", `feat-card vcard${isShort ? " feat-card--short" : ""}`);
    const media = mediaLink(item);
    if (isShort) {
      const bg = thumb(item.id, "hqdefault");
      bg.classList.add("feat-blur");
      const fg = thumb(item.id, "hqdefault");
      fg.classList.add("feat-vertical");
      media.append(bg, fg);
    } else {
      media.append(thumb(item.id, i === 0 ? "maxresdefault" : "hqdefault"));
    }
    if (item.duration) media.append(el("span", "vcard-duration", formatDuration(item.duration)));
    media.append(el("span", "vcard-play"));

    const shade = el("span", "vcard-shade");
    const body = el("div", "vcard-body");
    body.append(el("h3", "vcard-title", item.title), metaRow(item));

    card.append(media, shade, el("span", "feat-label", isShort ? `${item.label} · Short` : item.label), body);
    if (item.rank) {
      const rank = el("span", "feat-rank", String(item.rank).padStart(2, "0"));
      rank.setAttribute("aria-hidden", "true");
      card.append(rank);
    }
    bindPlayer(card, media, item);
    box.append(card);
  });
  reveal(box.children);
})();

/* ---------- video e short ---------- */

(function videoSection() {
  const section = document.getElementById("video");
  if (!section) return;

  const INITIAL = { videos: 6, shorts: 6 }; // quanti mostrarne prima di "Mostra altri"
  const NEW_DAYS = 7;                       // badge "Nuovo" per le uscite degli ultimi N giorni
  const lists = { videos, shorts };

  function card(item, type, index) {
    const isShort = type === "shorts";
    const node = el("article", `vcard${isShort ? " vcard--short" : ""}`);
    if (index >= INITIAL[type]) node.hidden = true;

    const media = mediaLink(item);
    const img = thumb(item.id, "hqdefault");
    img.loading = index < 3 ? "eager" : "lazy";
    media.append(img, el("span", "vcard-play"));

    if (item.published && daysAgo(item.published) < NEW_DAYS) media.append(el("span", "vcard-badge vcard-badge--new", "Nuovo"));
    else if (isShort) media.append(el("span", "vcard-badge", "Short"));
    if (item.duration) media.append(el("span", "vcard-duration", formatDuration(item.duration)));
    if (isShort) media.append(el("span", "vcard-shade"));

    const body = el("div", "vcard-body");
    const title = el("h3", "vcard-title");
    if (isShort) title.textContent = item.title;
    else {
      const link = el("a", null, item.title);
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener";
      title.append(link);
    }
    body.append(title, metaRow(item));

    if (isShort) media.append(body);
    node.append(media);
    if (!isShort) node.append(body);
    bindPlayer(node, media, item);
    return node;
  }

  function render(type) {
    const box = section.querySelector(`[data-list="${type}"]`);
    const items = lists[type];
    const count = section.querySelector(`[data-count="${type}"]`);
    if (count) count.textContent = items.length ? String(items.length) : "";
    box.replaceChildren();

    if (!items.length) {
      const empty = el("div", "video-empty");
      empty.append(el("p", null, type === "shorts" ? "Gli Short più recenti li trovi sul canale." : "Gli ultimi video li trovi sul canale."));
      const btn = el("a", "btn btn-ghost", "Apri YouTube ↗");
      btn.href = `${CHANNEL_URL}/${type === "shorts" ? "shorts" : "videos"}`;
      btn.target = "_blank";
      btn.rel = "noopener";
      empty.append(btn);
      box.append(empty);
      return;
    }
    items.forEach((item, i) => box.append(card(item, type, i)));
  }
  render("videos");
  render("shorts");

  const updated = document.getElementById("videos-updated");
  if (VIDEOS.updatedAt) updated.textContent = `Aggiornato ${formatDate(VIDEOS.updatedAt)}`;

  const moreBtn = document.getElementById("videos-more");
  const allLink = document.getElementById("videos-all");
  const tabs = [...section.querySelectorAll('[role="tab"]')];
  const indicator = section.querySelector(".tab-indicator");
  let active = "videos";

  function syncFooter() {
    moreBtn.hidden = !section.querySelector(`[data-list="${active}"] .vcard[hidden]`) || window.matchMedia("(max-width: 560px)").matches && active === "shorts";
    allLink.href = `${CHANNEL_URL}/${active === "shorts" ? "shorts" : "videos"}`;
  }
  function moveIndicator() {
    const sel = tabs.find((t) => t.getAttribute("aria-selected") === "true");
    if (!sel || !indicator) return;
    indicator.style.width = `${sel.offsetWidth}px`;
    indicator.style.transform = `translateX(${sel.offsetLeft}px)`;
  }

  moreBtn.addEventListener("click", () => {
    const hidden = section.querySelectorAll(`[data-list="${active}"] .vcard[hidden]`);
    hidden.forEach((c) => (c.hidden = false));
    reveal(hidden);
    syncFooter();
  });

  function selectTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    active = tab.id === "tab-short" ? "shorts" : "videos";
    if (focus) tab.focus();
    moveIndicator();
    syncFooter();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      selectTab(tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length], true);
    });
  });

  if (location.hash === "#short" || location.hash === "#shorts") selectTab(tabs[1]);
  syncFooter();
  moveIndicator();
  window.addEventListener("resize", () => { moveIndicator(); syncFooter(); });
  document.fonts?.ready.then(moveIndicator);
})();

/* ---------- servizi ---------- */

(function services() {
  const box = document.querySelector("[data-services]");
  const list = window.DKRM_SERVICES;
  if (!box || !Array.isArray(list) || !list.length) return;

  list.forEach((s, i) => {
    const card = el("article", `service${s.featured ? " service--featured" : ""}`);

    const top = el("div", "service-top");
    top.append(el("span", "service-num", String(i + 1).padStart(2, "0")));
    if (s.featured) top.append(el("span", "service-flag", "Il mio format"));

    const ul = el("ul", "service-list");
    (s.includes || []).forEach((x) => ul.append(el("li", null, x)));

    const meta = el("dl", "service-meta");
    [["Per chi", s.idealFor], ["Prezzo", s.price], ["Tempi", s.delivery]].forEach(([k, v]) => {
      if (!v) return;
      const row = el("div");
      row.append(el("dt", null, k), el("dd", null, v));
      meta.append(row);
    });

    const body = [
      "Ciao Davide,",
      "",
      `mi interessa: ${s.title}.`,
      "",
      "Chi sono / progetto:",
      "Piattaforma e formato:",
      "Tempistiche:",
      "Budget indicativo:",
      "",
      "Grazie!",
    ].join("\n");
    const mail = el("a", `btn ${s.featured ? "btn-accent" : "btn-ghost"}`, "Richiedi un preventivo →");
    mail.href = `mailto:${EMAIL}?subject=${encodeURIComponent(s.subject || `Richiesta — ${s.title}`)}&body=${encodeURIComponent(body)}`;

    const actions = el("div", "service-actions");
    actions.append(mail);

    card.append(top, el("h3", null, s.title), el("p", "service-pitch", s.pitch), ul, meta, actions);

    // alone che segue il mouse
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--x", `${e.clientX - r.left}px`);
      card.style.setProperty("--y", `${e.clientY - r.top}px`);
    });
    box.append(card);
  });
  reveal(box.children);
})();

/* ---------- copia indirizzo email ---------- */

(function copyEmail() {
  const toast = el("div", "toast");
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.append(toast);
  let timer;

  function showToast(text) {
    toast.replaceChildren(svgIcon("i-check"), text);
    toast.classList.add("is-visible");
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = el("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    }
  }

  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    const label = btn.querySelector("[data-copy-label]");
    const original = label?.textContent;
    btn.addEventListener("click", async () => {
      const ok = await copy(btn.dataset.copyEmail);
      showToast(ok ? `${btn.dataset.copyEmail} copiato` : "Copia non riuscita: seleziona l'indirizzo a mano");
      if (ok && label) {
        label.textContent = "Copiato!";
        btn.classList.add("is-copied");
        setTimeout(() => { label.textContent = original; btn.classList.remove("is-copied"); }, 2000);
      }
    });
  });
})();

/* ---------- avvio ---------- */

reveal(document.querySelectorAll(".reveal"));
document.getElementById("year").textContent = new Date().getFullYear();
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("is-loaded")));
