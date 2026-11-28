// GET /api/canva/status — is a Canva account connected, and whose is it?
import { HttpError, canva, errorResponse, json, session } from '../../lib/canva.js';

export async function GET(request) {
  try {
    const { token, setCookies } = await session(request);
    const { profile } = await canva(token, '/users/me/profile');
    return json({ ok: true, configured: true, connected: true, displayName: profile?.display_name || '' }, 200, setCookies);
  } catch (err) {
    if (err instanceof HttpError && err.code === 'not_connected') return json({ ok: true, configured: true, connected: false });
    if (err instanceof HttpError && err.code === 'not_configured') return json({ ok: true, configured: false, connected: false });
    return errorResponse(err);
  }
}
