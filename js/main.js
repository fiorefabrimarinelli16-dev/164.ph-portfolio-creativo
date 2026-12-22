/* =========================================================
   main.js
   GSAP 3.13: ScrollTrigger, ScrollSmoother, SplitText

   Regole per la fluidità:
   - si animano solo trasformazioni e opacità
   - un solo ammorbidimento: quello dello scroll (scrub: true)
   - ogni foto ha larghezza e altezza nell'HTML, quindi la pagina
     non cambia lunghezza mentre si caricano le immagini
   ========================================================= */

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const DATA = window.PORTFOLIO || {};

/* ---------- 1. scroll morbido ---------- */
const smoother = reduce ? null : ScrollSmoother.create({
  wrapper: "#smooth-wrapper", content: "#smooth-content", smooth: 1, smoothTouch: false
});

/* ---------- 2. foto pronte prima di arrivarci ---------- */
const preloader = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    preloader.unobserve(e.target);
    e.target.loading = "eager";
    e.target.decode().catch(() => {});
  });
}, { rootMargin: "200% 100% 200% 100%" });
$$("main img").forEach((img) => preloader.observe(img));

/* ---------- 3. menu ---------- */
const root = document.documentElement;
const menu = $("#menu"), toggle = $(".topbar__toggle"), navImg = $(".nav__preview img");
const hoverable = window.matchMedia("(hover: hover)").matches;
const menuOpen = () => root.classList.contains("menu-open");

function setMenu(open) {
  if (open === menuOpen()) return;
  root.classList.toggle("menu-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  $(".topbar__word").textContent = open ? "Chiudi" : "Menu";
  if (smoother) smoother.paused(open); else root.style.overflow = open ? "hidden" : "";
  if (open && !reduce) gsap.fromTo($$(".nav__panel > *, .nav__direct", menu), { y: 34, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.03, delay: 0.22, clearProps: "transform,opacity" });
}
toggle.addEventListener("click", () => setMenu(!menuOpen()));

$$(".nav__panel > *", menu).forEach((a) => {
  const show = () => {
    const src = $("img", a).getAttribute("src");
    if (navImg.getAttribute("src") === src) return;
    navImg.src = src;
    if (!reduce) gsap.fromTo(navImg, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 0.45, ease: "power2.out", overwrite: true });
  };
  a.addEventListener("mouseenter", show);
  a.addEventListener("focus", show);
});

$$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
  const target = $(a.getAttribute("href"));
  if (!target) return;
  e.preventDefault();
  setMenu(false);
  if (smoother) smoother.scrollTo(target, true, "top top");
  else target.scrollIntoView();
}));

/* ---------- 4. apertura: l'asticella attraversa la pagina e scopre il salto ---------- */
if (!reduce) {
  gsap.set(".hero__text > *", { autoAlpha: 0 });
  gsap.set(".hero__photo", { clipPath: "inset(0 100% 0 0)" });
  const ready = Promise.all([document.fonts.ready, $(".hero__photo").decode().catch(() => {})]);
  Promise.race([ready, new Promise((r) => setTimeout(r, 2000))]).then(() => {
    gsap.timeline()
      .to(".hero__photo", { clipPath: "inset(0 0% 0 0)", duration: 1.7, ease: "power2.inOut", clearProps: "clipPath" })
      .fromTo(".hero__text > *", { y: 50 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: "power3.out", stagger: 0.1 }, 0.75);
  });
}

/* ---------- 5. titoli ---------- */
if (!reduce) {
  $$(".split").forEach((title) => {
    if (title.closest(".pin")) return; // nei capitoli fissi il titolo è già in vista
    SplitText.create(title, {
      type: "lines", mask: "lines", linesClass: "riga", autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, {
        yPercent: 100, duration: 1, ease: "power4.out", stagger: 0.08,
        scrollTrigger: { trigger: title, start: "top 88%", once: true }
      })
    });
  });
}

