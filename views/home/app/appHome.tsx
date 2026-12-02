import cn from "classnames";
import dayjs from "dayjs";
import Image from "next/image";
import Link from "next/link";
import { ReactNode, useRef, useState } from "react";
import { AiOutlineCalendar } from "react-icons/ai";
import LocalTime from "../../../components/localTime";
import usePlayerState from "../../../hooks/usePlayerState";
import useSchedule from "../../../hooks/useSchedule";
import { useGlobalStore } from "../../../hooks/useStore";
import Pause from "../../../icons/pause";
import Play from "../../../icons/play";
import loaders from "../../../lib/loaders";
import {
  ArticleInterface,
  PastShowSchema,
  ScheduleShow,
} from "../../../types/shared";

const CH1 = "https://streaming.radio.co/s3699c5e49/listen";
const CH2 = "https://s4.radio.co/s8ce53d687/listen";

const SERIF = "font-serif text-[20px] leading-[22px]";

function IconButton({
  onClick,
  label,
  children,
  className,
}: {
  onClick?: () => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cn(
        "flex h-10 w-10 items-center justify-center bg-[var(--rw-fg)] text-[color:var(--rw-bg)]",
        className
      )}
    >
      {children}
    </button>
  );
}

function Schedule({ shows }: { shows: ScheduleShow[] }) {
  const groups = shows.reduce<Record<string, ScheduleShow[]>>((acc, show) => {
    const key = dayjs(show.date).format("YYYY-MM-DD");
    (acc[key] ||= []).push(show);
    return acc;
  }, {});

  return (
    <div className="grid gap-y-4 pt-4">
      {Object.entries(groups).map(([key, items]) => (
        <div key={key}>
          <p className="mb-1 opacity-70">{dayLabel(items[0].date)}</p>
          <ul>
            {items.map((show) => (
              <NextUpRow key={show.slug} show={show} />
            ))}
          </ul>
        </div>
      ))}
      <p>
        <Link href="/schedule" className="underline underline-offset-4">
          Full schedule
        </Link>
      </p>
    </div>
  );
}

const liveImage = (src?: string) =>
  src ? `${src}?w=1000&h=563&q=75&fm=jpg&fit=fill&f=faces` : undefined;

/** Solid inverted label block, as on the app's Live screen. */
function Label({ children }: { children: ReactNode }) {
  return (
    <div className="bg-[var(--rw-fg)] p-1 pt-[6px] font-serif text-[20px] leading-[22px] text-[color:var(--rw-bg)]">
      {children}
    </div>
  );
}

