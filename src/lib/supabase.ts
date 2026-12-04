import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Writeup, Certification, TilNote, Tool } from '@/types';
import { writeups as fallbackWriteups } from '@/data/writeups';
import { certifications as fallbackCerts } from '@/data/certifications';
import { tilNotes as fallbackTilNotes } from '@/data/til';
import { fallbackTools } from '@/data/tools';

const DEFAULT_SUPABASE_URL = 'https://bhtzmnhmdlmsuxivwgua.supabase.co';
const DEFAULT_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJodHptbmhtZGxtc3V4aXZ3Z3VhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg0MDIwNzEsImV4cCI6MjEwMzk3ODA3MX0.ub5aHUHbTpLc6tvzcFVuCp8CE6JpOqXi9NBCDpIXKbg';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

export const supabaseAdmin: SupabaseClient | null = serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

export function isWriteupRetired(row: { is_retired?: boolean; retirement_date?: string | null; is_pro_lab?: boolean; isRetired?: boolean; retirementDate?: string | null; isProLab?: boolean }): boolean {
  if (row.is_pro_lab || row.isProLab) return false;
  return Boolean(row.is_retired || row.isRetired || ((row.retirement_date || row.retirementDate) && new Date((row.retirement_date || row.retirementDate) as string).getTime() <= Date.now()));
}

// Map database row to Writeup type
export function mapDbToWriteup(row: any): Writeup {
  const retired = isWriteupRetired(row);
  return {
    slug: row.slug,
    title: row.title,
    platform: row.platform,
    difficulty: row.difficulty,
    os: row.os,
    tags: row.tags || [],
    datePublished: row.date_published,
    retirementDate: row.retirement_date,
    isRetired: retired,
    isProLab: Boolean(row.is_pro_lab),
    points: row.points || 0,
    ipAddress: row.ip_address || '',
    featured: Boolean(row.featured),
    summary: retired ? (row.summary || '') : '',
    initialAccessVector: retired ? (row.initial_access_vector || '') : '',
    privEscVector: retired ? (row.priv_esc_vector || '') : '',
    previewContent: row.preview_content || '',
    content: retired ? (row.full_content || row.preview_content || '') : '',
    pdfPath: retired ? (row.pdf_path || undefined) : undefined,
    imagePaths: retired ? (row.image_paths || []) : [],
  };
}

// Map database row to Certification type
export function mapDbToCert(row: any): Certification {
  return {
    id: row.id,
    name: row.name,
    fullName: row.full_name,
    issuer: row.issuer,
    date: row.date,
    status: row.status,
    credentialId: row.credential_id || undefined,
    badgeColor: row.badge_color || '#00ff66',
    description: row.description || '',
    skillsCovered: row.skills_covered || [],
    verificationUrl: row.verification_url || undefined,
    isProLab: Boolean(row.is_pro_lab),
    writeupSlug: row.writeup_slug || undefined,
    badgeImagePath: row.badge_image_path || undefined,
  };
}

// Map database row to TilNote type (safe for public consumers)
export function mapDbToTilNote(row: any): TilNote {
  const isLocked = Boolean(row.is_locked);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category || 'Tooling',
    date: row.date,
    tags: row.tags || [],
    readTime: row.read_time || '3 min read',
    summary: row.summary || '',
    content: isLocked ? '' : (row.content || ''),
    isLocked,
    imageUrls: row.image_urls || [],
    notionPageId: row.notion_page_id || undefined,
  };
}

export function sanitizeWriteupForPublic(w: Writeup): Writeup {
  const { password: _pw, ...safe } = w as Writeup & { password?: string };
  if (isWriteupRetired(safe)) {
    return safe;
  }
  return {
    ...safe,
    isRetired: false,
    content: '',
    summary: '',
    initialAccessVector: '',
    privEscVector: '',
    pdfPath: undefined,
    imagePaths: [],
  };
}

/**
 * Fetch all writeups from Supabase.
 * Falls back to static dataset if database query encounters issues.
 */