/* ---------- 6. capitoli a schermo fisso (desktop) ---------- */
const mm = gsap.matchMedia();
const pinned = (trigger, length, extra = {}) => ({
  trigger, start: "top top", end: "+=" + length + "%", pin: true, scrub: true, anticipatePin: 1, ...extra
});

/* cambia testo: il primo esce del tutto prima che entri il secondo */
function swapText(tl, from, to, at) {
  tl.to(from, { autoAlpha: 0, y: -18, duration: 0.12, ease: "power1.in" }, at)
    .fromTo(to, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.16, ease: "power1.out" }, at + 0.14);
}

mm.add("(min-width: 992px) and (prefers-reduced-motion: no-preference)", () => {
  root.classList.add("js");

  /* --- obiettivo --- */
  {
    const [textA, textB] = $$(".lens-state");
    const [photoA, photoB] = $$(".lens-photo");
    const cone = $(".cone__shape"), fl = $(".js-fl"), aovEl = $(".js-aov");
    const lens = { f: 24, apex: 330 };
    let lastF = 0;
    const draw = () => {
      const half = Math.atan(28.2 / (2 * lens.f)); // diagonale del sensore APS-C: 28,2 mm
      const dy = Math.tan(half) * (640 - lens.apex);
      cone.setAttribute("d", `M${lens.apex} 125L640 ${125 - dy}V${125 + dy}Z`);
      const f = Math.round(lens.f);
      if (f !== lastF) { lastF = f; fl.textContent = f + " mm"; aovEl.textContent = Math.round(half * 360 / Math.PI) + "°"; }
    };
    draw();
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: pinned(".pin-lens", 170) });
    tl.to(lens, { f: 70, duration: 0.8, onUpdate: draw }, 0)
      .to(photoA, { scale: 1.2, duration: 0.8 }, 0)
      .to(".lens--short", { x: 70, opacity: 0, duration: 0.18 }, 0.8)
      .fromTo(".lens--long", { x: 70, opacity: 0 }, { x: 0, opacity: 1, duration: 0.2 }, 0.96)
      .to(lens, { apex: 424, duration: 0.3, onUpdate: draw }, 0.82)
      .fromTo(photoB, { autoAlpha: 0, scale: 1.14 }, { autoAlpha: 1, duration: 0.24 }, 0.84)
      .to(photoB, { scale: 1, duration: 0.9 }, 0.84)
      .to(lens, { f: 200, duration: 0.7, onUpdate: draw }, 1.12)
      .to({}, { duration: 0.2 });
    swapText(tl, textA, textB, 0.82);
  }

  /* --- luce: foto, orologio e colore della pagina cambiano insieme --- */
  {
    const texts = $$(".light-state"), photos = $$(".light-photo");
    const clock = $(".js-clock");
    const MIN = [898, 938, 1002, 1093]; // 14:58, 15:38, 16:42, 18:13: orari di scatto
    const SKY = ["#e9eef4", "#a9b6cb", "#10153f", "#000000"];
    const INK = ["#000", "#000", "#fff", "#fff"];
    const time = { m: MIN[0] };
    let lastM = 0;
    const tick = () => {
      const m = Math.round(time.m);
      if (m === lastM) return;
      lastM = m;
      clock.textContent = Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
    };
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: pinned(".pin-light", 260) });
    [1, 2, 3].forEach((i) => {
      const at = i - 0.55;
      tl.to(time, { m: MIN[i], duration: 0.5, onUpdate: tick }, at)
        .fromTo(photos[i], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, at)
        .to(".light", { backgroundColor: SKY[i], duration: 0.3 }, at + 0.1)
        .to(".light", { color: INK[i], duration: 0.06 }, at + 0.2);
      swapText(tl, texts[i - 1], texts[i], at + 0.08);
    });
    tl.to({}, { duration: 0.35 });
  }

  /* --- impostazioni --- */
  {
    const texts = $$(".set-state"), photos = $$(".set-photo");
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: pinned(".pin-settings", 190) });
    [1, 2].forEach((i) => {
      const at = i - 0.55;
      tl.to(".dial__reel", { yPercent: -100 / 3 * i, duration: 0.45, ease: "power2.inOut", stagger: 0.04 }, at)
        .to(photos[i - 1], { autoAlpha: 0, duration: 0.18 }, at + 0.04)
        .fromTo(photos[i], { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: 0.24, ease: "power1.out" }, at + 0.2);
      swapText(tl, texts[i - 1], texts[i], at + 0.08);
    });
    tl.to({}, { duration: 0.35 });
  }

  /* --- sequenza: i fotogrammi salgono come il salto, poi uno resta --- */
  gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".sequence", start: "top bottom", end: "top 12%", scrub: true } })
    .from(".sequence figure", { yPercent: (i) => [18, 38, 58, 78][i], duration: 1 })
    .to(".sequence figure:not(.is-keep) img", { opacity: 0.32, duration: 0.3 }, 0.95);

  /* --- strisce orizzontali --- */
  $$("[data-strip]").forEach((strip) => {
    const track = $(".strip__track", strip);
    const distance = () => track.scrollWidth - window.innerWidth;
    gsap.to(track, {
      x: () => -distance(), ease: "none",
      scrollTrigger: { trigger: strip, start: "top top", end: () => "+=" + distance(), pin: true, scrub: true, anticipatePin: 1, invalidateOnRefresh: true }
    });
  });

  /* --- video: l'inquadratura cresce fino a riempire lo schermo --- */
  gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: pinned(".video__stage", 110) })
    .fromTo(".video__frame", { scale: 0.52 }, { scale: 1, duration: 1, ease: "power1.inOut" }, 0)
    .to(".video__title span:first-child", { yPercent: -60, autoAlpha: 0, duration: 0.3 }, 0.08)
    .to(".video__title span:last-child", { yPercent: 60, autoAlpha: 0, duration: 0.3 }, 0.08)
    .fromTo(".video__bar", { yPercent: 101 }, { yPercent: 0, duration: 0.16 }, 0.9)
    .to({}, { duration: 0.2 });

  /* --- profondità leggera tra le colonne --- */
  gsap.fromTo(".works__down", { y: 90 }, { y: -40, ease: "none", scrollTrigger: { trigger: ".works", start: "top bottom", end: "bottom top", scrub: true } });

  return () => root.classList.remove("js");
});

