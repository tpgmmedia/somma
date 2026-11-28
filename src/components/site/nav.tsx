"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { getLenis } from "@/lib/motion/lenis";

// Desktop bar (Home is the logo).
const LINKS = [
  { href: "/about", label: "About" },
  { href: "/programmes", label: "Programmes" },
  { href: "/events", label: "Events" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

// Full-screen menu on smaller screens; programmes come from the database.
type MenuItem = { href: string; label: string; sub?: boolean };
const menuFor = (programmes: { slug: string; name: string }[]): MenuItem[] => [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/programmes", label: "Programmes" },
  ...programmes.map((p) => ({ href: `/programmes/${p.slug}`, label: p.name, sub: true })),
  { href: "/events", label: "Events" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
  { href: "/register", label: "Register" },
];

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

export function Nav({ programmes }: { programmes: { slug: string; name: string }[] }) {
  const pathname = usePathname();
  const MENU = menuFor(programmes);
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  // Solid background once scrolled; tuck away while scrolling down.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      nav.classList.toggle("scrolled", y > 40);
      nav.classList.toggle("hidden", y > lastY && y > 320 && !document.documentElement.classList.contains("menu-open"));
      lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Full-screen menu timeline.
  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const ctx = gsap.context(() => {
      tl.current = gsap
        .timeline({ paused: true, defaults: { ease: "expo.inOut" } })
        .set(menu, { visibility: "visible" })
        .to(menu, { clipPath: "inset(0 0 0% 0)", duration: 0.9 })
        .from(menu.querySelectorAll("li a"), { yPercent: 110, duration: 0.9, stagger: 0.06, ease: "expo.out" }, "-=0.45")
        .from(menu.querySelector(".menu-foot"), { autoAlpha: 0, y: 12, duration: 0.6 }, "-=0.6");
    }, menu);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.classList.toggle("menu-open", open);
    if (open) {
      getLenis()?.stop();
      tl.current?.timeScale(reduce ? 20 : 1).play();
    } else {
      getLenis()?.start();
      tl.current?.timeScale(reduce ? 20 : 1.6).reverse();
    }
  }, [open]);

  useEffect(() => {
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("somma:navigate", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("somma:navigate", close);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <header className="nav" ref={navRef}>
        <div className="wrap">
          <Link className="brand" href="/" aria-label="SOMMA home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/somma-mark.png" alt="" width={36} height={36} />
            <b>SOMMA</b>
            <span>Special Ops Ministry and Missions Academy</span>
          </Link>
          <nav className="nav-links" aria-label="Main">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} aria-current={isActive(pathname, l.href) ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
          <Link className="btn btn-primary nav-cta" href="/register" data-magnetic>
            Register
          </Link>
          <button
            type="button"
            className="menu-btn"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <i />
            <i />
          </button>
        </div>
      </header>

      <div className="menu" id="site-menu" ref={menuRef} inert={!open}>
        <ul>
          {MENU.map((l) => (
            <li key={l.href} className={"sub" in l && l.sub ? "sub" : undefined}>
              <Link href={l.href} aria-current={pathname === l.href ? "page" : undefined}>
                <span>{l.label}</span>
                <small className="ico" aria-hidden="true">north_east</small>
              </Link>
            </li>
          ))}
        </ul>
        <div className="menu-foot">God does not send the called, but the trained.</div>
      </div>
    </>
  );
}
