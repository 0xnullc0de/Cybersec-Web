import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const authError = await requireAdmin(request);
    if (authError) return authError;

    if (!supabaseAdmin) {
      return NextResponse.json({ error: "Server DB privileges not configured" }, { status: 500 });
    }

    const { data, error } = await supabaseAdmin
      .from("til_notes")
      .select("*")
      .order("date", { ascending: false })
      .order("display_order", { ascending: false });

    if (error) {
      const msg = error.code === '42501' || /permission denied/i.test(error.message || '')
        ? 'Supabase permission denied: make sure SUPABASE_SERVICE_ROLE_KEY in Vercel is the secret service_role key (not the anon public key).'
        : 'Failed to load TIL notes';
      return NextResponse.json({ error: msg }, { status: 500 });
    }

    const formatted = (data || []).map((row: any) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      category: row.category || "Tooling",
      date: row.date,
      tags: row.tags || [],
      readTime: row.read_time || "3 min read",
      summary: row.summary || "",
      content: row.content || "",
      isLocked: Boolean(row.is_locked),
      unlockPassword: row.unlock_password || "",
      imageUrls: row.image_urls || [],
      notionPageId: row.notion_page_id || undefined,
    }));

    return NextResponse.json(formatted, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
