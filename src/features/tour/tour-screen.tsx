import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { tourScenes, tourStops } from "./tour-stops";
import "./tour.css";

export function TourScreen({ stop = 0, fromSettings = false }: { stop?: number; fromSettings?: boolean }) {
  const current = tourStops[stop];
  const scene = tourScenes[current.scene];
  const last = stop === tourStops.length - 1;
  const destination = fromSettings ? "/me/profile" : "/explore";
  const suffix = fromSettings ? "?from=me" : "";
  const stopHref = (index: number) => index === 0 ? `/tour${suffix}` : `/tour/${tourStops[index].slug}${suffix}`;
  const sceneStyle = {
    "--tour-position": scene.position,
    "--tour-mobile-position": scene.mobilePosition,
  } as CSSProperties;
  const firstDot = Math.min(Math.max(stop - 1, 0), tourStops.length - 3);
  const chapters = [...new Set(tourStops.map(item => item.chapter))];

  return <main className="tour-screen" style={sceneStyle}>
    <Image key={scene.image} className="tour-image" src={scene.image} alt="" fill priority sizes="100vw" />
    <div className="tour-shade" aria-hidden="true" />
    <header className="tour-header">
      <Link className="tour-brand" href="/" aria-label="FUTO Life home">
        <Image src="/images/logo.webp" width={64} height={64} alt="" />
      </Link>
      <Link className="tour-skip" href={destination}>Skip tour  ↗</Link>
    </header>
    <section className="tour-card" aria-labelledby="tour-title">
      <h1 id="tour-title">{current.title}</h1>
      <p>{current.description}</p>
      <div className="tour-progress">
        <nav className="tour-dots" aria-label="Nearby tour stops">
          {tourStops.slice(firstDot, firstDot + 3).map((item, offset) => {
            const index = firstDot + offset;
            return <Link key={item.slug} href={stopHref(index)} aria-label={`Stop ${index + 1}: ${item.title}`}
              aria-current={index === stop ? "step" : undefined}><span /></Link>;
          })}
        </nav>
        <details className="tour-index">
          <summary>All stops · {stop + 1}/{tourStops.length}</summary>
          <nav aria-label="Full tour index">{chapters.map(chapter => <div key={chapter}>
            <h2>{chapter}</h2>
            {tourStops.map((item, index) => item.chapter === chapter && <Link key={item.slug} href={stopHref(index)}
              aria-current={index === stop ? "step" : undefined}>{index + 1}. {item.title}</Link>)}
          </div>)}</nav>
        </details>
      </div>
      {stop >= 3 && <div className="tour-page-links">
        <Link href={stopHref(stop - 1)}>← Previous</Link>
        {current.page && <Link href={current.page}>Open page ↗</Link>}
      </div>}
      <Link className="tour-next" href={last ? destination : stopHref(stop + 1)}>
        {last ? "Finish tour" : "Next stop"}  →
      </Link>
    </section>
  </main>;
}
