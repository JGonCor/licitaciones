"use client";
import { useEffect, useRef } from "react";

/**
 * Video de fondo del hero (12 s en loop, sin audio, ~0,5 MB).
 * Solo se reproduce si el visitante no pidió reducir animaciones ni activó el ahorro de datos;
 * en esos casos queda la imagen fija (poster).
 */
export default function HeroFondo() {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ahorro = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reducir || ahorro) return;
    v.muted = true; // los navegadores solo permiten reproducción automática sin sonido
    v.play().catch(() => { /* si el navegador la bloquea, queda el poster */ });
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <video
        ref={video}
        className="h-full w-full object-cover"
        muted
        loop
        playsInline
        preload="none"
        poster="/media/hero-poster.webp"
      >
        <source src="/media/hero.webm" type="video/webm" />
        <source src="/media/hero.mp4" type="video/mp4" />
      </video>
      {/* Oscurece el video para que el texto se lea bien */}
      <div className="absolute inset-0 bg-linear-to-r from-slate-950/95 via-slate-900/80 to-slate-900/40" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-slate-900 to-transparent" />
    </div>
  );
}
