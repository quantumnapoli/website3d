// Feed Instagram di @dario.foschini per il sito.
// Usa l'API di Instagram (Instagram API with Instagram Login) con un token di accesso a lunga durata
// salvato nella variabile d'ambiente IG_ACCESS_TOKEN del progetto Netlify (mai nel codice).
// La risposta resta in cache sulla CDN di Netlify per un'ora: Instagram viene interrogato al massimo
// una volta l'ora, qualunque sia il traffico.
// Senza token risponde 204 e la pagina tiene la griglia statica.

const FIELDS = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
const LIMIT = 12;

export default async () => {
  const token = process.env.IG_ACCESS_TOKEN;
  if (!token) return new Response(null, { status: 204 });

  const url = `https://graph.instagram.com/me/media?fields=${FIELDS}&limit=${LIMIT}&access_token=${encodeURIComponent(token)}`;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      console.error('Instagram API', res.status, await res.text());
      return new Response(null, { status: 204, headers: { 'Cache-Control': 'public, max-age=60' } });
    }
    const { data = [] } = await res.json();
    const items = data
      .filter((m) => m.permalink && (m.media_url || m.thumbnail_url))
      .map((m) => ({
        id: m.id,
        type: m.media_type, // IMAGE | VIDEO | CAROUSEL_ALBUM
        image: m.media_type === 'VIDEO' ? (m.thumbnail_url || m.media_url) : m.media_url,
        link: m.permalink,
        caption: (m.caption || '').slice(0, 220),
        date: m.timestamp
      }));
    return Response.json({ items }, {
      headers: {
        'Cache-Control': 'public, max-age=300',
        'Netlify-CDN-Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400'
      }
    });
  } catch (err) {
    console.error('Instagram fetch failed', err);
    return new Response(null, { status: 204 });
  }
};

export const config = { path: '/api/instagram' };
