"use client";

import { useEffect, useState } from "react";

const ROW = 34; // px, the height of one line in the list

// The list of sections beside the page. A violet marker slides to the one being read.
export default function SectionNav({ sections }: { sections: { id: string; label: string }[] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let current = 0;
      sections.forEach((section, i) => {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= line) current = i;
      });
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setActive(atEnd ? sections.length - 1 : current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sections]);

  return (
    <nav aria-label="On this page" className="relative mt-9 hidden border-l border-rule lg:block">
      <span
        aria-hidden="true"
        className="absolute -left-px top-0 w-[2px] bg-violet transition-transform duration-300 ease-out"
        style={{ height: ROW, transform: `translateY(${active * ROW}px)` }}
      />
      <ul>
        {sections.map((section, i) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={i === active ? "location" : undefined}
              className={`flex items-center pl-4 transition-colors ${i === active ? "font-medium text-ink" : "text-quiet hover:text-ink"}`}
              style={{ height: ROW }}
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
