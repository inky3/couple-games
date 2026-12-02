// Server-side proxy for iTunes Search: browsers (esp. iPhone Safari) can block the direct call.
export default async function handler(req, res) {
  const term = String(req.query.term || '').slice(0, 100);
  if (!term.trim()) return res.status(400).json({ error: 'term required' });
  const params = new URLSearchParams({ media: 'music', entity: 'song', limit: '200', country: 'TH', term });
  if (req.query.attribute === 'artistTerm') params.set('attribute', 'artistTerm');
  try {
    const r = await fetch(`https://itunes.apple.com/search?${params}`);
    if (!r.ok) return res.status(502).json({ error: `iTunes ${r.status}` });
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate');
    return res.status(200).json(await r.json());
  } catch (e) {
    return res.status(502).json({ error: String(e) });
  }
}
