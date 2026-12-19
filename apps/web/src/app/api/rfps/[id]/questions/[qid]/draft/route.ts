import { NextRequest, NextResponse } from 'next/server';
import { RetrievalAgent } from '@repo/retrieval';
import { DraftingAgent } from '@repo/drafting';
import { calculateExplainableConfidence, routeForReview } from '@repo/orchestrator';
import { getAuthenticatedUser } from '@/lib/server-auth';
import { checkRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 60;

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; qid: string } }
) {
  try {
    const { user, adminClient } = await getAuthenticatedUser(request);

    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const limit = checkRateLimit(`draft:${user.id}`, 12, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many draft requests. Please wait a moment and try again.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(limit.retryAfterMs / 1000)) } }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || requiredEnv('NEXT_PUBLIC_SUPABASE_URL');
    const serviceKey = requiredEnv('SUPABASE_SERVICE_ROLE_KEY');

    // Verify RFP belongs to user
    const { data: rfp, error: rfpError } = await adminClient
      .from('rfps')
      .select('id, userId, status, chunkCount')
      .eq('id', params.id)
      .eq('userId', user.id)
      .maybeSingle();

    if (rfpError) throw new Error(rfpError.message);
    if (!rfp) return NextResponse.json({ error: 'RFP not found.' }, { status: 404 });
    if (rfp.status !== 'ready' || rfp.chunkCount === 0) {
      return NextResponse.json(
        { error: 'This document has no indexed text chunks. Reprocess a text-based document before drafting.' },
        { status: 422 }
      );
    }

    // Load question from DB
    const { data: question, error: questionError } = await adminClient
      .from('questions')
      .select('id, question_text, question_type, section')
      .eq('id', params.qid)
      .eq('rfp_id', params.id)
      .maybeSingle();

    if (questionError) throw new Error(questionError.message);
    if (!question) return NextResponse.json({ error: 'Question not found.' }, { status: 404 });

    // 1. Retrieve matching chunks
    const retrievalAgent = new RetrievalAgent({
      supabaseUrl,
      supabaseServiceKey: serviceKey,
      nvidiaNimApiKey: process.env.NVIDIA_NIM_API_KEY || '',
      nvidiaNimEndpoint: process.env.NVIDIA_NIM_ENDPOINT || '',
      embeddingModel: requiredEnv('NVIDIA_EMBEDDING_MODEL'),
    });

    let retrievalResult = await retrievalAgent.retrieveContext(
      question.question_text,
      { userId: user.id, rfpId: params.id },
      { limit: 5, similarityThreshold: 0.2 }
    );

    // The uploaded document is usually not answering the question directly,
    // so fall back to the closest chunks when the initial threshold finds none.
    if (retrievalResult.results.length === 0) {
      retrievalResult = await retrievalAgent.retrieveContext(
        question.question_text,
        { userId: user.id, rfpId: params.id },
        { limit: 5, similarityThreshold: 0 }
      );
    }
    if (retrievalResult.results.length === 0) {
      return NextResponse.json(
        { error: 'No indexed text sections were found for this question.' },
        { status: 422 }
      );
    }

    // 2. Draft the answer
    const draftingAgent = new DraftingAgent({
      supabaseUrl,
      supabaseServiceKey: serviceKey,
      nvidiaNimApiKey: process.env.NVIDIA_NIM_API_KEY || '',
      nvidiaNimEndpoint: process.env.NVIDIA_NIM_ENDPOINT || '',
      nvidiaNimModel: requiredEnv('NVIDIA_LLM_MODEL'),
      fallbackModel: process.env.NVIDIA_LLM_FALLBACK_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b',
      maxTokens: 1024,
      temperature: 0.2,
    });

    const draftResult = await draftingAgent.generateAnswer({
      question: question.question_text,
      questionId: question.id,
      rfpId: params.id,
      contextChunks: retrievalResult.results,
      questionType: question.question_type,
      lengthPreference: 'standard',
    });

    if (!draftResult.success || !draftResult.data) {
      throw new Error(draftResult.error || 'Failed to generate answer.');
    }

    const { answer } = draftResult.data;

    // 3. Explainable confidence calculation & review routing
    const confidenceBreakdown = calculateExplainableConfidence(
      answer.generatedAnswer,
      retrievalResult.results,
      question.question_type
    );

    const reviewDecision = routeForReview(
      { confidenceScore: confidenceBreakdown.total },
      { confidenceThreshold: 70, alwaysReviewSensitive: true },
      question.question_type === 'security' || question.question_type === 'legal'
    );

    // 4. Update the answer status & confidence in DB
    const { error: updateError } = await adminClient
      .from('answers')
      .update({
        confidenceScore: confidenceBreakdown.total,
        status: reviewDecision.status,
      })
      .eq('id', answer.id)
      .eq('rfpId', params.id);

    if (updateError) throw new Error(updateError.message);

    return NextResponse.json({
      answer: {
        ...answer,
        confidenceScore: confidenceBreakdown.total,
        status: reviewDecision.status,
      },
      confidenceBreakdown,
      reviewDecision,
      sources: draftResult.data.sources,
    });
  } catch (error) {
    console.error('Drafting question answer failed:', error);
    return NextResponse.json(
      { error: 'Draft generation failed. Please try again.' },
      { status: 500 }
    );
  }
}
