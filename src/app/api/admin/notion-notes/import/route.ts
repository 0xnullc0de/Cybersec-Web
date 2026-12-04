import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { importSingleNotionNotePage } from '@/lib/sync/notionNotesSync';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const authError = await requireAdmin(request);
    if (authError) return authError;

    const body = await request.json();
    const { pageId, overrides, notionNotesApiKey, notionToken } = body;

    if (!pageId) {
      return NextResponse.json({ error: 'pageId is required' }, { status: 400 });
    }

    const customNotionToken =
      request.headers.get('x-notion-notes-key') ||
      notionNotesApiKey ||
      notionToken ||
      null;

    const result = await importSingleNotionNotePage(pageId, overrides || {}, customNotionToken);

    try {
      revalidatePath('/til');
      revalidatePath('/til/vault');
      revalidatePath('/');
    } catch (_) {}

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Import Notion note error:', err);
    return NextResponse.json({ error: err.message || 'Import failed' }, { status: 500 });
  }
}
