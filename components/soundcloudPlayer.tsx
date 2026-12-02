import { useRef, useState, useEffect } from "react";
import Hls from "hls.js";
import { AiOutlineLoading3Quarters, AiOutlineClose } from "react-icons/ai";
import * as Slider from "@radix-ui/react-slider";
import Image from "next/image";
import Link from "next/link";
import Pause from "../icons/pause";
import Play from "../icons/play";
import Soundcloud from "../icons/soundcloud";
import loaders from "../lib/loaders";
import { useGlobalStore } from "../hooks/useStore";

type StreamData = {
  id: number;
  streamUrl: string;
  waveform: string;
};

export default function SoundCloudPlayer({
  url,
  title,
  image,
  leaving,
  showPageUrl,
}: {
  url: string;
  title?: string;
  image?: string;
  leaving?: boolean;
  showPageUrl?: string;
}) {
  const showUrlClear = useGlobalStore((state) => state.showUrlClear);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [visible, setVisible] = useState(false);

  // Trigger enter transition after mount
  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  // Set browser/OS media session metadata so the image appears in the system player
  useEffect(() => {
    if (!("mediaSession" in navigator) || !image) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: title ?? "Refuge Worldwide",
      artwork: [
        {
          src: `${image}?w=384&h=384&fit=fill&f=faces`,
          sizes: "384x384",
          type: "image/jpeg",
        },
        {
          src: `${image}?w=512&h=512&fit=fill&f=faces`,
          sizes: "512x512",
          type: "image/jpeg",
        },
      ],
    });
  }, [image, title]);

  const [data, setData] = useState<StreamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const hasStarted = useRef(false);
  const [buffering, setBuffering] = useState(false);
  const bufferingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setLoading(true);
    setData(null);
    setError(null);
    setProgress(0);
    setCurrentTime(0);
    setDuration(0);
    hasStarted.current = false;

    fetch(`/api/soundcloud-resolve?url=${encodeURIComponent(url)}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: StreamData) => {
        setData(json);
      })
      .catch((err) => {
        console.error("[SoundCloudPlayer]", err);
        setError(err.message);
        setLoading(false);
      });
  }, [url]);

  useEffect(() => {
    if (!data?.streamUrl || !audioRef.current) return;
    const audio = audioRef.current;

    if (data.streamUrl.includes(".m3u8") && Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(data.streamUrl);
      hls.attachMedia(audio);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        audio.play().catch(console.error);
      });
      return () => hls.destroy();
    } else {
      // Progressive MP3, or Safari with native HLS support
      audio.src = data.streamUrl;
      audio.play().catch(console.error);
    }
  }, [data]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(console.error);
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    setCurrentTime(audio.currentTime);
    setProgress((audio.currentTime / audio.duration) * 100);
  };

  const handleSliderChange = (value: number[]) => {
    if (!audioRef.current || !duration) return;
    const newTime = (value[0] / 100) * duration;
    audioRef.current.currentTime = newTime;
    setProgress(value[0]);
    setCurrentTime(newTime);
  };

  const formatTime = (s: number) => {
    if (!s || isNaN(s)) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const clipped = { clipPath: `inset(0 ${100 - progress}% 0 0)` };

  /**
   * One layout, rendered twice: a normal layer with the real controls, and an
   * inverted layer clipped to the progress so the fill flips the colours (as
   * in the app's scrubber). Only the normal layer is interactive.
   */
  const row = (inverted: boolean) => {
    const Btn = inverted ? "span" : "button";
    const playIcon =
      loading || buffering ? (
        <AiOutlineLoading3Quarters className="h-5 w-5 animate-spin" />
      ) : playing ? (
        <span className="block h-5 w-5">
          <Pause />
        </span>
      ) : (
        <span className="block h-5 w-5">
          <Play />
        </span>
      );

    return (
      <div
        aria-hidden={inverted || undefined}
        className={`absolute inset-0 flex items-center pointer-events-none ${
          inverted
            ? "z-[3] bg-[var(--rw-fg,#fff)] text-[color:var(--rw-bg,#000)]"
            : "z-[2] text-[color:var(--rw-fg,#fff)]"
        }`}
        style={inverted ? clipped : undefined}
      >
        <Btn
          {...(inverted
            ? {}
            : {
                onClick: togglePlay,
                disabled: loading || !!error,
                "aria-label": playing ? "Pause" : "Play",
              })}
          className="pointer-events-auto flex h-full w-10 flex-shrink-0 items-center justify-center"
        >
          {playIcon}
        </Btn>

        <span className="min-w-0 flex-1 truncate font-serif text-[20px] leading-[22px] pt-0.5">
          {!inverted && showPageUrl ? (
            <Link href={showPageUrl} className="pointer-events-auto">
              {title ?? ""}
            </Link>
          ) : (
            title ?? ""
          )}
        </span>

        <span className="flex-shrink-0 px-2 tabular-nums">
          {error ? "Failed to load" : formatTime(currentTime)}
        </span>

        {inverted ? (
          <span className="flex h-full w-8 items-center justify-center">
            <span className="block [&>svg]:h-5 [&>svg]:w-auto">
              <Soundcloud />
            </span>
          </span>
        ) : (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open on SoundCloud"
            className="pointer-events-auto flex h-full w-8 flex-shrink-0 items-center justify-center"
          >
            <span className="block [&>svg]:h-5 [&>svg]:w-auto">
              <Soundcloud />
            </span>
          </a>
        )}

        <Btn
          {...(inverted
            ? {}
            : { onClick: showUrlClear, "aria-label": "Close player" })}
          className="pointer-events-auto flex h-full w-8 flex-shrink-0 items-center justify-center"
        >
          <AiOutlineClose className="h-4 w-4" />
        </Btn>
      </div>
    );
  };

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-50 border-t border-[color:var(--rw-fg,#fff)] bg-[var(--rw-bg,#000)] px-3 py-1 pb-[max(env(safe-area-inset-bottom),4px)] md:px-8 transition-transform duration-300 ease-out ${
        visible && !leaving ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
        onPlay={() => {
          if (!hasStarted.current) {
            hasStarted.current = true;
            setLoading(false);
          }
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onWaiting={() => {
          bufferingTimer.current = setTimeout(() => setBuffering(true), 300);
        }}
        onCanPlay={() => {
          if (bufferingTimer.current) clearTimeout(bufferingTimer.current);
          setBuffering(false);
        }}
        onPlaying={() => {
          if (bufferingTimer.current) clearTimeout(bufferingTimer.current);
          setBuffering(false);
        }}
      />

      <div className="mx-auto flex h-10 max-w-7xl items-stretch">
        {/* Artwork, 16:9 like the app */}
        <div className="relative aspect-video h-full flex-shrink-0 overflow-hidden bg-[var(--rw-fg,#fff)]/20">
          {image &&
            (showPageUrl ? (
              <Link
                href={showPageUrl}
                className="block h-full w-full"
                aria-label="Show page"
              >
                <Image
                  src={image}
                  loader={loaders.contentfulNoCrop}
                  fill
                  alt=""
                  className="object-cover"
                />
              </Link>
            ) : (
              <Image
                src={image}
                loader={loaders.contentfulNoCrop}
                fill
                alt=""
                className="object-cover"
              />
            ))}
        </div>

        {/* Scrubber bar */}
        <div className="relative h-full min-w-0 flex-1 overflow-hidden border border-l-0 border-[color:var(--rw-fg,#fff)]">
          <Slider.Root
            className="absolute inset-0 z-[1] flex cursor-pointer touch-none items-center"
            min={0}
            max={100}
            step={0.1}
            value={[progress]}
            onValueChange={handleSliderChange}
            disabled={!duration || !!error}
            aria-label="Seek"
          >
            <Slider.Track className="relative h-full w-full">
              <Slider.Range className="absolute h-full" />
            </Slider.Track>
            <Slider.Thumb className="block h-full w-4 focus:outline-none" />
          </Slider.Root>

          {row(false)}
          {row(true)}
        </div>
      </div>
    </div>
  );
}
