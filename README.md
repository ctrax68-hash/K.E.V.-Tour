# K.E.V. Tour

A personal 3D golf game for iPhone, played in the browser. Unofficial, and not connected to any club or tournament.

```
npm install
npm start            # then open http://localhost:5173
npm run build        # the installable app, in dist/
```

Pushes to `main` publish to GitHub Pages through `.github/workflows/pages.yml`. On the iPhone, open the Pages address in Safari, tap Share, then Add to Home Screen.

For the tests and the course checker:

```
pip install -r requirements.txt
playwright install chromium
npm test
npm run audit
```

See `PLAN.md` for what comes next and `docs/audit.md` for the current accuracy report.

Course map © OpenStreetMap contributors (ODbL). Ground heights from the US Geological Survey.
