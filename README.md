# KodeSite

Portfolio site for Hanief Fathul Bahri Ahmad. Hugo 0.165.0 extended, no theme, no Node build step.

## Run

```sh
hugo server --noBuildLock
```

Build the site into `dist/`:

```sh
hugo --minify --noBuildLock
```

Add `--cleanDestinationDir` to drop stale output from a previous build.

Python 3 is needed only to refresh the Blog and Paper snapshots:

```sh
python3 -I scripts/sync_sources.py
python3 -m unittest discover -s scripts
```

`scripts/sync_sources.py` fetches the KodeTeks and Sgeemu RSS feeds and the public Google Scholar profile, then writes `data/kodeteks.json`, `data/sgeemu.json`, and `data/scholar.json`. Use `--output DIR` to write elsewhere and `--inputs DIR` to parse saved responses instead of the network.

## Layout

| Path | Contents |
| --- | --- |
| `layouts/` | Templates. `index.html` is the profile page; `projects/`, `certificates/`, `blog/`, and `paper/` hold the section layouts. |
| `assets/` | `portfolio.css`, `portfolio.js`, and `portrait.jpg`. |
| `static/` | IBM Plex Mono fonts, OFL licence, paper texture, and `CNAME`. |
| `content/` | Profile, project bundles, and the certificate list. |
| `data/` | Blog and Paper snapshots. Seeds a fresh CI cache and lets builds run offline. |
| `scripts/` | Snapshot fetcher and its tests. |
| `.github/workflows/hugo.yaml` | Build and deploy to GitHub Pages. |

## Settings

Light is the default theme. The toggle remembers the selected theme in the browser. Light mode uses a subtle grain to match the printed portfolio layout. A soft diagonal wave fades between themes, including the portrait, without moving the page. Reduced-motion settings and browsers without View Transitions switch immediately.

### `config/_default/hugo.toml`

| Key | Value | Purpose |
| --- | --- | --- |
| `baseURL` | `https://dev.kodeteks.com/` | Absolute URLs. Overridden by `--baseURL` in CI. |
| `title` | `Hanief Fathul Bahri Ahmad` | Site title, used in `<title>` and the portrait alt text. |
| `locale` | `en` | Sets `<html lang>`. |
| `timeZone` | `Asia/Jakarta` | Date handling. |
| `publishDir` | `dist` | Build output. Matches the workflow artifact path. |
| `disableKinds` | `taxonomy`, `term`, `RSS` | The site has no tags, categories, or feeds of its own. |
| `markup.goldmark.renderer.unsafe` | `true` | Project Markdown uses raw `<details>` blocks. |
| `markup.goldmark.extensions.typographer` | `false` | Keeps quotes and dashes as typed. |
| `markup.highlight.noClasses` | `false` | Emits Chroma classes for the stylesheet. |

### `config/_default/menus.toml`

One `[[main]]` entry per page with `name`, `pageRef`, `identifier`, and `weight`. The `identifier` picks the sidebar icon, so keep the five existing values.

### `config/_default/params.toml`

| Key | Purpose |
| --- | --- |
| `description` | Default meta description. |
| `github`, `linkedin` | Sidebar social links. |
| `linkedin_certificates` | Fallback link when the certificate list is empty. |

### `content/_index.md`

| Key | Purpose |
| --- | --- |
| `photo` | Image path under `assets/`. Rendered as a 384px circular avatar and as the favicon. |
| `photo_dark` | Optional portrait for dark mode. Same 384px crop, so the avatar keeps one size across themes. Falls back to `photo` when unset. |
| `name_lines` | Sidebar name, one line per list item. |
| `location` | Shown under the name. |
| `education` | List of `name`, `period`, `detail`. |
| `experience` | List of `role`, `company`, `employment`, `period`, `location`, `detail`. |
| `training` | List of `name`, `topic`, `period`, `detail`. |

### `content/projects/<name>/index.md`

`title`, `date`, `summary`, `techstack`, optional `source_url`, optional `feature_image` and `feature_image_alt`. Keep the image in the same bundle. The gallery opens the project page in a dialog when JavaScript is available.

### `content/certificates/_index.md`

`certificates` is a list of `name`, `issuer`, optional `issued` (`YYYY-MM` or `YYYY-MM-DD`), optional `expires` (`YYYY-MM-DD`), and either `url` or `document`. `document` points to a file in the page bundle. `issuer_logos` maps a lowercase issuer name to a bundle image. Entries group by issuer, newest first.

### `.github/workflows/hugo.yaml`

Runs on push to `main`, on manual dispatch, and daily at `23 1 * * *` UTC (08:23 WIB). It runs the snapshot tests, restores `.source-cache` from the Actions cache, refreshes the three sources, saves the cache, builds with `--baseURL` from `configure-pages`, and deploys `dist/` to GitHub Pages. A source that fails keeps its previous snapshot. Snapshots are never committed back.

`HUGO_VERSION` in that file must match the version used locally.

## Deploy

Merging to `main` builds and deploys. The custom domain lives in `static/CNAME` and must also be set in the repository's Pages settings.
