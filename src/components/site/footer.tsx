import Link from "next/link";
import { SITE } from "@/lib/content";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top footer-top-4">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="footer-mark" src="/brand/somma-mark.png" alt="SOMMA logo" width={56} height={56} />
            <p>{SITE.description}</p>
            <p className="mono" style={{ marginTop: 18, color: "var(--dim)" }}>{SITE.scripture}</p>
          </div>
          <div>
            <h4>Programmes</h4>
            <ul>
              <li><Link href="/programmes">All programmes</Link></li>
              <li><Link href="/programmes/basic-ministry-school">Basic Ministry School</Link></li>
              <li><Link href="/programmes/school-of-apologetics">School of Apologetics</Link></li>
              <li><Link href="/programmes/young-ministers-training-school">Young Ministers Training School</Link></li>
              <li><Link href="/register">Register</Link></li>
            </ul>
          </div>
          <div>
            <h4>Academy</h4>
            <ul>
              <li><Link href="/about">About</Link></li>
              <li><Link href="/events">Events</Link></li>
              <li><Link href="/faq">FAQ</Link></li>
              <li><Link href="/contact">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h4>Get in touch</h4>
            <ul>
              <li><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
              <li><a href={`mailto:${SITE.admissionsEmail}`}>{SITE.admissionsEmail}</a></li>
              <li><Link href="/privacy">Privacy</Link></li>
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
