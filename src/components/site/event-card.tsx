import Link from "next/link";
import { TopoCanvas } from "@/components/site/topo-canvas";
import { formatEventDate } from "@/lib/events";
import { formatMoney } from "@/lib/money";
import { mediaUrl } from "@/lib/storage";

type CardEvent = {
  slug: string;
  title: string;
  tagline: string;
  startsAt: Date;
  endsAt: Date | null;
  timezone: string;
  location: string;
  coverImage: string | null;
  feeKobo: number;
  currency: string;
};

export function EventCard({ e, past = false }: { e: CardEvent; past?: boolean }) {
  const { dateText, timeText } = formatEventDate(e.startsAt, e.endsAt, e.timezone);
  const img = mediaUrl(e.coverImage);
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: e.timezone, day: "2-digit" }).format(e.startsAt);
  const mon = new Intl.DateTimeFormat("en-GB", { timeZone: e.timezone, month: "short" }).format(e.startsAt).toUpperCase();

  return (
    <article className={`event-card${past ? " past" : ""}`}>
      <div className="event-card-art">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" loading="lazy" />
        ) : (
          <TopoCanvas variant="amber" seed={e.slug.length * 7} />
        )}
        <div className="event-date" aria-hidden="true">
          <b>{day}</b>
          <span>{mon}</span>
        </div>
      </div>
      <div className="event-card-body">
        <h3>{e.title}</h3>
        {e.tagline && <p>{e.tagline}</p>}
        <ul className="chips">
          <li>{dateText}</li>
          <li>{timeText}</li>
          <li>{e.location}</li>
          <li>{e.feeKobo > 0 ? formatMoney(e.feeKobo, e.currency) : "Free"}</li>
        </ul>
        <span className="program-link">
          {past ? "See event" : "Details and registration"} <span className="ico" aria-hidden="true">arrow_forward</span>
        </span>
      </div>
      <Link className="cover" href={`/events/${e.slug}`} aria-label={`${e.title}: details`} />
    </article>
  );
}
