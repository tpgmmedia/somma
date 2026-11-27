"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { getLenis, setLenis } from "@/lib/motion/lenis";
import type { Topo } from "@/lib/motion/topo";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Drives every animation on the public site from data attributes in the
 * markup, so pages stay server components:
 *   data-hero, data-hero-fade   hero intro          data-lines      line-mask reveal
 *   data-fade, data-stagger     fade ups            data-count      count-up numbers
 *   data-scrub (+ data-pin)     words light on scroll
 *   data-squads, data-programs, data-bento, data-cta, data-stack,
 *   data-focus, data-subjects, data-footer-word, data-hpan, data-marquee,
 *   data-magnetic, .program (tilt)
 * Everything sits behind prefers-reduced-motion: no-preference.
 */

const $ = <T extends Element = HTMLElement>(s: string, c: ParentNode = document) => c.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, c: ParentNode = document) => Array.from(c.querySelectorAll<T>(s));
const navH = () => $(".nav")?.offsetHeight ?? 72;
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = () => window.matchMedia("(pointer: fine)").matches;

function fontsReady(): Promise<void> {
  const ready = document.fonts?.ready ?? Promise.resolve();
  return Promise.race([ready.then(() => undefined), new Promise<void>((r) => setTimeout(r, 2500))]);
}

function splitWords(el: HTMLElement): HTMLElement[] {
  if (el.dataset.split === "done") return $$(".w", el);
  const walk = (node: Node, hl: boolean) => {
    Array.from(node.childNodes).forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        (n.textContent ?? "").split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) return void frag.append(document.createTextNode(part));
          const sp = document.createElement("span");
          sp.className = hl ? "w hl" : "w";
          sp.textContent = part;
          frag.append(sp);
        });
        n.parentNode?.replaceChild(frag, n);
      } else if (n.nodeType === Node.ELEMENT_NODE) {
        walk(n, hl || (n as Element).classList.contains("hl"));
      }
    });
  };
  walk(el, false);
  el.dataset.split = "done";
  return $$(".w", el);
}

/* ------------------------------------------------------------ hero intro */
function heroIntro() {
  const hero = $("[data-hero]");
  if (!hero) return;
  const h1 = $("h1", hero);
  const fades = $$("[data-hero-fade]", hero);
  const map = $<HTMLCanvasElement>(".hero-map", hero) as (HTMLCanvasElement & { __topo?: Topo }) | null;
  gsap.set([h1, ...fades].filter(Boolean), { visibility: "visible" });
  if (reduceMotion() || !h1) return;
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  if (map) tl.from(map, { autoAlpha: 0, scale: 1.06, duration: 2.4, ease: "power2.out" }, 0);
  const sp = SplitText.create(h1, { type: "lines", mask: "lines", linesClass: "split-line" });
  tl.from(sp.lines, { yPercent: 115, duration: 1.5, stagger: 0.11 }, 0.05);
  if (fades.length) tl.from(fades, { y: 28, autoAlpha: 0, duration: 1.2, stagger: 0.08 }, 0.4);
  const route = map?.__topo?.route;
  if (route) {
    route.p = 0;
    tl.to(route, { p: 1, duration: 2.8, ease: "power2.inOut" }, 0.6);
  }
}

