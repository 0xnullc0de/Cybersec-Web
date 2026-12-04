import { NextResponse } from 'next/server';
import {
  isAdminAuthConfigured,
  isRequestAdminSessionValid,
  verifyAdminPassword,
  createSessionToken,
  setAdminSessionCookie,
  clearAdminSessionCookie,
} from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const configured = isAdminAuthConfigured();
  const authenticated = configured && isRequestAdminSessionValid(request);
  return NextResponse.json(
    { authenticated, configured },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: Request) {
  try {
    if (!isAdminAuthConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error: 'Server admin credentials are not configured. Set ADMIN_PASSWORD or ADMIN_PASSWORD_HASH in environment variables.',
        },
        { status: 503 }
      );
    }

    const ip = getClientIp(request);
    const rate = checkRateLimit(`admin-auth:${ip}`, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many failed authentication attempts. Retry in ${rate.retryAfterSeconds}s.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => ({}));
    const password = typeof body.password === 'string' ? body.password : '';

    if (!(await verifyAdminPassword(password))) {
      return NextResponse.json(
        { success: false, error: 'Invalid admin passphrase' },
        { status: 401 }
      );
    }

    const token = createSessionToken();
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Failed to create session token' },
        { status: 500 }
      );
    }

    const response = NextResponse.json(
      { success: true, message: 'Authenticated as admin' },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    setAdminSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: 'Authentication error' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json(
    { success: true, message: 'Logged out' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  clearAdminSessionCookie(response);
  return response;
}
