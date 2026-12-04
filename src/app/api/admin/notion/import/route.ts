import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { importSingleNotionPage } from '@/lib/sync/notionSync';
import { requireAdmin } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const authError = await requireAdmin(request);
    if (authError) return authError;

    const body = await request.json();
    const { pageId, overrides } = body;

    if (!pageId) {
      return NextResponse.json({ error: 'pageId is required' }, { status: 400 });
    }

    const result = await importSingleNotionPage(pageId, overrides || {});

    if (result.writeup?.slug) {
      try { revalidatePath(`/writeups/${result.writeup.slug}`); } catch (_) {}
    }
    try { revalidatePath('/writeups'); } catch (_) {}
    try { revalidatePath('/'); } catch (_) {}

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Import Notion page error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