export async function getWriteups(): Promise<Writeup[]> {
  try {
    const { data, error } = await supabase
      .from('writeups_public')
      .select('*')
      .order('date_published', { ascending: false });

    if (error || !data || data.length === 0) {
      return fallbackWriteups.map(sanitizeWriteupForPublic);
    }

    return data.map(mapDbToWriteup);
  } catch (err) {
    console.error('Error querying writeups from Supabase:', err);
    return fallbackWriteups.map(sanitizeWriteupForPublic);
  }
}

/**
 * Fetch a single writeup by slug from Supabase.
 * For active machines, full_content will be null from writeups_public,
 * requiring password unlock via /api/writeups/[slug]/unlock.
 */
export async function getWriteupBySlug(slug: string): Promise<Writeup | null> {
  try {
    const { data, error } = await supabase
      .from('writeups_public')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error || !data) {
      const fallback = fallbackWriteups.find((w) => w.slug === slug);
      if (!fallback) return null;
      return sanitizeWriteupForPublic(fallback);
    }

    return mapDbToWriteup(data);
  } catch (err) {
    console.error(`Error querying writeup ${slug} from Supabase:`, err);
    const fallback = fallbackWriteups.find((w) => w.slug === slug);
    if (!fallback) return null;
    return sanitizeWriteupForPublic(fallback);
  }
}

/**
 * Fetch all certificates from Supabase.
 */
export async function getCertificates(): Promise<Certification[]> {
  try {
    const { data, error } = await supabase
      .from('certificates')
      .select('*')
      .order('display_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return fallbackCerts;
    }

    return data.map(mapDbToCert);
  } catch (err) {
    console.error('Error querying certificates from Supabase:', err);
    return fallbackCerts;
  }
}

/**
 * Fetch all TIL / Technique notes safely from Supabase (without exposing locked content or secrets).
 */
export async function getTilNotes(): Promise<TilNote[]> {
  try {
    const publicRes = await supabase
      .from('til_notes_public')
      .select('*')
      .order('date', { ascending: false })
      .order('display_order', { ascending: false });

    if (!publicRes.error && publicRes.data && publicRes.data.length > 0) {
      return publicRes.data.map(mapDbToTilNote);
    }

    const client = supabaseAdmin || supabase;
    const { data, error } = await client
      .from('til_notes')
      .select('id, slug, title, category, date, tags, read_time, summary, is_locked, content, image_urls, display_order, created_at, updated_at')
      .order('date', { ascending: false })
      .order('display_order', { ascending: false });

    if (error || !data || data.length === 0) {
      return fallbackTilNotes;
    }

    return data.map(mapDbToTilNote);
  } catch (err) {
    console.error('Error querying til_notes from Supabase:', err);
    return fallbackTilNotes;
  }
}

/**
 * Fetch a single TIL / Technique note by slug safely from Supabase.
 */
export async function getTilNoteBySlug(slug: string): Promise<TilNote | null> {
  try {
    const publicRes = await supabase
      .from('til_notes_public')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (!publicRes.error && publicRes.data) {
      return mapDbToTilNote(publicRes.data);
    }

    const client = supabaseAdmin || supabase;
    const { data } = await client
      .from('til_notes')
      .select('id, slug, title, category, date, tags, read_time, summary, content, image_urls, is_locked, display_order, created_at, updated_at')
      .eq('slug', slug)
      .maybeSingle();

    if (data) {
      return mapDbToTilNote(data);
    }

    const fallback = fallbackTilNotes.find((n) => n.slug === slug);
    return fallback || null;
  } catch (err) {
    console.error(`Error querying til_note ${slug} from Supabase:`, err);
    const fallback = fallbackTilNotes.find((n) => n.slug === slug);
    return fallback || null;
  }
}

// Map database row to Tool type
export function mapDbToTool(row: any): Tool {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    language: row.language || 'Python',
    category: row.category || 'Utility',
    tags: row.tags || [],
    githubUrl: row.github_url || undefined,
    relatedWriteupSlug: row.related_writeup_slug || undefined,
    displayOrder: row.display_order ?? 0,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

/**
 * Fetch all security tools and scripts from Supabase.
 */
export async function getTools(): Promise<Tool[]> {
  try {
    const { data, error } = await supabase
      .from('tools')
      .select('*')
      .order('display_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return fallbackTools;
    }

    return data.map(mapDbToTool);
  } catch (err) {
    console.error('Error querying tools from Supabase:', err);
    return fallbackTools;
  }
}
