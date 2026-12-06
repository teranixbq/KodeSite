import argparse
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen
from xml.etree import ElementTree

RSS = {
    'kodeteks': ('KodeTeks', 'www.kodeteks.com'),
    'sgeemu': ('Sgeemu', 'www.sgeemu.com'),
}
SCHOLAR = 'https://scholar.google.com/citations?hl=id&user=ntaD8FEAAAAJ&pagesize=100'
MEDIA_THUMBNAIL = '{http://search.yahoo.com/mrss/}thumbnail'
MAX_BYTES = 5_000_000


def allowed_url(value, hostname):
    url = urlsplit(value)
    return url.scheme == 'https' and url.netloc in (hostname, hostname.removeprefix('www.'))


def download(url):
    request = Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; PortfolioFeedSync/1.0)'})
    with urlopen(request, timeout=15) as response:
        if not allowed_url(response.geturl(), urlsplit(url).netloc):
            raise ValueError('unexpected redirect')
        content = response.read(MAX_BYTES + 1)
    if len(content) > MAX_BYTES:
        raise ValueError('response too large')
    return content


def parse_feed(content, name, hostname):
    channel = ElementTree.fromstring(content).find('channel')
    if channel is None:
        raise ValueError('RSS channel missing')
    articles = {}
    for item in channel.findall('item'):
        title = (item.findtext('title') or '').strip()
        link = (item.findtext('link') or '').strip()
        try:
            # Sgeemu's Blogger feed still emits HTTP links for its HTTPS site.
            if link.startswith('http://'):
                link = 'https://' + link[7:]
            if not title or not allowed_url(link, hostname):
                continue
            date = parsedate_to_datetime(item.findtext('pubDate') or '')
            date = date.replace(tzinfo=timezone.utc) if date.tzinfo is None else date
            entry = {'title': title, 'url': link, 'date': date.astimezone(timezone.utc).isoformat(), 'source': name}
            thumb = item.find(MEDIA_THUMBNAIL)
            if thumb is not None and allowed_url(thumb.get('url', ''), 'blogger.googleusercontent.com'):
                url = urlsplit(thumb.get('url'))
                path = re.sub(r'(?<=[/=])s72(?:-w\d+-h\d+)?-c(?=/|$)', 's640', url.path)
                entry['thumbnail'] = urlunsplit(url._replace(path=path))
        except ValueError:
            continue
        articles[link] = entry
    if not articles:
        raise ValueError('RSS contains no usable articles')
    return sorted(articles.values(), key=lambda article: article['date'], reverse=True)


class ScholarRows(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.entries = []
        self.row = None
        self.capture = None
        self.venue_year = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = attrs.get('class', '').split()
        if tag == 'tr' and 'gsc_a_tr' in classes:
            self.row = {}
        if self.row is None:
            return
        if tag == 'a' and 'gsc_a_at' in classes:
            url = urljoin(SCHOLAR, attrs.get('href', ''))
            query = parse_qs(urlsplit(url).query)
            if allowed_url(url, 'scholar.google.com') and query.get('user') == ['ntaD8FEAAAAJ'] and query.get('citation_for_view'):
                self.row['url'] = url
                self.capture = (tag, 'title')
        elif tag == 'div' and 'gs_gray' in classes:
            self.capture = (tag, 'authors' if 'authors' not in self.row else 'venue')
        elif tag == 'span' and 'gs_oph' in classes:
            self.venue_year = True
        elif tag == 'span' and 'gsc_a_h' in classes:
            self.capture = (tag, 'year')
        elif tag == 'a' and 'gsc_a_ac' in classes:
            self.capture = (tag, 'citations')

    def handle_data(self, text):
        if self.capture and not self.venue_year:
            key = self.capture[1]
            self.row[key] = self.row.get(key, '') + text

    def handle_endtag(self, tag):
        if tag == 'span':
            self.venue_year = False
        if self.capture and tag == self.capture[0]:
            self.capture = None
        if tag == 'tr' and self.row is not None:
            entry = {key: ' '.join(value.split()) for key, value in self.row.items() if value.strip()}
            if entry.get('title') and entry.get('url'):
                for key in ('year', 'citations'):
                    if key in entry and not entry[key].isdigit():
                        del entry[key]
                self.entries.append(entry)
            self.row = None


def parse_scholar(content):
    parser = ScholarRows()
    parser.feed(content.decode('utf-8'))
    parser.close()
    if not parser.entries:
        raise ValueError('Scholar did not return publication rows')
    return list({entry['url']: entry for entry in parser.entries}.values())


def main():
    parser = argparse.ArgumentParser(description='Refresh Hugo data snapshots for Blog and Paper.')
    parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[1] / 'data')
    parser.add_argument('--inputs', type=Path, help='Read saved responses from <inputs>/<source>/body instead of the network.')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)

    def refresh(source):
        target = args.output / f'{source}.json'
        try:
            if source == 'scholar':
                content = (args.inputs / source / 'body').read_bytes() if args.inputs else download(SCHOLAR)
                entries = parse_scholar(content)
            else:
                name, host = RSS[source]
                content = (args.inputs / source / 'body').read_bytes() if args.inputs else download(f'https://{host}/feeds/posts/default?alt=rss')
                entries = parse_feed(content, name, host)
            temporary = target.with_suffix('.tmp')
            temporary.write_text(json.dumps({'entries': entries}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            temporary.replace(target)
            print(f'{source}: {len(entries)} entries')
            return True
        except (OSError, ValueError, ElementTree.ParseError) as error:
            fallback = 'using last saved snapshot' if target.is_file() else 'no fallback snapshot'
            print(f'::warning::{source}: {type(error).__name__}: {error}; {fallback}', file=sys.stderr)
            return target.is_file()

    with ThreadPoolExecutor(max_workers=3) as pool:
        return 0 if all(list(pool.map(refresh, (*RSS, 'scholar')))) else 1


if __name__ == '__main__':
    raise SystemExit(main())