function LiveHero() {
  const { scheduleData, isLoading, error } = useSchedule();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const source = useRef<HTMLSourceElement>(null);
  const { isPlaying, play, play2, pause } = usePlayerState({
    audioRef: audio,
    sourceRef: source,
    url: CH1,
    urlCh2: CH2,
  });

  const ch1 = scheduleData?.ch1;
  const ch2 = scheduleData?.ch2;
  const ch1Online = ch1?.status === "online";
  const ch2Online = ch2?.status === "online" && !!ch2?.liveNow?.title;
  const nextUp = ch1?.nextUp ?? [];
  const playing1 = isPlaying === 1;
  const both = ch1Online && ch2Online;

  return (
    <section className="mt-4 px-3 md:px-8">
      {isLoading && !error ? (
        <div
          role="status"
          className="aspect-video w-full max-w-[560px] animate-pulse bg-[var(--rw-fg)]/20"
        >
          <span className="sr-only">Loading</span>
        </div>
      ) : error ? (
        <p className="opacity-60">
          Unable to load live schedule. Please try again later.
        </p>
      ) : (
        <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
          {/* Live: image + square buttons + stacked label blocks, as in the app */}
          <div>
            <div className="relative aspect-video w-full overflow-hidden bg-[var(--rw-fg)]/20">
              {ch1Online && ch1.liveNow.artwork && (
                <button
                  onClick={playing1 ? pause : play}
                  aria-label={
                    playing1
                      ? `Pause ${ch1.liveNow.title}`
                      : `Play ${ch1.liveNow.title}`
                  }
                  className="absolute inset-0 block h-full w-full"
                >
                  <img
                    src={liveImage(ch1.liveNow.artwork)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              )}
              {ch1Online && (
                <div className="absolute bottom-0 right-0 flex">
                  <IconButton
                    onClick={playing1 ? pause : play}
                    label={playing1 ? "Pause" : "Play"}
                  >
                    <span className="block h-6 w-6">
                      {playing1 ? <Pause /> : <Play />}
                    </span>
                  </IconButton>
                  {nextUp.length > 0 && (
                    <IconButton
                      onClick={() => setScheduleOpen((v) => !v)}
                      label="Schedule"
                      className="border-l border-[color:var(--rw-bg)]"
                    >
                      <AiOutlineCalendar size={28} aria-hidden />
                    </IconButton>
                  )}
                </div>
              )}
            </div>

            <div className="mt-px flex flex-col gap-px">
              <Label>
                {ch1Online ? (both ? "Live on 1" : "Live now") : "Off air"}
              </Label>
              {ch1Online &&
                (ch1.liveNow.slug ? (
                  <Link href={`/radio/${ch1.liveNow.slug}`} className="block">
                    <Label>{ch1.liveNow.title}</Label>
                  </Link>
                ) : (
                  <Label>{ch1.liveNow.title}</Label>
                ))}

              {ch2Online && (
                <div className="mt-2 flex items-stretch gap-px">
                  <IconButton
                    onClick={isPlaying === 2 ? pause : play2}
                    label={
                      isPlaying === 2 ? "Pause Channel 2" : "Play Channel 2"
                    }
                    className="!h-auto min-h-10"
                  >
                    <span className="block h-5 w-5">
                      {isPlaying === 2 ? <Pause /> : <Play />}
                    </span>
                  </IconButton>
                  <div className="flex-1">
                    <Label>Live on 2 · {ch2.liveNow.title}</Label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Next up: a teaser; the full schedule is click to view */}
          {nextUp.length > 0 && (
            <div className="flex min-w-0 flex-col lg:justify-end">
              <Label>Next up</Label>
              <ul>
                <NextUpRow show={nextUp[0]} />
              </ul>
              <button
                onClick={() => setScheduleOpen((v) => !v)}
                aria-expanded={scheduleOpen}
                aria-controls="rw-schedule"
                className="mt-3 flex items-center gap-2 self-start border border-[color:var(--rw-fg)] px-2.5 pt-[6px] pb-[4px] font-serif text-[16px] leading-[18px] hover:bg-[var(--rw-fg)] hover:text-[color:var(--rw-bg)]"
              >
                {scheduleOpen ? "Hide schedule" : "View schedule"}
                <span
                  aria-hidden
                  className={cn(
                    "inline-block text-[18px] leading-none transition-transform duration-200",
                    scheduleOpen && "rotate-45"
                  )}
                >
                  +
                </span>
              </button>
              {scheduleOpen && (
                <div id="rw-schedule">
                  <Schedule shows={nextUp} />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <audio hidden id="refuge-live-player" preload="none" ref={audio}>
        <source ref={source} type="audio/mpeg" />
      </audio>
    </section>
  );
}

function dayLabel(date: string) {
  const d = dayjs(date);
  if (d.isSame(dayjs(), "day")) return "Today";
  if (d.isSame(dayjs().add(1, "day"), "day")) return "Tomorrow";
  return d.format("dddd D MMM");
}

function NextUpRow({ show }: { show: ScheduleShow }) {
  const [name, artist] = show.title.split(" — ").map((s) => s.trim());
  const now = dayjs();
  const live =
    now.isAfter(dayjs(show.date)) && now.isBefore(dayjs(show.dateEnd));

  return (
    <li>
      <Link
        href={`/radio/${show.slug}`}
        className="flex border-b border-[color:var(--rw-fg)] pt-1"
      >
        <span className="flex-1 pr-3">
          <LocalTime dateTime={show.date} />
        </span>
        <span className="flex-[5]">
          <span className="block">{name}</span>
          {artist && <span className="block">{artist}</span>}
        </span>
        <span className="flex w-6 items-center justify-center" aria-hidden>
          {live && (
            <span className="h-3 w-3 animate-pulse rounded-full bg-[var(--rw-fg)]" />
          )}
        </span>
        {live && <span className="sr-only">Live now</span>}
      </Link>
    </li>
  );
}

function SectionHeader({
  title,
  href,
  cta,
}: {
  title: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 border-b border-[color:var(--rw-fg)] pb-2">
      <h2 className="font-serif text-[32px] leading-[1] sm:text-[40px]">
        {title}
      </h2>
      <Link
        href={href}
        className="group flex items-center gap-1.5 whitespace-nowrap pb-0.5 hover:underline underline-offset-4"
      >
        {cta}
        <span
          aria-hidden
          className="transition-transform group-hover:translate-x-0.5"
        >
          →
        </span>
      </Link>
    </div>
  );
}

function GenreTag({ name }: { name: string }) {
  return (
    <Link
      href={`/radio?genre=${encodeURIComponent(name)}#shows`}
      className={cn(
        "block font-serif text-[15px] leading-none rounded-full border border-[color:var(--rw-fg)] px-2.5 pt-[7px] pb-[5px] whitespace-nowrap hover:bg-[var(--rw-fg)] hover:text-[color:var(--rw-bg)] transition-colors"
      )}
    >
      {name}
    </Link>
  );
}

function ShowCard({
  show,
  priority,
}: {
  show: PastShowSchema;
  priority?: boolean;
}) {
  const showUrlSet = useGlobalStore((state) => state.showUrlSet);
  const playing = useGlobalStore(
    (state) => state.showUrl === show.mixcloudLink
  );

  return (
    <article>
      <div className="relative aspect-video overflow-hidden bg-[var(--rw-fg)]/20">
        <Link href={`/radio/${show.slug}`} prefetch={false}>
          <Image
            src={show.coverImage}
            loader={loaders.contentful}
            width={590}
            height={332}
            alt={show.title}
            priority={priority}
            className="h-full w-full object-cover"
          />
        </Link>
        <div className="absolute bottom-0 right-0 flex">
          <IconButton
            label={`Play '${show.title}'`}
            onClick={() =>
              showUrlSet(
                show.mixcloudLink,
                show.coverImage,
                `/radio/${show.slug}`,
                show.title
              )
            }
          >
            <span className="block h-6 w-6">
              {playing ? <Pause /> : <Play />}
            </span>
          </IconButton>
        </div>
      </div>

      <time
        dateTime={show.date}
        className="inline-block bg-[var(--rw-fg)] px-2 pt-[5px] pb-[3px] text-[15px] leading-[15px] text-[color:var(--rw-bg)]"
      >
        {dayjs(show.date.replace("Z", "")).format("DD MMM YYYY")}
      </time>
      <Link
        href={`/radio/${show.slug}`}
        prefetch={false}
        className="block border-b border-[color:var(--rw-fg)] pb-2 pt-1.5"
      >
        {show.title}
      </Link>

      {show.genres.length > 0 && (
        <ul className="mt-2.5 flex flex-wrap gap-1.5">
          {show.genres.slice(0, 3).map((genre) => (
            <li key={genre}>
              <GenreTag name={genre} />
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

function FeaturedShows({ shows }: { shows: PastShowSchema[] }) {
  return (
    <section className="mt-16 px-3 md:px-8">
      <div>
        <SectionHeader title="Featured shows" href="/radio" cta="All shows" />
        <ul className="grid grid-cols-1 gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {shows.map((show, idx) => (
            <li key={show.id ?? show.slug}>
              <ShowCard show={show} priority={idx < 4} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ArticleCard({
  article,
  priority,
}: {
  article: ArticleInterface;
  priority?: boolean;
}) {
  return (
    <article>
      <Link href={`/news/${article.slug}`} className="block">
        <div className="relative aspect-[16/10] overflow-hidden bg-[var(--rw-fg)]/20">
          <Image
            src={article.coverImage.url}
            loader={loaders.contentful}
            width={590}
            height={369}
            alt={article.coverImage.description || article.title}
            priority={priority}
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-0 left-0 bg-[var(--rw-fg)] px-2 pt-1 pb-0.5 text-[color:var(--rw-bg)]">
            {article.articleType}
          </span>
        </div>
        <time
          dateTime={article.date}
          className="inline-block bg-[var(--rw-fg)] px-2 pt-[5px] pb-[3px] text-[15px] leading-[15px] text-[color:var(--rw-bg)]"
        >
          {dayjs(article.date.replace("Z", "")).format("DD MMM YYYY")}
        </time>
        <h3 className="border-b border-[color:var(--rw-fg)] pb-2 pt-1.5 font-sans font-medium text-[17px] leading-[19px] text-left">
          {article.title}
        </h3>
        {article.subtitle && (
          <p className="mt-1 opacity-80">{article.subtitle}</p>
        )}
      </Link>
    </article>
  );
}

function News({
  featured,
  latest,
}: {
  featured: ArticleInterface[];
  latest: ArticleInterface[];
}) {
  const featuredIds = new Set(featured.map((a) => a.slug));
  const rest = latest.filter((a) => !featuredIds.has(a.slug));

  return (
    <section className="mt-16 px-3 md:px-8">
      <div>
        <SectionHeader title="News" href="/news" cta="All news" />

        {featured.length > 0 && (
          <ul className="grid grid-cols-1 gap-x-3 gap-y-8 md:grid-cols-3">
            {featured.map((article, idx) => (
              <li key={article.slug}>
                <ArticleCard article={article} priority={idx === 0} />
              </li>
            ))}
          </ul>
        )}

        {rest.length > 0 && (
          <ul className="mt-8 grid grid-cols-1 gap-x-3 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {rest.map((article) => (
              <li key={article.slug}>
                <ArticleCard article={article} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function SupporterBanner() {
  return (
    <section className="mt-6 px-3 md:px-8">
      <div>
        <Link
          href="/support"
          className="group flex items-center justify-between gap-4 border border-[color:var(--rw-fg)] px-3 pt-2 pb-1.5 transition-colors hover:bg-[var(--rw-fg)] hover:text-[color:var(--rw-bg)]"
        >
          <span>
            <span className="font-serif text-[20px]">Become a supporter</span>
            <span className="ml-3 hidden opacity-70 sm:inline">
              Help keep Refuge independent
            </span>
          </span>
          <span
            aria-hidden
            className="transition-transform group-hover:translate-x-0.5"
          >
            →
          </span>
        </Link>
      </div>
    </section>
  );
}

export default function AppHome({
  featuredShows,
  featuredArticles,
  latestArticles,
  showSupporter,
}: {
  featuredShows: PastShowSchema[];
  featuredArticles: ArticleInterface[];
  latestArticles: ArticleInterface[];
  showSupporter: boolean;
}) {
  return (
    <>
      <LiveHero />
      {showSupporter && <SupporterBanner />}
      <FeaturedShows shows={featuredShows} />
      <News featured={featuredArticles} latest={latestArticles} />
    </>
  );
}
