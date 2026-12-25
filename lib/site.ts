import { readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "smol-toml";

// Everything the page says comes from site.toml, read once when the site is built.

export type Entry = {
  title: string;
  when: string;
  text: string;
  url?: string;
  note?: string;
  demo?: string;
};

export type Site = {
  description: string;
  intro: string[];
  links: { name: string; url: string }[];
  notes: Record<string, string>;
  projects: Entry[];
  writing: Entry[];
  places: { name: string; url: string }[];
  work: Entry[];
  education: Entry[];
};

type Piece = { title: string; where: string; date: { toISOString(): string }; url: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthAndYear(date: Piece["date"]) {
  const [year, month] = date.toISOString().slice(0, 10).split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

export function loadSite(): Site {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = parse(readFileSync(path.join(process.cwd(), "site.toml"), "utf8")) as any;
  const pieces = [...(d.writing as Piece[])]
    .sort((a, b) => b.date.toISOString().localeCompare(a.date.toISOString()))
    .slice(0, d.writing_settings.show);
  return {
    description: d.intro.description,
    intro: d.intro.paragraphs,
    links: d.links,
    notes: d.section_notes ?? {},
    projects: d.projects,
    writing: pieces.map((p) => ({ title: p.title, url: p.url, text: p.where, when: monthAndYear(p.date) })),
    places: d.places,
    work: d.work,
    education: d.education,
  };
}
