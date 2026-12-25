"use client";

import { useId, useMemo, useState } from "react";
import { POINTS, SLOWEST, curve, learnerLength, lineUp, pointByPoint, verdict } from "@/lib/lineUp";

// A small thing to try under the Afri Speak entry: two curves stand in for two recordings,
// and the violet lines show which moments the comparison pairs up.

const WIDTH = 600;
const HEIGHT = 216;
const MARGIN = 8;
const LONGEST = Math.round(POINTS / SLOWEST);
const STEP = (WIDTH - 2 * MARGIN) / (LONGEST - 1);
const x = (i: number) => MARGIN + i * STEP;
const yNative = (v: number) => 78 - v * 66;
const yLearner = (v: number) => 204 - v * 66;
const path = (values: number[], y: (v: number) => number) =>
  values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");

const NATIVE = curve(POINTS);

export default function LineUpDemo() {
  const [open, setOpen] = useState(false);
  const [speed, setSpeed] = useState(0.75);
  const [difference, setDifference] = useState(0);
  const panel = useId();

  const { learner, pairs, linedUp, straight } = useMemo(() => {
    const learner = curve(learnerLength(speed), difference);
    const { pairs, gap } = lineUp(NATIVE, learner);
    return { learner, pairs, linedUp: gap, straight: pointByPoint(NATIVE, learner) };
  }, [speed, difference]);

  return (
    <div className="mt-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((o) => !o)}
        className="cursor-pointer border border-rule px-3 py-1.5 text-[0.9375rem] hover:bg-wash"
      >
        {open ? "Close" : "See how the check works"}
      </button>

      <div
        id={panel}
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="overflow-hidden" inert={!open}>
          <div className="mt-4 border border-rule p-4 sm:p-5">
            <p className="max-w-[32rem]">
              Nobody says a word at the same speed twice. So before the app compares a learner with a native speaker,
              it lines the two recordings up. Move the sliders to see it.
            </p>

            <div className="mt-4">
              <p className="text-[0.9375rem] text-quiet">Native speaker</p>
              <svg
                viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                className="block h-auto w-full"
                role="img"
                aria-label={`Two curves joined by matching lines. Point by point, ${verdict(straight)}. Lined up first, ${verdict(linedUp)}.`}
              >
                <g stroke="var(--violet)" strokeWidth="1" opacity="0.5">
                  {pairs
                    .filter((_, k) => k % 2 === 0)
                    .map(([i, j]) => (
                      <line key={`${i}-${j}`} x1={x(i)} y1={yNative(NATIVE[i])} x2={x(j)} y2={yLearner(learner[j])} />
                    ))}
                </g>
                <g fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
                  <polyline points={path(NATIVE, yNative)} />
                  <polyline points={path(learner, yLearner)} />
                </g>
              </svg>
              <p className="text-[0.9375rem] text-quiet">Learner</p>
            </div>

            <div className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              <label className="block text-[0.9375rem]">
                <span className="font-medium">How fast the learner speaks</span>
                <input
                  type="range"
                  min={SLOWEST}
                  max={1.6}
                  step={0.05}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="mt-2 block w-full"
                />
                <span className="flex justify-between text-quiet">
                  <span>Slower</span>
                  <span>Faster</span>
                </span>
              </label>
              <label className="block text-[0.9375rem]">
                <span className="font-medium">What the learner says</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={difference}
                  onChange={(e) => setDifference(Number(e.target.value))}
                  className="mt-2 block w-full"
                />
                <span className="flex justify-between text-quiet">
                  <span>The same word</span>
                  <span>Another word</span>
                </span>
              </label>
            </div>

            <dl className="mt-5 grid gap-x-8 gap-y-2 border-t border-rule pt-4 sm:grid-cols-2" aria-live="polite">
              <div>
                <dt className="text-[0.9375rem] text-quiet">Compared point by point</dt>
                <dd>
                  <span className="inline-block font-semibold first-letter:uppercase">{verdict(straight)}</span>{" "}
                  <span className="text-quiet">({straight.toFixed(2)} apart)</span>
                </dd>
              </div>
              <div>
                <dt className="text-[0.9375rem] text-quiet">Lined up first</dt>
                <dd>
                  <span className="inline-block font-semibold first-letter:uppercase">{verdict(linedUp)}</span>{" "}
                  <span className="text-quiet">({linedUp.toFixed(2)} apart)</span>
                </dd>
              </div>
            </dl>

            <p className="mt-4 max-w-[32rem] text-[0.9375rem] text-quiet">
              These curves are made up to show the idea, which is called dynamic time warping. The app does it with
              sound features (MFCCs) from real recordings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
