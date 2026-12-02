"use client";

import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";

const VIDEOS = [
  {
    id: "post",
    tab: "Post a job",
    who: "For agents",
    title: "Tell us the route and the cargo. That is the whole job.",
    body: "Watch a job go up in about 30 seconds, from the first port to a posted request.",
    src: "/marketing/video-post.webm",
    poster: "/marketing/poster-post.png",
  },
  {
    id: "compare",
    tab: "Compare quotes",
    who: "For agents",
    title: "Every quote on one screen, in the same shape.",
    body: "See what each forwarder covers, spot what is missing, and award the one you trust.",
    src: "/marketing/video-compare.webm",
    poster: "/marketing/poster-compare.png",
  },
  {
    id: "quote",
    tab: "Quote fast",
    who: "For forwarders",
    title: "Your rate card does the typing.",
    body: "Open a job on your lane and the quote is already filled in. Check it, send it, done.",
    src: "/marketing/video-quote.webm",
    poster: "/marketing/poster-quote.png",
  },
] as const;

/** A phone-shaped frame around a screen recording. */
function Phone({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[2.2rem] border-[5px] border-[#1d2f4d] bg-[#1d2f4d] shadow-[0_28px_50px_-26px_rgba(70,45,10,0.55)] ${className}`}>
      {children}
    </div>
  );
}

/**
 * The hero video: the comparison recording, muted and looping. It starts only once the page has loaded, and not at all
 * for people on a data-saver connection or who prefer reduced motion (they see the still).
 */
export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = () => setArmed(true);
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);
  return (
    <Phone className="mx-auto w-[min(250px,70vw)]">
      <video
        ref={ref}
        className="block h-auto w-full bg-[#0b2f57]"
        poster="/marketing/poster-compare.png"
        src={armed ? "/marketing/video-compare.webm" : undefined}
        autoPlay
        muted
        loop
        playsInline
        preload="none"
        aria-label="A screen recording of comparing two quotes on CargoTribe"
      />
    </Phone>
  );
}

/** Three recordings of the real portal, side by side. Tap one and it plays where it is. */
export function VideoDemos() {
  const [playing, setPlaying] = useState<string | null>(null);
  const refs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    for (const [id, el] of Object.entries(refs.current)) {
      if (!el) continue;
      if (id === playing) {
        el.load();
        void el.play().catch(() => {});
      } else {
        el.pause();
      }
    }
  }, [playing]);

  return (
    <div className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-8 sm:overflow-visible sm:px-0 sm:pb-0">
      {VIDEOS.map((v) => {
        const on = playing === v.id;
        return (
          <figure key={v.id} className="w-[74vw] shrink-0 snap-center sm:w-auto">
            <div className="relative mx-auto w-full max-w-[270px]">
              <Phone>
                <video
                  ref={(el) => {
                    refs.current[v.id] = el;
                  }}
                  className="block h-auto w-full bg-[#1d2f4d]"
                  poster={v.poster}
                  src={on ? v.src : undefined}
                  muted
                  playsInline
                  controls={on}
                  preload="none"
                  onEnded={() => setPlaying(null)}
                  aria-label={`Screen recording: ${v.tab}`}
                />
              </Phone>
              {!on ? (
                <button
                  onClick={() => setPlaying(v.id)}
                  className="absolute inset-0 m-auto grid h-16 w-16 place-items-center rounded-full bg-[#ffb454] text-[#0b2f57] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.5)] transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#3cb9fc]"
                  aria-label={`Play: ${v.tab}`}
                >
                  <Play className="ml-1 h-7 w-7 fill-current" aria-hidden />
                </button>
              ) : null}
            </div>
            <figcaption className="mx-auto mt-5 max-w-[270px]">
              <p className="text-sm font-bold text-[#c2620f]">{v.who}</p>
              <p className="mt-1 text-lg font-extrabold leading-snug">{v.title}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-[#5a6f86]">{v.body}</p>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
