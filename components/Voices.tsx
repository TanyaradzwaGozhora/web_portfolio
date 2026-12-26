"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// One person speaks, a wave carries it across, and the other listens and lights up
// when it arrives. Then the language changes and it goes back the other way.
// Low-resource languages only. Each pair was checked against published texts (see README)
// before it went in; add a language the same way.
const LANGUAGES = [
  { name: "Shona", lang: "sn", speak: "Kutaura", listen: "Kuteerera", hears: "to listen" },
  { name: "Ndebele", lang: "nd", speak: "Ukukhuluma", listen: "Ukulalela", hears: "to listen" },
  { name: "Chichewa", lang: "ny", speak: "Kulankhula", listen: "Kumvetsera", hears: "to listen" },
  { name: "Lingala", lang: "ln", speak: "Koloba", listen: "Koyoka", hears: "to hear" },
];

const WIDTH = 352;
const HEIGHT = 132;
const Y = 84; // the height of the heads and of the line the wave travels on
const LEFT = 26;
const RIGHT = WIDTH - 26;
const FROM = 56;
const TO = WIDTH - 56;
const TURN = 3000; // ms for one language

const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

function wave(centre: number, time: number) {
  let points = "";
  // Only the stretch near the centre is drawn, so the rest of the line stays faint.
  for (let x = Math.max(FROM - 8, centre - 78); x <= Math.min(TO + 8, centre + 78); x += 2) {
    const d = x - centre;
    const envelope = Math.exp(-(d * d) / (2 * 24 * 24));
    points += `${x},${(Y + 16 * envelope * Math.sin(0.36 * d - time * 0.012)).toFixed(1)} `;
  }
  return points;
}

const MOTION = "(prefers-reduced-motion: reduce)";
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function Person({ x, head }: { x: number; head: React.Ref<SVGCircleElement> }) {
  return (
    <g stroke="var(--ink)" strokeWidth="2.25">
      <path d={`M${x - 21} ${HEIGHT} Q${x} ${Y - 12} ${x + 21} ${HEIGHT}`} fill="none" />
      <circle cx={x} cy={Y} r="13" fill="var(--paper)" />
      <circle ref={head} cx={x} cy={Y} r="13" fill="var(--violet)" fillOpacity="0" />
    </g>
  );
}

export default function Voices() {
  const [turn, setTurn] = useState(0);
  const [playing, setPlaying] = useState(true);
  const reduced = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(MOTION).matches,
    () => false,
  );
  const line = useRef<SVGPolylineElement>(null);
  const left = useRef<SVGCircleElement>(null);
  const right = useRef<SVGCircleElement>(null);
  const speaking = useRef<SVGGElement>(null);
  const listening = useRef<SVGGElement>(null);
  const turnNow = useRef(0);
  const elapsedNow = useRef(0);

  useEffect(() => {
    const draw = (elapsed: number, now: number) => {
      if (!line.current || !left.current || !right.current || !speaking.current || !listening.current) return;
      const travelled = ease(Math.min(1, Math.max(0, (elapsed - 250) / 1500)));
      const fromLeft = turnNow.current % 2 === 0;
      const centre = fromLeft ? FROM + (TO - FROM) * travelled : TO - (TO - FROM) * travelled;
      line.current.setAttribute("points", wave(centre, now));
      const heard = Math.max(0, 1 - Math.abs(elapsed - 1900) / 450);
      (fromLeft ? right : left).current!.setAttribute("fill-opacity", heard.toFixed(2));
      (fromLeft ? left : right).current!.setAttribute("fill-opacity", "0");
      const leaving = (TURN - elapsed) / 450;
      speaking.current.style.opacity = Math.max(0, Math.min(1, elapsed / 250, leaving)).toFixed(2);
      listening.current.style.opacity = Math.max(0, Math.min(1, (elapsed - 1500) / 300, leaving)).toFixed(2);
    };

    if (reduced) {
      draw(1900, 0); // one still picture: the wave arriving
      return;
    }
    if (!playing) {
      draw(elapsedNow.current, 0);
      return;
    }

    let frame = 0;
    let start = performance.now() - elapsedNow.current;
    const tick = (now: number) => {
      if (document.hidden) {
        start = now - elapsedNow.current;
      } else {
        let elapsed = now - start;
        if (elapsed >= TURN) {
          turnNow.current = (turnNow.current + 1) % LANGUAGES.length;
          setTurn(turnNow.current);
          start = now;
          elapsed = 0;
        }
        elapsedNow.current = elapsed;
        draw(elapsed, now);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, reduced]);

  const language = LANGUAGES[turn % LANGUAGES.length];
  const fromLeft = turn % 2 === 0;
  const label = (side: "left" | "right", role: "speak" | "listen", group: React.Ref<SVGGElement>) => (
    <g ref={group} textAnchor={side === "left" ? "start" : "end"}>
      <text x={side === "left" ? 4 : WIDTH - 4} y="26" fontSize="26" fontWeight="650" fill="var(--ink)" lang={language.lang}>
        {language[role]}
      </text>
      <text x={side === "left" ? 4 : WIDTH - 4} y="47" fontSize="14.5" fill="var(--quiet)">
        {role === "speak" ? "to speak" : language.hears}, in {language.name}
      </text>
    </g>
  );

  return (
    <div className="side-voices mt-6 max-w-[26rem] sm:mt-8 md:mt-10 md:max-w-[22rem]">
      <p className="sr-only">
        A drawing of two people. One speaks and the other listens, in Shona, Ndebele, Chichewa and Lingala in turn.
      </p>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block h-auto w-full" aria-hidden="true">
        <line x1={FROM - 8} y1={Y} x2={TO + 8} y2={Y} stroke="var(--rule)" strokeWidth="1" />
        <polyline ref={line} fill="none" stroke="var(--violet)" strokeWidth="2" strokeLinejoin="round" />
        <Person x={LEFT} head={left} />
        <Person x={RIGHT} head={right} />
        {label(fromLeft ? "left" : "right", "speak", speaking)}
        {label(fromLeft ? "right" : "left", "listen", listening)}
      </svg>
      {!reduced && (
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="mt-1 cursor-pointer py-2 text-[0.9375rem] lg:py-1 text-quiet underline decoration-rule underline-offset-4 hover:text-ink"
        >
          {playing ? "Pause" : "Play"}
        </button>
      )}
    </div>
  );
}
