// GET /api/canva/login — starts the Canva OAuth flow (authorization code + PKCE).
import crypto from 'node:crypto';
import { CANVA_AUTHORIZE_URL, SCOPES, config, errorResponse, pkce, redirect, setSealed } from '../../lib/canva.js';

export function GET() {
  try {
    const cfg = config();
    const { verifier, challenge } = pkce();
    const state = crypto.randomBytes(32).toString('base64url');
    const url = new URL(CANVA_AUTHORIZE_URL);
    url.search = new URLSearchParams({
      code_challenge: challenge,
      code_challenge_method: 'S256',
      scope: SCOPES.join(' '),
      response_type: 'code',
      client_id: cfg.clientId,
      redirect_uri: cfg.redirectUri,
      state,
    }).toString();
    return redirect(url.toString(), setSealed('cv_oauth', { v: verifier, s: state }, cfg.secret, 600));
  } catch (err) {
    return errorResponse(err);
  }
}
