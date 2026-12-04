import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const authError = await requireAdmin(request);
    if (authError) return authError;

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Server DB privileges not configured' }, { status: 500 });
    }

    const { data, error } = await supabaseAdmin
      .from('writeups')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      const msg = error.code === '42501' || /permission denied/i.test(error.message || '')
        ? 'Supabase permission denied: make sure SUPABASE_SERVICE_ROLE_KEY in Vercel is the secret service_role key (not the anon public key).'
        : 'Failed to load writeups';
      return NextResponse.json({ error: msg }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (err: any) {
    console.error('GET /api/admin/writeups error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authError = await requireAdmin(request);
    if (authError) return authError;

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Server DB privileges not configured' }, { status: 500 });
    }

    const body = await request.json();
    const {
      title,
      slug,
      platform = 'HTB',
      difficulty = 'Medium',
      os = 'Linux',
      tags = [],
      summary = '',
      initialAccessVector = '',
      privEscVector = '',
      previewContent = '',
      fullContent = '',
      isRetired = false,
      isProLab = false,
      retirementDate = null,
      points = 20,
      ipAddress = '',
      featured = false,
      unlockPassword = '',
    } = body;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const cleanSlug = (slug || `${platform.toLowerCase()}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`)
      .replace(/^-+|-+$/g, '');

    let passwordHash = null;
    let savedUnlockPassword = null;
    if (unlockPassword && unlockPassword.trim()) {
      savedUnlockPassword = unlockPassword.trim();
      passwordHash = bcrypt.hashSync(savedUnlockPassword, 10);
    }

    const proLabFlag = Boolean(isProLab);
    const row = {
      slug: cleanSlug,
      title,
      platform,
      difficulty,
      os,
      tags: Array.isArray(tags) ? tags : tags.split(',').map((t: string) => t.trim()).filter(Boolean),
      summary,
      initial_access_vector: initialAccessVector,
      priv_esc_vector: privEscVector,
      preview_content: previewContent,
      full_content: fullContent,
      is_pro_lab: proLabFlag,
      is_retired: proLabFlag ? false : Boolean(isRetired),
      retirement_date: retirementDate || null,
      points: Number(points) || 0,
      ip_address: ipAddress || '',
      featured: Boolean(featured),
      password_hash: passwordHash,
      unlock_password: savedUnlockPassword,
      date_published: new Date().toISOString().split('T')[0],
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabaseAdmin
      .from('writeups')
      .upsert(row, { onConflict: 'slug' })
      .select()
      .single();

    if (error) {
      console.error('Upsert writeup error:', error);
      return NextResponse.json({ error: 'Failed to save writeup' }, { status: 500 });
    }

    return NextResponse.json({ success: true, writeup: data }, { status: 201 });
  } catch (err: any) {
    console.error('POST /api/admin/writeups error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