/* --------------------------------------------------------- scroll motion */
function scrollMotion(): gsap.MatchMedia {
  const mm = gsap.matchMedia();

  mm.add(
    { motion: "(prefers-reduced-motion: no-preference)", desktop: "(min-width: 900px)" },
    (ctx) => {
      const { motion, desktop } = ctx.conditions as { motion: boolean; desktop: boolean };
      if (!motion) {
        $$("[data-scrub]").forEach((el) => splitWords(el));
        $$("[data-squads] .stamp").forEach((s) => gsap.set(s, { autoAlpha: 1, rotate: 4 }));
        return;
      }

      $$("[data-hero]").forEach((hero) => {
        const st = { trigger: hero, start: "top top", end: "bottom top", scrub: true };
        const inner = $(".hero-inner", hero);
        const map = $(".hero-map", hero);
        if (inner) gsap.to(inner, { yPercent: -12, autoAlpha: 0.1, ease: "none", scrollTrigger: st });
        if (map) gsap.to(map, { yPercent: 16, scale: 1.08, ease: "none", scrollTrigger: { ...st } });
      });

      $$("[data-lines]").forEach((el) => {
        SplitText.create(el, {
          type: "lines",
          mask: "lines",
          linesClass: "split-line",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, { yPercent: 115, duration: 1.3, ease: "expo.out", stagger: 0.09, scrollTrigger: { trigger: el, start: "top 88%", once: true } }),
        });
      });

      $$("[data-fade]").forEach((el) => gsap.from(el, { y: 44, autoAlpha: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } }));
      $$("[data-stagger]").forEach((el) => gsap.from(el.children, { y: 50, autoAlpha: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: el, start: "top 86%", once: true } }));

      $$("[data-count]").forEach((el) => {
        const end = Number(el.dataset.count);
        const o = { v: 0 };
        el.textContent = "0";
        gsap.to(o, { v: end, duration: 1.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 95%", once: true }, onUpdate: () => { el.textContent = String(Math.round(o.v)); } });
      });

      $$("[data-scrub]").forEach((el) => {
        const words = splitWords(el);
        const section = el.closest<HTMLElement>("[data-pin]");
        gsap.set(words, { opacity: 0.13 });
        const vars = { opacity: 1, stagger: 0.08, ease: "none" };
        if (section && desktop) gsap.to(words, { ...vars, scrollTrigger: { trigger: section, start: "center center", end: "+=130%", scrub: 0.6, pin: true } });
        else gsap.to(words, { ...vars, scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 42%", scrub: 0.6 } });
      });

      $$("[data-squads]").forEach((sec) => {
        const general = $(".squad.general", sec), special = $(".squad.special", sec), stamp = $(".stamp", sec);
        if (!general || !special) return;
        if (desktop) {
          gsap
            .timeline({ scrollTrigger: { trigger: sec, start: "center center", end: "+=110%", scrub: 0.7, pin: true } })
            .to(general, { flexGrow: 0.5, opacity: 0.4, duration: 1 }, 0)
            .to(special, { flexGrow: 1.5, duration: 1 }, 0)
            .fromTo(stamp, { scale: 2.4, autoAlpha: 0, rotate: -14 }, { scale: 1, autoAlpha: 1, rotate: 4, duration: 0.35, ease: "back.out(2.2)" }, 0.62);
        } else {
          gsap.from([general, special], { y: 60, autoAlpha: 0, duration: 1.1, ease: "expo.out", stagger: 0.12, scrollTrigger: { trigger: sec, start: "top 80%", once: true } });
          gsap.fromTo(stamp, { scale: 2.4, autoAlpha: 0, rotate: -14 }, { scale: 1, autoAlpha: 1, rotate: 4, duration: 0.6, ease: "back.out(2.2)", scrollTrigger: { trigger: special, start: "top 60%", once: true } });
        }
      });

      $$("[data-programs]").forEach((el) =>
        gsap.from(el.children, { y: 120, rotationX: 10, autoAlpha: 0, duration: 1.4, ease: "expo.out", stagger: 0.14, transformOrigin: "50% 100%", scrollTrigger: { trigger: el, start: "top 85%", once: true } }),
      );
      $$("[data-bento]").forEach((el) =>
        gsap.from(el.children, { y: 70, scale: 0.96, autoAlpha: 0, duration: 1.2, ease: "expo.out", stagger: 0.09, scrollTrigger: { trigger: el, start: "top 85%", once: true } }),
      );

      $$("[data-cta]").forEach((box) => {
        gsap.fromTo(box, { clipPath: "inset(14% 12% 14% 12% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 28px)", ease: "none", scrollTrigger: { trigger: box, start: "top 98%", end: "top 35%", scrub: true } });
        const word = $(".bg-word", box);
        if (word) gsap.fromTo(word, { xPercent: 12 }, { xPercent: -6, ease: "none", scrollTrigger: { trigger: box, start: "top bottom", end: "bottom top", scrub: true } });
      });

      $$("[data-stack]").forEach((wrap) => {
        const cards = $$(".stack-card", wrap);
        cards.forEach((card, i) => {
          if (i === cards.length - 1) return;
          gsap.to(card, { scale: 0.9, filter: "brightness(0.5)", ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: () => `top ${navH() + 24 + (i + 1) * 18}px`, scrub: true } });
        });
      });

      $$("[data-focus] .focus-row").forEach((row) => {
        const b = $("b", row);
        if (b) gsap.from(b, { xPercent: -14, autoAlpha: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: row, start: "top 90%", once: true } });
      });
      $$("[data-subjects]").forEach((el) =>
        gsap.from(el.children, { y: 40, rotation: () => gsap.utils.random(-8, 8), autoAlpha: 0, duration: 1, ease: "back.out(1.6)", stagger: { each: 0.05, from: "random" }, scrollTrigger: { trigger: el, start: "top 85%", once: true } }),
      );
      $$("[data-footer-word]").forEach((el) =>
        gsap.from(el.children, { yPercent: 100, duration: 1.4, ease: "expo.out", stagger: 0.07, scrollTrigger: { trigger: el, start: "top 98%", once: true } }),
      );

      $$("[data-hpan]").forEach((sec) => {
        const track = $(".hpan-track", sec);
        if (!track) return;
        const bar = $(".hpan-progress .rail i", sec), idx = $(".hpan-progress .idx", sec);
        const modules = $$(".module:not(.end)", track);
        if (desktop) {
          const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
          const pan = gsap.to(track, {
            x: () => -dist(),
            ease: "none",
            scrollTrigger: {
              trigger: sec,
              start: "top top",
              end: () => `+=${dist()}`,
              pin: true,
              scrub: 0.8,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                if (bar) bar.style.transform = `scaleX(${self.progress})`;
                if (idx) idx.textContent = String(Math.min(modules.length, 1 + Math.floor(self.progress * modules.length))).padStart(2, "0");
              },
            },
          });
          $$(".module .num", track).forEach((num) =>
            gsap.from(num, { xPercent: 40, ease: "none", scrollTrigger: { trigger: num.closest(".module"), containerAnimation: pan, start: "left right", end: "right left", scrub: true } }),
          );
        } else {
          $$(".module", track).forEach((m) => gsap.from(m, { y: 60, autoAlpha: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: m, start: "top 88%", once: true } }));
        }
      });
    },
  );
  return mm;
}

