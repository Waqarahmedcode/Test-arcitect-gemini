// POST /api/canva/logout — revokes the Canva refresh token (best effort) and clears cookies.
import { CANVA_API, clearSealed, config, errorResponse, getSealed, json, parseCookies } from '../../lib/canva.js';
import { assertSameOrigin } from '../../lib/request.js';

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const cfg = config();
    const rt = getSealed(parseCookies(request), 'cv_rt', cfg.secret);
    if (rt) {
      await fetch(`${CANVA_API}/oauth/revoke`, {
        method: 'POST',
        headers: {
          authorization: `Basic ${Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64')}`,
          'content-type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ token: rt.t }),
      }).catch(() => {});
    }
    return json({ ok: true, connected: false }, 200, [...clearSealed('cv_at'), ...clearSealed('cv_rt')]);
  } catch (err) {
    return errorResponse(err);
  }
}
