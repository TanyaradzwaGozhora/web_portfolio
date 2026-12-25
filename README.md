# tanyaradzwagozhora.com

A one-page site built with Next.js and Tailwind, exported as plain static files.

- Facts and text: `site.toml`, then `npm run build`
- Look: `app/globals.css` (five colours) and the classes in `app/page.tsx`
- The two people, one speaking and one listening, in one language after another: `components/Voices.tsx`
- The try-it under Afri Speak: `components/LineUpDemo.tsx`, maths in `lib/lineUp.ts`
- CV: replace `public/documents/Tanya.pdf`, keeping the file name so old links work
- Work on it: `npm run dev`. Preview the real output: `npm run build`, then `python3 -m http.server 8000 -d out`

`python3 check.py` compares `site.toml` with the live feeds, the links and the CV, and lists what is new, missing or stale. It changes nothing. It needs `pdftotext` (poppler) for the CV. It does not read the built page.

Words in the animation, and where each was checked (25 Dec 2026): Shona kutaura, "to speak" (two Shona course texts) and kuteerera, "to listen" (jw.org and bible.com in Shona); Lingala koloba, "to speak" and koyoka, "to hear" (a Lingala verb guide and the Wiktionary Swadesh list). Ndebele ukukhuluma and Chichewa kulankhula, "to speak", were confirmed in phrase lists (Omniglot); Ndebele ukulalela follows the Zulu form, and Chichewa kumvetsera common usage; neither "to listen" form has been confirmed in a dictionary yet.

The font is Archivo, under the SIL Open Font License (`app/fonts/OFL-archivo.txt`).