/* ---------- 7. confronto RAW / sviluppata ---------- */
const PAIRS = DATA.pairs || [];
const compare = $(".compare"), range = $(".compare__range");
const histo = $(".histo__path"), pairsBox = $(".pairs");
let pair = PAIRS[0];

function drawCompare() {
  const w = cmp.pos / 100;
  compare.style.setProperty("--pos", cmp.pos + "%");
  let d = "M0 80";
  for (let i = 0; i < 64; i++) d += `L${(i / 63 * 256).toFixed(1)} ${(80 - (pair.hRaw[i] * w + pair.hEdit[i] * (1 - w)) * 78).toFixed(1)}`;
  histo.setAttribute("d", d + "L256 80Z");
}
const cmp = { pos: 50 };
range.addEventListener("input", () => { gsap.killTweensOf(cmp); cmp.pos = +range.value; drawCompare(); });

PAIRS.forEach((p, i) => {
  const b = document.createElement("button");
  const im = document.createElement("img");
  im.src = p.edit; im.alt = ""; im.loading = "lazy"; im.width = p.w; im.height = p.h;
  b.type = "button";
  b.setAttribute("aria-label", `Confronta la foto ${i + 1} di ${PAIRS.length}`);
  b.append(im);
  b.addEventListener("click", async () => {
    const after = new Image(), before = new Image();
    after.src = p.edit; before.src = p.raw;
    await Promise.all([after.decode(), before.decode()]).catch(() => {}); // niente lampi: si cambia a foto pronte
    pair = p;
    $$("button", pairsBox).forEach((x) => x.classList.toggle("is-active", x === b));
    $(".compare__after").src = p.edit;
    $(".compare__before img").src = p.raw;
    compare.classList.toggle("is-wide", p.w > p.h);
    drawCompare();
  });
  if (p === pair) b.classList.add("is-active");
  pairsBox.append(b);
});
drawCompare();
if (!reduce) {
  gsap.timeline({ scrollTrigger: { trigger: compare, start: "top 55%", once: true }, onUpdate: () => { range.value = cmp.pos; drawCompare(); } })
    .to(cmp, { pos: 85, duration: 1, ease: "power2.inOut" })
    .to(cmp, { pos: 35, duration: 1.3, ease: "power2.inOut" });
}

