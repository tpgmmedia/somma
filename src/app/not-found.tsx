import Link from "next/link";
import { TopoCanvas } from "@/components/site/topo-canvas";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="notfound">
      <TopoCanvas variant="hero" seed={404} className="hero-map" />
      <div className="notfound-inner">
        <span className="brand-mark">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/somma-mark.png" alt="" width={40} height={40} />
          SOMMA
        </span>
        <div className="big" aria-hidden="true">404</div>
        <h1>No route on this map</h1>
        <p>The page you were looking for has moved or never existed.</p>
        <div className="hero-actions" style={{ justifyContent: "center" }}>
          <Link className="btn btn-primary btn-lg" href="/">
            Back to home <span className="ico" aria-hidden="true">arrow_forward</span>
          </Link>
          <Link className="btn btn-ghost btn-lg" href="/programmes">
            Programmes
          </Link>
        </div>
      </div>
    </main>
  );
}
