import { NextResponse } from 'next/server';
import { listNotionPages } from '@/lib/sync/notionSync';
import { supabase, supabaseAdmin } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const authError = await requireAdmin(request);
    if (authError) return authError;

    const pages = await listNotionPages();

    const client = supabaseAdmin || supabase;
    // Check which pages are already in Supabase
    const { data: existing } = await client
      .from('writeups')
      .select('slug, title, notion_page_id, is_pro_lab');

    const existingMap = new Map();
    (existing || []).forEach((w: any) => {
      if (w.notion_page_id) existingMap.set(w.notion_page_id, w);
    });

    const enriched = pages.map((p) => {
      const match = existingMap.get(p.id);
      return {
        ...p,
        alreadySynced: Boolean(match),
        syncedSlug: match?.slug || null,
        isProLab: match?.is_pro_lab || false,
      };
    });

    return NextResponse.json({
      pages: enriched,
      count: enriched.length,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
