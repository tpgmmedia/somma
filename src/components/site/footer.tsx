import Link from "next/link";
import { SITE } from "@/lib/content";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <div>
            <p>{SITE.description}</p>
            <p className="mono" style={{ marginTop: 18, color: "var(--dim)" }}>{SITE.scripture}</p>
            {/* TODO: add the academy's contact email, phone and social links here. */}
          </div>
          <div>
            <h4>Programmes</h4>
            <ul>
              <li><Link href="/programmes/basic-ministry-school">Basic Ministry School</Link></li>
              <li><Link href="/programmes/school-of-apologetics">School of Apologetics</Link></li>
              <li><Link href="/register">Register</Link></li>
            </ul>
          </div>
          <div>
            <h4>Academy</h4>
            <ul>
              <li><Link href="/#mandate">Our mandate</Link></li>
              <li><Link href="/admin" prefetch={false}>Staff sign in</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-word" data-footer-word aria-hidden="true">
          {"SOMMA".split("").map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {SITE.name}</span>
          <span>{SITE.tagline}</span>
        </div>
      </div>
    </footer>
  );
}