/* ---------------------------------------------------- pointer effects */
function pointerFx(signal: AbortSignal) {
  if (!finePointer() || reduceMotion()) return;
  $$("[data-magnetic]").forEach((el) => {
    const xTo = gsap.quickTo(el, "x", { duration: 0.7, ease: "elastic.out(1, 0.45)" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.7, ease: "elastic.out(1, 0.45)" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.35);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.45);
    }, { signal });
    el.addEventListener("pointerleave", () => { xTo(0); yTo(0); }, { signal });
  });
  $$(".program").forEach((card) => {
    const rx = gsap.quickTo(card, "rotationX", { duration: 0.8, ease: "power3" });
    const ry = gsap.quickTo(card, "rotationY", { duration: 0.8, ease: "power3" });
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      ry((px - 0.5) * 7);
      rx(-(py - 0.5) * 7);
      card.style.setProperty("--mx", `${px * 100}%`);
      card.style.setProperty("--my", `${py * 100}%`);
    }, { signal });
    card.addEventListener("pointerleave", () => { rx(0); ry(0); }, { signal });
  });
}

/* ----------------------------------------- marquee that reacts to scroll */
function marquees(): () => void {
  const tickers: Array<(time: number, dt: number) => void> = [];
  if (reduceMotion()) return () => {};
  $$("[data-marquee]").forEach((m) => {
    const track = $(".marquee-track", m);
    if (!track) return;
    let x = 0, dir = -1, boost = 0, skew = 0, lastY = window.scrollY;
    const skewTo = gsap.quickSetter(track, "skewX", "deg") as (v: number) => void;
    const tick = (_t: number, dt: number) => {
      const y = window.scrollY, dy = y - lastY;
      lastY = y;
      if (dy) {
        dir = dy > 0 ? -1 : 1;
        boost = Math.min(Math.abs(dy) * 0.02, 0.9);
        skew = gsap.utils.clamp(-7, 7, dy * 0.3);
      }
      const half = track.scrollWidth / 2;
      if (!half) return;
      x = gsap.utils.wrap(-half, 0, x + dir * (0.07 + boost) * dt);
      track.style.transform = `translate3d(${x}px,0,0)`;
      skewTo(skew);
      boost *= 0.93;
      skew *= 0.88;
    };
    gsap.ticker.add(tick);
    tickers.push(tick);
  });
  return () => tickers.forEach((t) => gsap.ticker.remove(t));
}

