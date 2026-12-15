# hanijieunkim.github.io

Personal academic website for Hani Jieun Kim. Plain HTML and CSS, no build step.

## Structure

Six tabs, each a plain HTML page sharing one stylesheet and the scripts in `js/`:

| Tab | File | What's on it |
| --- | --- | --- |
| Home | `index.html` | Bio, recent news, teaching, awards |
| Research | `research.html` | Research themes, selected publications, software |
| People | `people.html` | Lab, mentors and collaborators, students |
| Publications | `publications.html` | Full publication list |
| News | `news.html` | All news items |
| Contact | `contact.html` | Email, address, links |

- `js/site.js` builds the header, nav and footer on every page. The tab list is the `NAV` array at its top.
- Each tab has a colour, the third value in its `NAV` line; it tints that page's headings, links and highlights.
- `js/theme.js` sets day/night mode before the page paints; `js/embedding.js` draws the cell clusters around
  the photo on the home page; `js/carousel.js` runs the selected-publications carousel on phones.
- Colours live at the top of `stylesheet.css`: neutrals plus seven "cluster" colours (`--c-coral` … `--c-pink`).
- `stylesheet.css` holds all styling. Pages contain no inline styles or layout tables.

## Adding a tab

1. Copy a short page such as `contact.html` to e.g. `teaching.html`, then change its `<title>`,
   description and the content inside `<main>`.
2. Add one line to `NAV` in `js/site.js`, e.g. `['teaching.html', 'Teaching', 'teal'],`.

## Keeping it up to date

- **News:** copy an `<li class="news-item">` block in `news.html`; the four newest also go in `index.html`.
  To add a photo to a post, put it in `images/news/` and add a `<figure class="news-photo">` after the
  `news-content` span (a commented example is in the first item). Use `class="news-photo pair"` for two photos.
- **Selected publications:** copy an `<article class="paper-item">` block in `research.html`. Thumbnails live in `images/`.
- **Full publication list:** add a `<li class="pub-entry">` block to `publications.html`.
- **Citation metrics:** at the bottom of `publications.html`, update the numbers in the
  `<script id="metrics-data">` block from Google Scholar (citations, h-index, i10, citations per year).
  `hSinceStart` is the h-index counted from `careerStart` (currently 2013, my first paper, so it equals the Scholar h-index). `papers` lists every Scholar entry with at least one citation. The charts redraw from it.
- **People:** copy an `<li class="person">` block in `people.html`; photos can go in `images/people/`.
- **CV:** add `files/cv.pdf`, then uncomment the CV link in the social links of `index.html`.
- **Photo:** replace `images/hani.jpg` (square works best).
- After changing `stylesheet.css`, bump the `?v=` number in each page's `<head>` so browsers fetch the new version.

## Preview locally

```bash
python3 -m http.server 8000
```

then open <http://localhost:8000>. The site deploys from `main` / root via GitHub Pages; there is no build step.

## Credits

Designed and built with [Claude Code](https://claude.com/claude-code) (Claude Opus 5.5).
Anyone is welcome to use this site as a template: fork the repository and swap in your own content.
The code is under the [MIT licence](LICENSE); photos, the CV and the written content are not, so please replace them with your own.
Package stickers belong to the CiteFuse, PhosR and Cepo projects; the Nature Methods thumbnail is
from the scMultiBench repository.

## Updating the CV

The "Download CV" button in the header links to `files/Kim_Hani_Jieun_CV.pdf`. Replace that file with a new PDF of the same name to update it on every page.

## Light and night mode

Pages open in light mode. Night mode is used only after a visitor clicks the moon button (remembered in their browser), or with `?theme=night` in the URL.
