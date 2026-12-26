"use client";

import { useEffect, useState } from "react";

const ROW = 34; // px, the height of one line in the list

type Section = { id: string; label: string; short?: string };

// Which section is being read: the last one whose top has passed 30% of the way down the screen.
function useActiveSection(sections: Section[]) {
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

  return active;
}

// Wide screens: the list of sections beside the page. A violet marker slides to the one being read.
export default function SectionNav({ sections }: { sections: Section[] }) {
  const active = useActiveSection(sections);

  return (
    <nav aria-label="On this page" className="side-nav relative hidden border-l border-rule lg:block">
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

// Phones and tablets: the same list as a bar that stays at the top of the screen.
export function SectionBar({ sections }: { sections: Section[] }) {
  const active = useActiveSection(sections);

  return (
    <nav
      aria-label="On this page"
      className="sticky top-0 z-10 -mx-6 border-b border-rule bg-paper/90 px-6 backdrop-blur-sm sm:-mx-10 sm:px-10 lg:hidden"
    >
      <ul className="flex gap-x-5 overflow-x-auto text-[0.9375rem] sm:gap-x-7">
        {sections.map((section, i) => (
          <li key={section.id} className="shrink-0">
            <a
              href={`#${section.id}`}
              aria-current={i === active ? "location" : undefined}
              className={`flex h-11 items-center transition-colors ${
                i === active ? "font-medium text-ink shadow-[inset_0_-2px_0_var(--violet)]" : "text-quiet"
              }`}
            >
              {section.short ?? section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
