import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';

export const ADMIN_COOKIE_NAME = 'admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

interface SessionPayload {
  role: 'admin';
  iat: number;
  exp: number;
}

/**
 * Checks whether admin authentication has been properly configured via env vars.
 * Never falls back to hardcoded default passwords.
 */
export function isAdminAuthConfigured(): boolean {
  return Boolean(
    (process.env.ADMIN_PASSWORD_HASH && process.env.ADMIN_PASSWORD_HASH.trim()) ||
    (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim())
  );
}

/**
 * Derives the HMAC signing key for admin session cookies from server-only secrets.
 * Returns null if no secret material is available (fail closed).
 */
function getSigningSecret(): string | null {
  if (process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.trim().length >= 16) {
    return process.env.ADMIN_SESSION_SECRET.trim();
  }

  const material = [
    process.env.ADMIN_PASSWORD_HASH?.trim(),
    process.env.ADMIN_PASSWORD?.trim(),
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  ]
    .filter(Boolean)
    .join(':');

  if (!material) return null;

  return crypto
    .createHmac('sha256', '0xnullc0de-admin-session-key-derivation')
    .update(material)
    .digest('hex');
}

function constantTimeEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Verifies a submitted password against ADMIN_PASSWORD_HASH (bcrypt) or ADMIN_PASSWORD.
 */
export async function verifyAdminPassword(submitted: string): Promise<boolean> {
  if (!submitted || typeof submitted !== 'string') return false;

  const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (envHash) {
    try {
      return await bcrypt.compare(submitted, envHash);
    } catch {
      return false;
    }
  }

  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass) {
    return constantTimeEquals(submitted, envPass);
  }

  return false;
}

export function createSessionToken(): string | null {
  const secret = getSigningSecret();
  if (!secret) return null;

  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    role: 'admin',
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token || typeof token !== 'string') return false;
  const secret = getSigningSecret();
  if (!secret) return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return false;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const bufProvided = Buffer.from(providedSig, 'utf-8');
  const bufExpected = Buffer.from(expectedSig, 'utf-8');
  if (bufProvided.length !== bufExpected.length || !crypto.timingSafeEqual(bufProvided, bufExpected)) {
    return false;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf-8')) as SessionPayload;
    const now = Math.floor(Date.now() / 1000);
    return payload.role === 'admin' && typeof payload.exp === 'number' && payload.exp > now;
  } catch {
    return false;
  }
}

function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function setAdminSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearAdminSessionCookie(response: NextResponse): void {
  response.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // Non-browser clients or same-origin without Origin header
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

/**
 * Checks if the incoming request is authenticated as admin via:
 * 1. Signed HttpOnly `admin_session` cookie (+ same-origin check on state-changing methods)
 * 2. Optional `x-admin-key` header (constant-time check, no hardcoded fallback)
 *
 * Returns null if authorized, or a NextResponse (401/403/503) to return immediately.
 */
export async function requireAdmin(request: Request): Promise<NextResponse | null> {
  if (!isAdminAuthConfigured()) {
    return NextResponse.json(
      { error: 'Admin authentication is not configured on the server (set ADMIN_PASSWORD or ADMIN_PASSWORD_HASH).' },
      { status: 503 }
    );
  }

  // 1. Check signed HttpOnly session cookie
  const cookieToken = parseCookieHeader(request.headers.get('cookie'), ADMIN_COOKIE_NAME);
  if (cookieToken && verifySessionToken(cookieToken)) {
    const method = request.method.toUpperCase();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !isSameOriginRequest(request)) {
      return NextResponse.json({ error: 'Forbidden: cross-origin request rejected' }, { status: 403 });
    }
    return null;
  }

  // 2. Fallback for CLI/API automation via x-admin-key header
  const headerKey = request.headers.get('x-admin-key');
  if (headerKey && (await verifyAdminPassword(headerKey))) {
    return null;
  }

  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export function isRequestAdminSessionValid(request: Request): boolean {
  if (!isAdminAuthConfigured()) return false;
  const cookieToken = parseCookieHeader(request.headers.get('cookie'), ADMIN_COOKIE_NAME);
  return verifySessionToken(cookieToken);
}
