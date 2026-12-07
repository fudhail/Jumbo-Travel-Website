import { useEffect, useRef } from "react";
import type { TravelFilm } from "../../types/travel";

export function UploadedStory({ film }: { film: TravelFilm }) {
  const player = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = player.current;
    if (!video || typeof IntersectionObserver === "undefined") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => {
      if (visible && !motion.matches) void video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .35;
      sync();
    }, { threshold: [0, .35] });
    observer.observe(video);
    motion.addEventListener("change", sync);
    return () => { observer.disconnect(); motion.removeEventListener("change", sync); video.pause(); };
  }, [film.src]);

  return <video ref={player} controls muted loop playsInline preload="metadata"
    crossOrigin={film.captions ? "anonymous" : undefined} poster={film.poster || undefined} aria-label={film.title}>
    {film.captions && <track kind="captions" src={film.captions} srcLang="en" label="English" default />}
    <source src={film.src} type="video/mp4" />
    Your browser does not support video playback.
  </video>;
}
