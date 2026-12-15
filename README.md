# hanijieunkim.github.io

Personal academic website for Hani Jieun Kim. Plain HTML and CSS, no build step.

## Publish it on GitHub Pages

1. Create a new **public** repository named exactly `HaniJieunKim.github.io` (ending in `.github.io`),
   with "Add a README file" left unticked. A repository named just `HaniJieunKim` is GitHub's special
   profile repository and can't host the website.
2. On the new repository's page, click **uploading an existing file**. Open this folder on your
   computer, select everything inside it (`index.html`, `publications.html`, `stylesheet.css`,
   `README.md` and the `images` folder) and drag those in. Drag the files themselves, not the folder
   that holds them, so that `index.html` ends up at the top level. Then click **Commit changes**.
3. Go to **Settings → Pages**, set **Source** to *Deploy from a branch*, pick `main` and `/ (root)`,
   and save. The site is live at `https://hanijieunkim.github.io` a few minutes later.

**Or in one command:** if you have the [GitHub CLI](https://cli.github.com) installed and signed in
(`gh auth login`), run `bash publish.sh` from the folder you unzipped. It creates the repository,
uploads the site and switches on Pages, over HTTPS, so no SSH key is needed. Run it again after editing files to publish the changes.

## Keeping it up to date

- **News:** in `index.html`, find `RECENT NEWS` and copy a `<li class="news-item">` block.
- **Selected publications:** copy one `<tr class="paper-item">` block. Thumbnails live in `images/`;
  the schematic SVGs (`fig_blastoid.svg` and others) can be swapped for real figures at any time.
- **Full publication list:** add a `<li class="pub-entry">` block to `publications.html`.
- **CV:** add `files/cv.pdf`, then uncomment the CV link in the social links line of `index.html`.
- **Photo:** replace `images/hani.jpg` (square works best).
- If the site ends up at a different address, update the `og:image` link in the `<head>` of
  `index.html`, which controls the preview image when the page is shared.

## Credits

Template by [Jon Barron](https://github.com/jonbarron/jonbarron_website), by way of
[Alejandro Lozano](https://alejandro-lozano-dev.github.io/alejandro/)'s version; the Software
section and separate publications page follow [Yingxin Lin](https://yingxinlin.github.io/)'s site.
Package stickers belong to the CiteFuse, PhosR and Cepo projects; the Nature Methods thumbnail is
from the scMultiBench repository.
