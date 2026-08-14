"use client";

import { use } from "react";
import KanbanBoard from "@/components/kanban-board";

export default function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return <KanbanBoard boardId={id} />;
}