/* ---------- 8. la foto si avvicina e segue appena il cursore ---------- */
function hoverZoom(frame) {
  if (!hoverable || reduce) return;
  const img = $("img", frame);
  let ix, iy;
  const move = (e) => {
    const box = frame.getBoundingClientRect();
    ix((0.5 - (e.clientX - box.left) / box.width) * 4); // resta dentro il margine dello zoom
    iy((0.5 - (e.clientY - box.top) / box.height) * 4);
  };
  frame.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    if (!ix) { // si prepara solo la prima volta che serve
      ix = gsap.quickTo(img, "xPercent", { duration: 0.9, ease: "power3.out" });
      iy = gsap.quickTo(img, "yPercent", { duration: 0.9, ease: "power3.out" });
    }
    frame.classList.add("is-hover");
    move(e);
    gsap.to(img, { scale: 1.05, duration: 0.9, ease: "power3.out", overwrite: "auto" });
  });
  frame.addEventListener("pointermove", (e) => { if (frame.classList.contains("is-hover")) move(e); });
  frame.addEventListener("pointerleave", () => {
    if (!ix) return;
    frame.classList.remove("is-hover");
    ix(0); iy(0);
    gsap.to(img, { scale: 1, duration: 0.7, ease: "power3.out", overwrite: "auto" });
  });
}
$$("main .frame").forEach(hoverZoom);

/* ---------- 9. galleria ---------- */
const TITLES = { atletica: "Allenamento di atletica", vienna: "Vienna", imola: "Imola Classic" };
const gal = $(".gallery"), galGrid = $(".gallery__grid"), galTitle = $(".gallery__title");
const lb = $(".lightbox"), lbCap = $(".lightbox figcaption");
const lbImg = document.createElement("img");
lbCap.before(lbImg);
let items = [], index = 0, opener = null, lastThumb = null;

