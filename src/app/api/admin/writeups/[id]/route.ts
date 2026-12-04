import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authError = await requireAdmin(request);
    if (authError) return authError;

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Server DB privileges not configured' }, { status: 500 });
    }

    const { id } = params;
    const body = await request.json();
    const updates: any = { updated_at: new Date().toISOString() };

    if (body.title !== undefined) updates.title = body.title;
    if (body.summary !== undefined) updates.summary = body.summary;
    if (body.platform !== undefined) updates.platform = body.platform;
    if (body.difficulty !== undefined) updates.difficulty = body.difficulty;
    if (body.os !== undefined) updates.os = body.os;
    if (body.tags !== undefined) {
      updates.tags = Array.isArray(body.tags)
        ? body.tags
        : body.tags.split(',').map((t: string) => t.trim().replace(/^#/, '')).filter(Boolean);
    }
    if (body.initialAccessVector !== undefined || body.initial_access_vector !== undefined) {
      updates.initial_access_vector = body.initialAccessVector ?? body.initial_access_vector;
    }
    if (body.privEscVector !== undefined || body.priv_esc_vector !== undefined) {
      updates.priv_esc_vector = body.privEscVector ?? body.priv_esc_vector;
    }
    if (body.isProLab !== undefined || body.is_pro_lab !== undefined) {
      updates.is_pro_lab = Boolean(body.isProLab ?? body.is_pro_lab);
    }
    if (body.isRetired !== undefined) updates.is_retired = Boolean(body.isRetired);
    if (body.retirementDate !== undefined) updates.retirement_date = body.retirementDate;
    if (body.previewContent !== undefined) updates.preview_content = body.previewContent;
    if (body.fullContent !== undefined) updates.full_content = body.fullContent;
    if (body.featured !== undefined) updates.featured = Boolean(body.featured);

    if (body.unlockPassword !== undefined) {
      if (body.unlockPassword && body.unlockPassword.trim()) {
        const cleanPw = body.unlockPassword.trim();
        updates.unlock_password = cleanPw;
        updates.password_hash = bcrypt.hashSync(cleanPw, 10);
      } else {
        updates.unlock_password = null;
        updates.password_hash = null;
      }
    }

    const { data, error } = await supabaseAdmin
      .from('writeups')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update writeup error:', error);
      return NextResponse.json({ error: 'Failed to update writeup' }, { status: 500 });
    }

    if (data?.slug) {
      try { revalidatePath(`/writeups/${data.slug}`); } catch (_) {}
    }
    try { revalidatePath('/writeups'); } catch (_) {}
    try { revalidatePath('/'); } catch (_) {}

    return NextResponse.json({ success: true, writeup: data });
  } catch (err: any) {
    console.error('PATCH /api/admin/writeups/[id] error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authError = await requireAdmin(request);
    if (authError) return authError;

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Server DB privileges not configured' }, { status: 500 });
    }

    const { id } = params;
    const { error } = await supabaseAdmin.from('writeups').delete().eq('id', id);

    if (error) {
      console.error('Delete writeup error:', error);
      return NextResponse.json({ error: 'Failed to delete writeup' }, { status: 500 });
    }

    try { revalidatePath('/writeups'); } catch (_) {}
    try { revalidatePath('/'); } catch (_) {}

    return NextResponse.json({ success: true, message: 'Writeup deleted' });
  } catch (err: any) {
    console.error('DELETE /api/admin/writeups/[id] error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
