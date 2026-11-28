// GET /api/canva/status — is a Canva account connected, and whose is it?
import { HttpError, canva, errorResponse, json, session } from '../../lib/canva.js';

export async function GET(request) {
  try {
    const { token, setCookies } = await session(request);
    // The display name needs the optional profile:read scope. Without it the
    // account is still connected; the name is just left blank.
    let displayName = '';
    try {
      const { profile } = await canva(token, '/users/me/profile');
      displayName = profile?.display_name || '';
    } catch {}
    return json({ ok: true, configured: true, connected: true, displayName }, 200, setCookies);
  } catch (err) {
    if (err instanceof HttpError && err.code === 'not_connected') return json({ ok: true, configured: true, connected: false });
    if (err instanceof HttpError && err.code === 'not_configured') return json({ ok: true, configured: false, connected: false });
    return errorResponse(err);
  }
}
