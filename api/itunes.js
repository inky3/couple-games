// Server-side proxy for iTunes Search: browsers (esp. iPhone Safari) can block the direct call.
//   ?term=k-pop&country=US     -> songs matching a theme
//   ?artist=Joji               -> only songs by the artist whose name best matches (no look-alikes)
const COUNTRIES = ['US', 'TH', 'JP', 'KR'];
const get = async (path, params) => {
  const r = await fetch(`https://itunes.apple.com/${path}?${new URLSearchParams(params)}`);
  if (!r.ok) throw new Error(`iTunes ${r.status}`);
  return r.json();
};

export async function artistSongs(name) {
  const want = name.toLowerCase();
  for (const country of ['US', 'TH']) { // US store first; Thai-only artists live in the TH store
    const found = (await get('search', { term: name, entity: 'musicArtist', limit: '10', country })).results || [];
    const best = found.find((a) => a.artistName.toLowerCase() === want) || found[0];
    if (!best) continue;
    const songs = (await get('lookup', { id: best.artistId, entity: 'song', limit: '200', country })).results || [];
    const tracks = songs.filter((s) => s.wrapperType === 'track' && s.kind === 'song');
    if (tracks.length) return { artist: best.artistName, results: tracks };
  }
  return { artist: null, results: [] };
}

export default async function handler(req, res) {
  const term = String(req.query.term || '').slice(0, 100).trim();
  const artist = String(req.query.artist || '').slice(0, 100).trim();
  const country = COUNTRIES.includes(req.query.country) ? req.query.country : 'US';
  if (!term && !artist) return res.status(400).json({ error: 'term or artist required' });
  try {
    const data = artist
      ? await artistSongs(artist)
      : await get('search', { media: 'music', entity: 'song', limit: '200', country, term });
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate');
    return res.status(200).json(data);
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e) });
  }
}
