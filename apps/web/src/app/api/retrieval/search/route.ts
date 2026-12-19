import { NextRequest, NextResponse } from 'next/server';
import { RetrievalAgent } from '@repo/retrieval';
import { checkRateLimit } from '@/lib/rate-limit';
import { getAuthenticatedUser } from '@/lib/server-auth';

export const runtime = 'nodejs';

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export async function POST(request: NextRequest) {
  try {
    const { user, adminClient } = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

    const limitCheck = checkRateLimit(`search:${user.id}`, 30, 60_000);
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: 'Too many search requests. Please wait a moment and try again.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(limitCheck.retryAfterMs / 1000)) } }
      );
    }

    const body = await request.json() as {
      query?: unknown;
      rfpId?: unknown;
      limit?: unknown;
      similarityThreshold?: unknown;
    };
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    if (!query) return NextResponse.json({ error: 'A search query is required.' }, { status: 400 });
    if (query.length > 4000) {
      return NextResponse.json({ error: 'Search query is too long (maximum 4000 characters).' }, { status: 400 });
    }

    const limit = typeof body.limit === 'number' ? Math.min(Math.max(Math.floor(body.limit), 1), 50) : 10;
    const requestedThreshold = typeof body.similarityThreshold === 'number'
      ? Math.min(Math.max(body.similarityThreshold, 0), 1)
      : null;
    const similarityThreshold = requestedThreshold ?? 0.25;
    const rfpId = typeof body.rfpId === 'string' && body.rfpId ? body.rfpId : undefined;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || requiredEnv('NEXT_PUBLIC_SUPABASE_URL');
    const serviceKey = requiredEnv('SUPABASE_SERVICE_ROLE_KEY');

    if (rfpId) {
      const { data: rfp, error: rfpError } = await adminClient
        .from('rfps')
        .select('id, status, chunkCount')
        .eq('id', rfpId)
        .eq('userId', user.id)
        .maybeSingle();
      if (rfpError) throw new Error(rfpError.message);
      if (!rfp) return NextResponse.json({ error: 'RFP not found.' }, { status: 404 });
      if (rfp.chunkCount === 0 || rfp.status !== 'ready') {
        return NextResponse.json({
          query,
          results: [],
          notice: `This document is ${rfp.status} with ${rfp.chunkCount || 0} chunks. Embedding generation might still be in progress.`,
          processingTimeMs: 0,
        });
      }
    }

    const agent = new RetrievalAgent({
      supabaseUrl,
      supabaseServiceKey: serviceKey,
      nvidiaNimApiKey: requiredEnv('NVIDIA_NIM_API_KEY'),
      nvidiaNimEndpoint: requiredEnv('NVIDIA_NIM_ENDPOINT'),
      embeddingModel: requiredEnv('NVIDIA_EMBEDDING_MODEL'),
    });
    const startedAt = Date.now();
    let results = await agent.searchSimilar(query, { userId: user.id, rfpId }, {
      limit,
      similarityThreshold,
    });

    // Adaptive fallback: if no explicit threshold was passed and 0 matches found at 0.25, retry at 0.15
    if (results.length === 0 && requestedThreshold === null) {
      results = await agent.searchSimilar(query, { userId: user.id, rfpId }, {
        limit,
        similarityThreshold: 0.15,
      });
    }

    return NextResponse.json({ query, results, processingTimeMs: Date.now() - startedAt });
  } catch (error) {

    console.error('Retrieval search failed:', error);
    return NextResponse.json({ error: 'Search failed.' }, { status: 422 });
  }
}
