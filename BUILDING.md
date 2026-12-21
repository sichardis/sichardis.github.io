# Browser entry point

Edit the JavaScript source modules, then run `python3 build-browser.py` and commit
the generated `app.js`, `app.css` and `index.html` along with the source changes.
The build preserves the CSS cascade order and updates content-based cache versions.
`index.html` loads `app.js`
as a deferred classic script so hash navigation works over HTTPS, localhost,
and when the HTML is opened directly from disk. No package installation is needed.

GNB and browser history navigation render synchronously. The home starts with
Chak!, followed by two other case studies and a concrete planning decision.

The contact form's public Formspree URL belongs in `contact-config.js`. Configure
it with the form endpoint from the owner's verified account before deployment;
do not place account passwords or API keys in the repository. Run the browser
build after changing it. Submission success is shown only after API acceptance.

Project PDF names and incremental title updates are generated in `pdf-documents.js`.
After replacing a PDF or multipart source, run `prepare-pdf-titles.py` with a Python
environment containing `pypdf`, then rebuild `app.js`. The preparation step checks
every page's content and preserves all original PDF bytes. The browser verifies
the source checksum before applying its title update. Run `node --test
tests/pdf-reader.test.mjs` to verify every PDF source and both loading paths.

`prepare-site-assets.py` prepares the local Pretendard subsets. With `--rope`, it
also prepares the lossless rope image and precomputed rope texture. Re-run it
after changing site copy, then run the browser build. It requires Pillow,
NumPy and fonttools[woff]; no packages are downloaded by the website. Keep
`assets/fonts/OFL.txt` with the self-hosted Pretendard fonts.

The project-led home is authored in `index.html` and `home-project-led.css`.
Its scroll entrances are registered in `home-reveal.js`. The previous home is
saved at `backup/home-before-chak-hero-bc80728`, with a source/build copy in the
workspace's `backups/home-before-chak-hero-bc80728` folder.

The asset preparation command refreshes content-based font filenames and the
hero font preload. Use `--rope` only when rebuilding the optional rope assets.
