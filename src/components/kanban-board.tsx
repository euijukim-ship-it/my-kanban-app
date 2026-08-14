"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Home, Layers3, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Board, BoardColumn, Card } from "@/lib/types";

type KanbanBoardProps = { boardId: string };

export default function KanbanBoard({ boardId }: KanbanBoardProps) {
  const [board, setBoard] = useState<Board | null>(null);
  const [columns, setColumns] = useState<BoardColumn[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const loadBoard = useCallback(async () => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const [{ data: boardData, error: boardError }, { data: columnData, error: columnError }] = await Promise.all([
      supabase.from("boards").select("*").eq("id", boardId).single(),
      supabase
        .from("columns")
        .select("*, cards(*)")
        .eq("board_id", boardId)
        .order("position", { ascending: true })
        .order("position", { referencedTable: "cards", ascending: true }),
    ]);

    if (boardError || columnError) {
      setMessage(`보드를 불러오지 못했습니다: ${(boardError ?? columnError)?.message}`);
    } else {
      setBoard(boardData as Board);
      setColumns((columnData ?? []) as unknown as BoardColumn[]);
    }
    setIsLoading(false);
  }, [boardId]);

  useEffect(() => {
    const load = async () => {
      await Promise.resolve();
      await loadBoard();
    };
    void load();
  }, [loadBoard]);

  const addCard = async (event: FormEvent<HTMLFormElement>, columnId: string) => {
    event.preventDefault();
    const title = drafts[columnId]?.trim();
    if (!title || !supabase) return;

    setActiveCardId(`new-${columnId}`);
    setMessage("");
    const column = columns.find((item) => item.id === columnId);
    const { error } = await supabase.from("cards").insert({
      column_id: columnId,
      title,
      position: column?.cards.length ?? 0,
    });

    if (error) setMessage(`카드를 추가하지 못했습니다: ${error.message}`);
    else {
      setDrafts((current) => ({ ...current, [columnId]: "" }));
      await loadBoard();
    }
    setActiveCardId(null);
  };

  const deleteCard = async (card: Card) => {
    if (!supabase || !window.confirm(`“${card.title}” 카드를 삭제할까요?`)) return;

    setActiveCardId(card.id);
    setMessage("");
    const { error } = await supabase.from("cards").delete().eq("id", card.id);
    if (error) setMessage(`카드를 삭제하지 못했습니다: ${error.message}`);
    else await loadBoard();
    setActiveCardId(null);
  };

  const moveCard = async (card: Card, destination: BoardColumn) => {
    if (!supabase) return;

    setActiveCardId(card.id);
    setMessage("");
    const { error } = await supabase
      .from("cards")
      .update({ column_id: destination.id, position: destination.cards.length })
      .eq("id", card.id);

    if (error) setMessage(`카드를 이동하지 못했습니다: ${error.message}`);
    else await loadBoard();
    setActiveCardId(null);
  };

  if (!isSupabaseConfigured) {
    return <ConfigurationNotice />;
  }

  if (isLoading) {
    return <main className="app-shell"><div className="loading-page"><LoaderCircle className="spin" size={26} /> 보드를 준비하는 중</div></main>;
  }

  if (!board) {
    return (
      <main className="app-shell"><div className="missing-board">
        <Layers3 size={31} />
        <h1>보드를 찾을 수 없어요</h1>
        <p>삭제되었거나 잘못된 주소일 수 있습니다.</p>
        <Link className="button button-dark" href="/"><ArrowLeft size={17} /> 내 보드로</Link>
      </div></main>
    );
  }

  return (
    <main className="app-shell board-page">
      <header className="board-header">
        <Link className="back-link" href="/"><Home size={16} /> 내 보드</Link>
        <div className="board-heading">
          <p className="eyebrow">PROJECT BOARD</p>
          <h1>{board.name}</h1>
        </div>
        <span className="board-progress">{columns.reduce((total, column) => total + column.cards.length, 0)} cards</span>
      </header>

      {message && <p className="notice notice-error board-notice" role="alert">{message}</p>}

      <section className="kanban-columns" aria-label={`${board.name} 작업 흐름`}>
        {columns.map((column, columnIndex) => (
          <article className="kanban-column" key={column.id}>
            <header className="column-header">
              <div><span className={`column-dot dot-${columnIndex % 3}`} /><h2>{column.name}</h2></div>
              <span>{column.cards.length}</span>
            </header>

            <div className="card-stack">
              {column.cards.map((card) => (
                <article className="task-card" key={card.id}>
                  <p>{card.title}</p>
                  {card.description && <small>{card.description}</small>}
                  <div className="task-actions">
                    <div className="move-buttons">
                      {columnIndex > 0 && <button type="button" onClick={() => void moveCard(card, columns[columnIndex - 1])} disabled={activeCardId === card.id} aria-label={`${card.title} 이전 컬럼으로 이동`}><ChevronLeft size={16} /></button>}
                      {columnIndex < columns.length - 1 && <button type="button" onClick={() => void moveCard(card, columns[columnIndex + 1])} disabled={activeCardId === card.id} aria-label={`${card.title} 다음 컬럼으로 이동`}><ChevronRight size={16} /></button>}
                    </div>
                    <button className="delete-card" type="button" onClick={() => void deleteCard(card)} disabled={activeCardId === card.id} aria-label={`${card.title} 삭제`}>
                      {activeCardId === card.id ? <LoaderCircle className="spin" size={15} /> : <Trash2 size={15} />}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <form className="add-card" onSubmit={(event) => void addCard(event, column.id)}>
              <label className="sr-only" htmlFor={`card-${column.id}`}>{column.name}에 카드 추가</label>
              <input
                id={`card-${column.id}`}
                placeholder="새 카드 제목"
                value={drafts[column.id] ?? ""}
                maxLength={140}
                onChange={(event) => setDrafts((current) => ({ ...current, [column.id]: event.target.value }))}
              />
              <button type="submit" disabled={!drafts[column.id]?.trim() || activeCardId === `new-${column.id}`} aria-label={`${column.name}에 카드 추가`}>
                {activeCardId === `new-${column.id}` ? <LoaderCircle className="spin" size={17} /> : <Plus size={17} />}
              </button>
            </form>
          </article>
        ))}
      </section>
    </main>
  );
}

function ConfigurationNotice() {
  return (
    <main className="app-shell"><div className="missing-board">
      <Layers3 size={31} />
      <h1>Supabase 연결이 필요해요</h1>
      <p><code>.env.local</code>에 Supabase URL과 Publishable Key를 설정한 뒤 다시 열어주세요.</p>
      <Link className="button button-dark" href="/"><ArrowLeft size={17} /> 내 보드로</Link>
    </div></main>
  );
}
