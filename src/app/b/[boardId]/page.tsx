import { Suspense } from "react";
import { BoardlyApp } from "@/components/BoardlyApp";

export const instant = false;

async function BoardPageInner({ params }: { params: Promise<{ boardId: string }> }) {
  const { boardId } = await params;
  return <BoardlyApp initialBoardId={boardId} />;
}

export default function BoardPage({ params }: { params: Promise<{ boardId: string }> }) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-bg-app"><p className="text-sm font-medium text-text-secondary">Loading Boardly…</p></div>}>
      <BoardPageInner params={params} />
    </Suspense>
  );
}
