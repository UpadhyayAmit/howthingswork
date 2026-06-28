import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { revalidateTag, unstable_cache } from 'next/cache';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { comments } from '@/lib/db/schema';

export const dynamic = 'force-dynamic';

function getCachedComments(slug: string) {
  return unstable_cache(
    async () => db.select().from(comments).where(eq(comments.pageSlug, slug)).orderBy(desc(comments.createdAt)),
    ['comments', slug],
    { revalidate: 60, tags: [`comments:${slug}`] },
  )();
}

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('slug');
  if (!slug) return NextResponse.json({ error: 'Missing slug' }, { status: 400 });

  const rows = await getCachedComments(slug);
  return NextResponse.json({ comments: rows });
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = (await req.json()) as { slug?: string; body?: string };
  const slug = body.slug?.trim();
  const commentBody = body.body?.trim();

  if (!slug || !commentBody) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  if (commentBody.length > 2000) return NextResponse.json({ error: 'Comment is too long' }, { status: 400 });

  const user = await currentUser();
  const userName = user?.username ?? user?.firstName ?? user?.primaryEmailAddress?.emailAddress?.split('@')[0] ?? 'Reader';
  const userAvatar = user?.imageUrl ?? null;

  const [comment] = await db
    .insert(comments)
    .values({ pageSlug: slug, userId, userName, userAvatar, body: commentBody })
    .returning();

  revalidateTag(`comments:${slug}`, 'max');
  return NextResponse.json({ comment });
}

export async function DELETE(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isFinite(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

  const [comment] = await db.select({ pageSlug: comments.pageSlug }).from(comments).where(and(eq(comments.id, id), eq(comments.userId, userId)));
  await db.delete(comments).where(and(eq(comments.id, id), eq(comments.userId, userId)));
  if (comment?.pageSlug) revalidateTag(`comments:${comment.pageSlug}`, 'max');
  return NextResponse.json({ ok: true });
}
