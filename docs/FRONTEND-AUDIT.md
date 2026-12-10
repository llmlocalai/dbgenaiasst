# Front-end audit and layout v3 (December 2026)

## How the audit was run
A headless Chrome crawler (puppeteer-core with the system Chrome) started at `/`, followed every internal link, then loaded
every page in **EN, 中文 and EN+中** at **1440, 1280, 1024 and 390 px** (390 = phone, touch). For each page it recorded:
horizontal overflow (and which element caused it), sticky panels taller than the screen, console and page errors,
broken images, HTTP status, and how many pages link to each page (orphan check). Live site: 179 pages
(course pages are behind the sign-in). New build: 438 pages, signed in, so every course original was checked too.

## What the live site had
| Problem | Where | Cause | Fix |
|---|---|---|---|
| Right-hand "Study aids" column cannot scroll; wheel only moves the main column | 80 page × width combinations (exam lessons, 101, labs, course originals) | Sticky aside with no height limit | Aside now has its own scrollbar (max height = screen), wheel scrolls it while hovered |
| Top bar wider than the window, page scrolls sideways, language switch cut off | All 178 pages at 1280 px in EN and EN+中, and any zoomed window | Fixed breakpoints could not account for language, zoom and the sign-in button | Top bar measures itself and steps down (drops level name → subtitle → folds menus into ☰ → drops brand name) until it fits |
| React hydration error #418 | Home | Daily quests chosen with the build server's date | Quests chosen after hydration |
| Wrong numbers | Home ("Five domain worlds" for six domains; "75-question, 180-minute" mock) | Hard-coded text | Uses the blueprint (6 domains; 55 questions, 90 minutes) |
| Pages only reachable from a dropdown menu | /arcade, /listen, /blueprint, /sources, /academy, /course (and /flashcards, /roadmap from one link) | No in-page links | Footer site map on every page; learning-path card on home |
| Hydration error on course originals with inline SVG / HTML blocks | e.g. /course/5857/04-lecture… | Course HTML wrapped by markdown parses unbalanced, swallowing later cells | Those cells are inserted on the client, contained in their own box |

No 404s, no broken images, no broken internal links were found.

## Layout and navigation changes (nothing removed)
- **Menus follow the study path.** Start (Home, Roadmap, Progress) · Learn (① Databricks 101 → ② Exam lessons → ③ Hands-on labs, Listen, AI tutor) · Train (Practice, Mock exam, Flashcards, Arcade) · Reference (Services, Glossary, Knowledge map, Blueprint, Academy courses, 🔒 Course originals, Sources).
- **Breadcrumbs** on every page: Home › group › section (links back to the section index).
- **Track list** on every exam lesson, 101 lesson, lab and course original: "n of N · Show all" opens the whole track, with ✓ for lessons already read.
- **Lesson tabs** sit above the lesson column, so they no longer cover the study-aids column.
- **Learning path** card on the home page (four numbered steps plus reference links), EN and 中文.
- **Compact progress chip** (level, XP, streak) links to Progress.
- **Phone tab bar**: Home, Lessons, Labs, Practice, Menu (opens every section).
- **Readable line length**: single-language lesson text is capped at about 82 characters per line on wide screens.
- **/course** shows "Private pages · signed in via password / GitHub" with a Sign out button.

## The /course sign-in
Checked on the live site while signed out: `/course/` and any `/course/<course>/<file>/` show the username and password form and no file links;
a wrong password returns "wrong username or password" (so `COURSE_KEY` and `COURSE_ALLOWED_LOGINS` are set). If you do not see the form,
your browser holds the 30-day sign-in cookie, or you are signed in with GitHub as an allowed login.