/* ==================================================================== */
export function MotionEngine() {
  const pathname = usePathname();
  const router = useRouter();
  const firstRun = useRef(true);
  const covered = useRef(false);

  /* Smooth scroll + link handling: once for the life of the site layout */
  useEffect(() => {
    (window as Window & { __sommaReady?: boolean }).__sommaReady = true;
    const reduce = reduceMotion();
    let lenis: Lenis | null = null;
    let tick: ((t: number) => void) | null = null;
    if (!reduce) {
      lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      tick = (t: number) => lenis?.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      setLenis(lenis);
    }

    const curtain = $(".curtain");
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.dataset.noTransition !== undefined) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;

      if (url.pathname === window.location.pathname) {
        const target = url.hash ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
        if (!url.hash || target) {
          e.preventDefault();
          window.dispatchEvent(new Event("somma:navigate"));
          if (target) (getLenis() ? getLenis()!.scrollTo(target, { offset: -navH() + 1, duration: 1.4 }) : target.scrollIntoView());
          else (getLenis() ? getLenis()!.scrollTo(0, { duration: 1.2 }) : window.scrollTo(0, 0));
        }
        return;
      }
      if (/^\/(admin|sign-in|sign-up)/.test(url.pathname)) return;

      e.preventDefault();
      window.dispatchEvent(new Event("somma:navigate"));
      const go = () => router.push(url.pathname + url.search + url.hash);
      if (reduce || !curtain) return go();
      gsap.fromTo(curtain, { yPercent: 100 }, { yPercent: 0, duration: 0.75, ease: "expo.inOut", onComplete: () => { covered.current = true; go(); } });
    };
    document.addEventListener("click", onClick, true);

    return () => {
      document.removeEventListener("click", onClick, true);
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      setLenis(null);
    };
  }, [router]);

  /* Per page: intro, scroll scenes, pointer effects */
  useEffect(() => {
    let cancelled = false;
    const ac = new AbortController();
    let mm: gsap.MatchMedia | null = null;
    let heroCtx: gsap.Context | null = null;
    let loaderTl: gsap.core.Timeline | null = null;
    let stopMarquee: () => void = () => {};
    const root = document.documentElement;
    const curtain = $(".curtain");

    if (!firstRun.current && !window.location.hash) {
      window.scrollTo(0, 0);
      getLenis()?.scrollTo(0, { immediate: true, force: true });
    }

    const startHero = () => { if (!cancelled) heroCtx = gsap.context(heroIntro); };

    const uncover = (done: () => void) => {
      if (covered.current && curtain) {
        covered.current = false;
        gsap.to(curtain, { yPercent: -100, duration: 0.9, ease: "expo.inOut", delay: 0.05, onComplete: () => { gsap.set(curtain, { yPercent: 100 }); } });
        gsap.delayedCall(0.45, done);
      } else done();
    };

    const runLoader = (done: () => void) => {
      const L = $(".loader");
      if (!L || !root.classList.contains("intro") || reduceMotion()) {
        root.classList.remove("intro");
        return done();
      }
      try { sessionStorage.setItem("somma-seen", "1"); } catch { /* storage blocked */ }
      const spans = $$(".word span", L), count = $(".count", L), bar = $(".bar i", L), o = { v: 0 };
      getLenis()?.stop();
      gsap.set(spans, { yPercent: 105 });
      loaderTl = gsap
        .timeline({ onComplete: () => { root.classList.remove("intro"); gsap.set(L, { clearProps: "all" }); getLenis()?.start(); } })
        .to(o, { v: 100, duration: 1.5, ease: "power2.inOut", onUpdate: () => { if (count) count.textContent = String(Math.round(o.v)).padStart(3, "0"); } }, 0)
        .to(bar, { scaleX: 1, duration: 1.5, ease: "power2.inOut" }, 0)
        .to(spans, { yPercent: 0, duration: 1, stagger: 0.07, ease: "expo.out" }, 0.1)
        .to(spans, { yPercent: -105, duration: 0.6, stagger: 0.04, ease: "expo.in" }, 1.55)
        .to(L, { yPercent: -100, duration: 1, ease: "expo.inOut" }, 1.95)
        .add(done, 2.25);
    };

    fontsReady().then(() => {
      if (cancelled) return;
      mm = scrollMotion();
      pointerFx(ac.signal);
      stopMarquee = marquees();
      if (firstRun.current) {
        firstRun.current = false;
        runLoader(startHero);
      } else {
        uncover(startHero);
      }
      ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      ac.abort();
      // If the intro was cut short (React StrictMode remount), let the next run replay it.
      const interrupted = loaderTl ? loaderTl.progress() < 1 : false;
      loaderTl?.kill();
      if (interrupted) firstRun.current = true;
      heroCtx?.revert();
      mm?.revert();
      stopMarquee();
    };
  }, [pathname]);

  return null;
}
