import { NextRequest, NextResponse } from 'next/server';
import { syncNotionToWriteups } from '@/lib/sync/notionSync';
import { requireAdmin } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const stats = await syncNotionToWriteups();
    return NextResponse.json(stats, { status: stats.success ? 200 : 207 });
  } catch (err: any) {
    console.error('API /api/sync/notion error:', err);
    return NextResponse.json(
      {
        success: false,
        message: 'Fatal error during Notion sync',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  return NextResponse.json({
    endpoint: '/api/sync/notion',
    description: 'POST to trigger Notion-to-Supabase synchronization',
  });
}
