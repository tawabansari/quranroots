# QuranRoots

A multilingual research library of Quranic roots, word forms, and context.

Website: https://quranroots.org

## Build and preview

The website uses HTML, CSS, JavaScript, and a Python static build. Python 3 is
the only dependency needed to build the included research snapshot.

```sh
python3 scripts/build.py
python3 scripts/check.py
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:4173. The `web/` directory contains the interface and the
`data/library.json` snapshot contains the published research data. Only `dist/`
is deployed. Pushes to `main` build and publish through GitHub Actions and Pages.

## Sources and attribution

Research and existing Persian translations originate from [Forqan](https://forqan.co/).
Individual research entries retain their source references. The language and
research introduction provides references under each section.

Quranic Arabic text is attributed to the [Tanzil Project](https://tanzil.net/);
see `web/TANZIL-LICENSE.txt`. Bundled Amiri and Vazirmatn fonts retain their
respective license notices under `web/assets/fonts/`.