function openGallery(key, from) {
  items = DATA[key] || [];
  if (!items.length) return;
  opener = from;
  galTitle.textContent = TITLES[key];
  $(".gallery__count").textContent = items.length + " fotografie";
  galGrid.replaceChildren(...items.map((it, i) => {
    const b = document.createElement("button");
    const im = document.createElement("img");
    b.type = "button"; b.className = "gallery__item";
    im.src = it.src; im.width = it.w; im.height = it.h; im.loading = "lazy"; im.decoding = "async";
    im.alt = `${TITLES[key]}, fotografia ${i + 1}`;
    b.append(im);
    hoverZoom(b);
    b.addEventListener("click", () => { lastThumb = b; lb.hidden = false; showPhoto(i); $(".lightbox__close").focus(); });
    return b;
  }));
  gal.hidden = false; gal.scrollTop = 0;
  if (smoother) smoother.paused(true); else document.documentElement.style.overflow = "hidden";
  $(".gallery__close").focus({ preventScroll: true });
  if (!reduce) gsap.fromTo(gal, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out", clearProps: "transform,opacity" });
}
function closeGallery() {
  gal.hidden = true; lb.hidden = true;
  if (smoother) smoother.paused(false); else document.documentElement.style.overflow = "";
  if (opener) opener.focus({ preventScroll: true });
}
/* un clic ingrandisce, il cursore sceglie il punto, un altro clic torna indietro */
const lbFig = $(".lightbox__fig");
function setZoom(on, e) {
  lbFig.classList.toggle("is-zoom", on);
  if (on) aimZoom(e);
  gsap.to(lbImg, { scale: on ? 2.4 : 1, duration: reduce ? 0 : 0.5, ease: "power3.out", overwrite: "auto" });
}
function aimZoom(e) {
  const f = lbFig.getBoundingClientRect(), w = lbImg.offsetWidth, h = lbImg.offsetHeight;
  const px = gsap.utils.clamp(0, 1, (e.clientX - f.left - (f.width - w) / 2) / w), py = gsap.utils.clamp(0, 1, (e.clientY - lbImg.offsetTop) / h);
  lbImg.style.transformOrigin = `${px * 100}% ${py * 100}%`;
}
let downX = 0;
lbImg.addEventListener("pointerdown", (e) => { downX = e.clientX; e.preventDefault(); });
lbImg.addEventListener("click", (e) => { if (Math.abs(e.clientX - downX) < 10) setZoom(!lbFig.classList.contains("is-zoom"), e); });
lbFig.addEventListener("pointermove", (e) => { if (lbFig.classList.contains("is-zoom")) aimZoom(e); });

function closePhoto() { lb.hidden = true; if (lastThumb) lastThumb.focus(); }
function showPhoto(i) {
  setZoom(false);
  index = (i + items.length) % items.length;
  const it = items[index];
  lbImg.src = it.src; lbImg.width = it.w; lbImg.height = it.h;
  lbImg.alt = `${galTitle.textContent}, fotografia ${index + 1}`;
  lbCap.textContent = `${index + 1} di ${items.length}. ${it.data}`;
  if (!reduce) gsap.fromTo(lbImg, { opacity: 0 }, { opacity: 1, duration: 0.3 });
  new Image().src = items[(index + 1) % items.length].src;
}
$$("[data-gallery]").forEach((b) => b.addEventListener("click", () => {
  const fromMenu = menu.contains(b);
  setMenu(false);
  openGallery(b.dataset.gallery, fromMenu ? toggle : b);
}));
$(".gallery__close").addEventListener("click", closeGallery);
$(".lightbox__close").addEventListener("click", closePhoto);
$(".lightbox__nav--prev").addEventListener("click", () => showPhoto(index - 1));
$(".lightbox__nav--next").addEventListener("click", () => showPhoto(index + 1));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuOpen()) { setMenu(false); toggle.focus(); return; }
  if (gal.hidden) return;
  if (e.key === "Escape") return lb.hidden ? closeGallery() : lbFig.classList.contains("is-zoom") ? setZoom(false) : closePhoto();
  if (e.key === "Tab") { // il fuoco resta dentro la finestra aperta
    const f = $$("button", lb.hidden ? gal : lb).filter((b) => b.offsetParent !== null || b.closest(".lightbox"));
    const edge = e.shiftKey ? f[0] : f[f.length - 1];
    if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
  }
  if (lb.hidden) return;
  if (e.key === "ArrowRight") showPhoto(index + 1);
  if (e.key === "ArrowLeft") showPhoto(index - 1);
});

/* trascinamento orizzontale, usato da foto singola e carosello */
function onSwipe(el, fn) {
  let x = null;
  el.addEventListener("pointerdown", (e) => { x = e.clientX; });
  window.addEventListener("pointerup", (e) => {
    if (x === null) return;
    const dx = e.clientX - x; x = null;
    if (Math.abs(dx) > 40) fn(dx < 0 ? 1 : -1);
  });
}
onSwipe(lbFig, (dir) => { if (!lbFig.classList.contains("is-zoom")) showPhoto(index + dir); });

