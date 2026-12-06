import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from sync_sources import parse_feed, parse_scholar


class SourceSnapshots(unittest.TestCase):
    def test_feed_keeps_only_same_site_articles(self):
        feed = b'''<rss><channel>
          <item><title>Correct</title><link>http://www.sgeemu.com/post.html</link>
          <pubDate>Sun, 17 May 2026 11:48:01 +0000</pubDate></item>
          <item><title>Wrong host</title><link>https://www.sgeemu.com.example/post</link>
          <pubDate>Sun, 17 May 2026 11:48:01 +0000</pubDate></item>
        </channel></rss>'''
        entries = parse_feed(feed, 'Sgeemu', 'www.sgeemu.com')
        self.assertEqual([entry['url'] for entry in entries], ['https://www.sgeemu.com/post.html'])

    def test_scholar_keeps_missing_citation_blank(self):
        profile = b'''<table><tr class="gsc_a_tr"><td>
          <a class="gsc_a_at" href="/citations?user=ntaD8FEAAAAJ&amp;citation_for_view=ntaD8FEAAAAJ:x">Publication</a>
          <div class="gs_gray">Author</div><div class="gs_gray">Journal<span class="gs_oph">, 2026</span></div>
          </td><td><a class="gsc_a_ac"></a></td><td><span class="gsc_a_h">2026</span></td></tr></table>'''
        entry, = parse_scholar(profile)
        self.assertEqual((entry['title'], entry['venue'], entry['year']), ('Publication', 'Journal', '2026'))
        self.assertNotIn('citations', entry)

    def test_failed_sources_do_not_replace_existing_snapshots(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            script = Path(__file__).with_name('sync_sources.py')
            snapshot = b'{"entries": []}\n'
            for source in ('kodeteks', 'sgeemu', 'scholar'):
                (root / f'{source}.json').write_bytes(snapshot)
            result = subprocess.run([sys.executable, '-I', str(script), '--output', str(root), '--inputs', str(root / 'missing')], capture_output=True)
            self.assertEqual(result.returncode, 0, result.stderr.decode())
            self.assertEqual({path.read_bytes() for path in root.glob('*.json')}, {snapshot})


if __name__ == '__main__':
    unittest.main()
