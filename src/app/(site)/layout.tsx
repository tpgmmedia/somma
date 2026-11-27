import { Footer } from "@/components/site/footer";
import { MotionEngine } from "@/components/site/motion-engine";
import { Nav } from "@/components/site/nav";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>

      {/* One-time intro (first visit in a session) */}
      <div className="loader" aria-hidden="true">
        <div className="word">
          {"SOMMA".split("").map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </div>
        <div className="bar"><i /></div>
        <div className="count">000</div>
      </div>

      {/* Page-to-page transition */}
      <div className="curtain" aria-hidden="true"><b>SOMMA</b></div>

      <Nav />
      <main id="main">{children}</main>
      <Footer />
      <MotionEngine />
    </>
  );
}
