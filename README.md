# Livrent 
Livre de l'avent. 

## Build and serve

Livrent builds static pages with EJS at build time. Node.js built-in HTTP serves the generated output locally; no application server framework is required.

```sh
npm ci
npm run build
npm test
npm run serve
```

The site is available at `http://localhost:4173` by default. Set `PORT` to choose another port. Run unit tests with `npm test`.

The generated `dist/` directory can also be deployed directly to a static hosting provider; Node.js is only required to run the included local HTTP server.
See [deploy.md](./deploy.md) for GitHub Pages Actions and Linux MiniServer deployment, including IPv4 port-forwarding and direct IPv6 access.

The interface defaults to French. Use the language selector to switch to English; the preference is stored in a one-year browser cookie.

## Privacy and data

The host serves static files only; there is no upload or application API. EPUB parsing, editing, and PDF generation happen in the browser. Saved plans and retained EPUB originals/custom artwork are stored in browser-local storage (localStorage and IndexedDB); temporary workflow drafts use sessionStorage. The language and opaque saved-plan IDs are the only app state stored in cookies. Standard static asset requests still go to the host.

## Compatibility and limitations

- Use a modern browser with File, DOMParser, DecompressionStream, IndexedDB, Canvas, Blob URLs, and PDF viewing/download support. Browser PDF controls and printer edge clipping vary; print at 100% and check the printer's printable area.
- The EPUB editor rejects encrypted or signed archives, ZIP64, unsupported ZIP compression/flags, broken references, and navigation structures it cannot safely update. EPUB readers may differ in navigation and SVG/CSS rendering; generated EPUBs are checked with Livrent's parser but not an external conformance validator.
- EPUB-derived reading positions are character-weighted estimates unless mapped to a user-provided print-edition page count; those mapped page positions are also estimates.
- Downloads are initiated locally, but the browser cannot confirm that a file was saved. Retained EPUB sources are deleted only after explicit confirmation.
- GitHub Pages repository project sites served from `/repo/` are not supported because app links and assets use root-absolute paths. See [deploy.md](./deploy.md) for supported hosting instructions.

## Concept 
Vous aimez le concept des livres de l'avent ? Un chapitre par jour, une progression au fil du mois de noël. Sauf que, les livres en question ne vous intéressent pas vraiment ? 
Ce site est la solution pour vous : 
Rentrez quelques informations sur le livre (nombre de pages totales à diviser, ainsi que numéro de pages des chapitres, si l'epub est envoyé, alors il n'est pas nécessaire de fournir ces informations), et le découpage se fait pour vous. 
Bonus : uploadez un fichier epub et celui-ci se verra ajouter les marqueurs de découpage automatiquement.
