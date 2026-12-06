# KodeSite

Personal portfolio built with Hugo 0.165.0. Layouts live in `layouts/`, local CSS and JavaScript in `assets/`, and self-hosted fonts in `static/fonts/`. No Hugo theme or Node build is needed.

```sh
hugo server --noBuildLock
```

## Content

- Profile: `content/_index.md`. Edit the `education`, `experience`, and `training` lists. Education entries accept `name`, `period`, and `detail`; work entries accept `role`, `company`, `employment`, `period`, `location`, and `detail`; training entries accept `name`, `topic`, `period`, and `detail`. Set `photo` to an image under `assets/`. Social links are in `config/_default/params.toml`.
- Projects: add a page bundle under `content/projects/`. Each `index.md` holds the title, date, project notes, `summary`, `techstack`, optional `source_url`, and optional `feature_image` and `feature_image_alt`. Keep the image in the same bundle. The gallery opens the existing project page in a dialog when JavaScript is available.
- Certificates: fill the `certificates` list in `content/certificates/_index.md`. Each entry has `name`, `issuer`, optional `issued` (`YYYY-MM` or `YYYY-MM-DD`) and `expires` (`YYYY-MM-DD`), and optional `url` (public credential or document link) or `document` (a public file in the Certificates page bundle). Entries are grouped by issuer. Map a lowercase issuer name to a local image in `issuer_logos`. The Alibaba Cloud mark comes from the [official site icon](https://img.alicdn.com/tfs/TB1ugg7M9zqK1RjSZPxXXc4tVXa-32-32.png). Never put credential secrets or private documents here.
- Blog and Paper: GitHub Actions refreshes the KodeTeks and Sgeemu feeds and the public Google Scholar profile on pushes to `main`, manually, and daily at 01:23 UTC. Hugo renders those snapshots as static pages. Source failures keep the previous snapshot for that source. The workflow restores and saves its latest snapshots in the Actions cache; the checked-in `data/*.json` files seed a fresh cache and make offline builds possible. No bot commits or browser-side polling.

Refresh locally, then build:

```sh
python3 -I scripts/sync_sources.py
hugo --minify --noBuildLock
```

## Design

ENERGY 1 / RHYTHM 2 / MOTION 1. OpenDesign's warm paper and IBM Plex Mono give the portfolio the feel of a printed index, including aligned dates and citation columns. Headings, gutters, and thin rules separate sections without extra borders around every entry. The gallery gives real screenshots room; issuer disclosures and the publication table keep text-heavy sections compact. The accent marks the active section and keyboard focus. Navigation icons identify their destinations; external arrows only mark links out. The system theme is the default, with a manual toggle. No animated transitions.