/* ---------- 10. carosello ---------- */
{
  const root = $(".ig"), track = $(".ig__track", root), n = track.children.length;
  const prev = $(".ig__prev", root), next = $(".ig__next", root);
  let i = 0;
  const go = (k) => {
    i = gsap.utils.clamp(0, n - 1, k);
    gsap.to(track, { xPercent: -100 * i, duration: reduce ? 0 : 0.55, ease: "power3.out", overwrite: true });
    $(".ig__count", root).textContent = `${i + 1} di ${n}`;
    prev.disabled = i === 0; next.disabled = i === n - 1;
  };
  prev.addEventListener("click", () => go(i - 1));
  next.addEventListener("click", () => go(i + 1));
  root.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); });
  onSwipe($(".ig__viewport", root), (dir) => go(i + dir));
  go(0);
}

/* ---------- 11. video (contenuti in assets/dati/video.js) ---------- */
{
  const LIST = window.VIDEOS || [];
  const section = $("#video"), frame = $(".video__frame"), v = $("video", frame);
  const seek = $(".video__seek"), tabs = $(".video__tabs"), stage = $(".video__stage");
  const play = $('[data-do="play"]', frame), audio = $('[data-do="audio"]', frame), full = $('[data-do="full"]', frame);
  let current = null, loaded = null, byUser = false, inView = false;

  // alcuni server locali non permettono di saltare avanti in un video: in quel caso si scarica intero
  async function source(file) {
    try {
      const h = await fetch(file, { method: "HEAD" });
      if (h.ok && h.headers.get("accept-ranges") !== "bytes") return URL.createObjectURL(await (await fetch(file)).blob());
    } catch (e) { /* pagina aperta senza server */ }
    return file;
  }
  function load() {
    if (loaded && loaded.item === current) return loaded.ready;
    const item = current;
    const ready = source(item.file).then((src) => { if (item === current) v.src = src; });
    loaded = { item, ready };
    return ready;
  }
  async function start() { await load(); if (inView && !byUser && !reduce) v.play().catch(() => {}); }

  function choose(item) {
    current = item; byUser = false;
    v.removeAttribute("src"); v.poster = item.poster; v.setAttribute("aria-label", "Video: " + item.titolo);
    $(".video__name").textContent = item.titolo;
    $(".video__text").replaceChildren(...item.testo.map((t) => { const p = document.createElement("p"); p.textContent = t; return p; }));
    $$("button", tabs).forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === item.titolo)));
    if (inView) start();
  }
  function toStage() {
    const pin = ScrollTrigger.getAll().find((x) => x.trigger === stage && x.pin);
    if (smoother) smoother.scrollTo(pin ? pin.end - 2 : stage, true); else stage.scrollIntoView();
  }

  if (LIST.length) {
    if (LIST.length > 1) tabs.append(...LIST.map((it) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = it.titolo;
      b.addEventListener("click", () => { choose(it); toStage(); });
      return b;
    }));
    choose(LIST[0]);
    new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: "100% 0px" }).observe(section);
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; inView ? start() : v.pause(); }, { threshold: 0.2 }).observe(frame);
  }
  const toggle = () => { byUser = !v.paused; v.paused ? load().then(() => v.play().catch(() => {})) : v.pause(); };
  play.addEventListener("click", toggle);
  v.addEventListener("click", toggle);
  const state = () => { frame.classList.toggle("is-paused", v.paused); play.setAttribute("aria-label", v.paused ? "Riproduci" : "Metti in pausa"); };
  v.addEventListener("play", state); v.addEventListener("pause", state); state();
  v.addEventListener("timeupdate", () => {
    if (!v.duration) return;
    const p = v.currentTime / v.duration;
    seek.value = p * 1000; seek.style.setProperty("--p", p * 100 + "%");
  });
  seek.addEventListener("input", () => { if (v.duration) v.currentTime = seek.value / 1000 * v.duration; });
  audio.addEventListener("click", () => {
    v.muted = !v.muted;
    audio.setAttribute("aria-pressed", String(!v.muted));
    audio.textContent = v.muted ? "Attiva l’audio" : "Togli l’audio";
  });
  full.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (frame.requestFullscreen) frame.requestFullscreen();
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone
  });
}

document.fonts.ready.then(() => ScrollTrigger.refresh());
