# Browser entry point

Edit the JavaScript source modules, then run `python3 build-browser.py` and commit
the generated `app.js`, `app.css` and `index.html` along with the source changes.
The build preserves the CSS cascade order and updates content-based cache versions.
`index.html` loads `app.js`
as a deferred classic script so hash navigation works over HTTPS, localhost,
and when the HTML is opened directly from disk. No package installation is needed.

GNB and browser history navigation render synchronously. The approved home uses
three unboxed featured entries followed by a four-column project catalogue.
Edit its layout in `home-catalogue.css`, its markup in `index.html`, and its
independent filtering and entry rendering in `home-catalogue.js`.
The prior home is saved at `backup/home-before-open-grid-5398130`, with a
workspace copy in `backups/home-before-open-grid-5398130`.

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

`prepare-site-assets.py` prepares the local Pretendard subsets, lossless rope image,
and precomputed rope texture. Re-run it after changing
site copy or the rope source, then run the browser build. It requires Pillow,
NumPy and fonttools[woff]; no packages are downloaded by the website. Keep
`assets/fonts/OFL.txt` with the self-hosted Pretendard fonts.
