import LineUpDemo from "@/components/LineUpDemo";
import SectionNav, { SectionBar } from "@/components/SectionNav";
import ThemeToggle from "@/components/ThemeToggle";
import Voices from "@/components/Voices";
import { loadSite, type Entry } from "@/lib/site";

// Keeps "Afri Speak" and "3-hour" from breaking across two lines.
const tidy = (s: string) =>
  s.replaceAll("Afri Speak", "Afri\u00a0Speak").replace(/\b(\d+)-hour\b/g, "$1\u2011hour");

// Empty on the real domain. See next.config.ts.
const BASE = process.env.PAGES_BASE_PATH ?? "";

const SECTIONS = [
  { id: "projects", label: "Projects" },
  { id: "writing", label: "Posts and videos", short: "Posts" },
  { id: "work", label: "Work" },
  { id: "education", label: "Education" },
];

function Entries({ entries }: { entries: Entry[] }) {
  return (
    <ul className="mt-6 space-y-7">
      {entries.map((entry) => (
        <li key={entry.title} className="grid gap-x-6 sm:grid-cols-[7.25rem_minmax(0,1fr)]">
          <p className="text-[0.9375rem] text-quiet sm:pt-[0.1rem]">{tidy(entry.when)}</p>
          <div>
            <h3 className="font-semibold">
              {entry.url ? (
                <a className="link" href={entry.url}>
                  {tidy(entry.title)}
                </a>
              ) : (
                tidy(entry.title)
              )}
            </h3>
            {entry.note && <p className="text-[0.9375rem] italic text-quiet">{tidy(entry.note)}</p>}
            <p className="mt-1 max-w-[34rem]">{tidy(entry.text)}</p>
            {entry.demo === "line-up" && <LineUpDemo />}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Section({
  id,
  note,
  entries,
  children,
}: {
  id: string;
  note?: string;
  entries: Entry[];
  children?: React.ReactNode;
}) {
  const label = SECTIONS.find((s) => s.id === id)!.label;
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-14 border-t border-rule pb-12 pt-5 sm:pb-16 lg:scroll-mt-8">
      <h2 id={`${id}-heading`} className="text-xl font-semibold" style={{ fontStretch: "112%" }}>
        {label}
      </h2>
      {note && <p className="mt-1 text-[0.9375rem] italic text-quiet">{note}</p>}
      <Entries entries={entries} />
      {children}
    </section>
  );
}

export default function Page() {
  const site = loadSite();
  return (
    <div className="mx-auto max-w-[74rem] px-6 sm:px-10 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-x-16 xl:gap-x-24">
      <header className="side pb-9 pt-6 sm:pt-8 md:pb-12">
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-semibold">Tanyaradzwa Gozhora</h1>
          <ThemeToggle />
        </div>

        {/* Tablets: drawing on the left, words on the right. Phones and wide screens: one column. */}
        <div className="md:grid md:grid-cols-[20rem_minmax(0,1fr)] md:items-start md:gap-x-12 lg:contents">
          <Voices />

          <div className="lg:contents">
            <div className="side-intro mt-7 max-w-[34rem] space-y-4 md:mt-10">
              {site.intro.map((paragraph) => (
                <p key={paragraph}>{tidy(paragraph)}</p>
              ))}
            </div>

            <SectionNav sections={SECTIONS} />

            <ul className="side-links mt-8 flex flex-wrap gap-x-6 gap-y-1">
              {site.links.map((link) => (
                <li key={link.name}>
                  <a className="link inline-block py-2 lg:py-1" href={link.url.startsWith("/") ? BASE + link.url : link.url}>
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      <SectionBar sections={SECTIONS} />

      <main className="side-main pb-10">
        <Section id="projects" note={site.notes.projects} entries={site.projects} />
        <Section id="writing" note={site.notes.writing} entries={site.writing}>
          <p className="mt-7 sm:pl-[8.75rem]">
            More:{" "}
            {site.places.map((place, i) => (
              <span key={place.url}>
                <a className="link" href={place.url}>
                  {tidy(place.name)}
                </a>
                {i < site.places.length - 1 ? ", " : "."}
              </span>
            ))}
          </p>
        </Section>
        <Section id="work" note={site.notes.work} entries={site.work} />
        <Section id="education" note={site.notes.education} entries={site.education} />
      </main>
    </div>
  );
}
