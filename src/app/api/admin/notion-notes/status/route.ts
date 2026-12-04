import { NextResponse } from 'next/server';
import { getNotesNotionStatus } from '@/lib/sync/notionNotesSync';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const authError = await requireAdmin(request);
    if (authError) return authError;

    const customToken = request.headers.get('x-notion-notes-key');
    const status = await getNotesNotionStatus(customToken);

    return NextResponse.json(status);
  } catch (err: any) {
    return NextResponse.json(
      { connected: false, error: err.message || 'Status check failed' },
      { status: 500 }
    );
  }
}
