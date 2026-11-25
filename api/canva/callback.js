// GET /api/canva/callback — Canva redirects here after the user approves (or denies) access.
import crypto from 'node:crypto';
import {
  clearSealed, config, getSealed, parseCookies, redirect, tokenCookies, tokenRequest,
} from '../../lib/canva.js';

const back = (status, reason) =>
  `/?canva=${status}${reason ? `&reason=${encodeURIComponent(String(reason).slice(0, 120))}` : ''}`;

function sameState(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}

export async function GET(request) {
  const clear = clearSealed('cv_oauth');
  let cfg;
  try {
    cfg = config();
  } catch (err) {
    return redirect(back('error', err.message), clear);
  }
  const params = new URL(request.url).searchParams;
  if (params.get('error')) return redirect(back('error', params.get('error_description') || params.get('error')), clear);

  const pending = getSealed(parseCookies(request), 'cv_oauth', cfg.secret);
  if (!pending || !sameState(pending.s, params.get('state'))) {
    return redirect(back('error', 'Login session expired or did not match. Try connecting again.'), clear);
  }
  const code = params.get('code');
  if (!code) return redirect(back('error', 'Canva did not return an authorization code'), clear);

  try {
    const tokens = await tokenRequest(
      { grant_type: 'authorization_code', code, code_verifier: pending.v, redirect_uri: cfg.redirectUri },
      cfg,
    );
    return redirect(back('connected'), [...clear, ...tokenCookies(tokens, cfg.secret)]);
  } catch (err) {
    return redirect(back('error', err.message), clear);
  }
}
