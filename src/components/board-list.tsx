"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Layers3, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Board } from "@/lib/types";

const starterBoards = [
  { name: "제품 개선", accent: "lavender" },
  { name: "콘텐츠 캘린더", accent: "peach" },
  { name: "개인 목표", accent: "mint" },
];

export default function BoardList() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [newBoardName, setNewBoardName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadBoards = useCallback(async () => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const { data, error } = await supabase
      .from("boards")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) setMessage(`보드를 불러오지 못했습니다: ${error.message}`);
    else setBoards(data as Board[]);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const load = async () => {
      await Promise.resolve();
      await loadBoards();
    };
    void load();
  }, [loadBoards]);

  const createBoard = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newBoardName.trim();
    if (!name || !supabase) return;

    setIsSaving(true);
    setMessage("");
    const { data: board, error: boardError } = await supabase
      .from("boards")
      .insert({ name })
      .select()
      .single();

    if (boardError || !board) {
      setMessage(`보드를 만들지 못했습니다: ${boardError?.message ?? "알 수 없는 오류"}`);
      setIsSaving(false);
      return;
    }

    const { error: columnsError } = await supabase.from("columns").insert([
      { board_id: board.id, name: "할 일", position: 0 },
      { board_id: board.id, name: "진행 중", position: 1 },
      { board_id: board.id, name: "완료", position: 2 },
    ]);

    if (columnsError) {
      await supabase.from("boards").delete().eq("id", board.id);
      setMessage(`기본 컬럼을 만들지 못했습니다: ${columnsError.message}`);
    } else {
      setBoards((current) => [board as Board, ...current]);
      setNewBoardName("");
    }
    setIsSaving(false);
  };

  const deleteBoard = async (board: Board) => {
    if (!supabase || !window.confirm(`“${board.name}” 보드와 모든 카드를 삭제할까요?`)) return;

    setMessage("");
    const { error } = await supabase.from("boards").delete().eq("id", board.id);
    if (error) {
      setMessage(`보드를 삭제하지 못했습니다: ${error.message}`);
      return;
    }
    setBoards((current) => current.filter((item) => item.id !== board.id));
  };

  return (
    <main className="app-shell">
      <div className="dot-field" aria-hidden="true" />
      <section className="page-frame board-index">
        <header className="topbar">
          <Link className="brand" href="/" aria-label="Flowboard 홈">
            <span className="brand-mark"><Layers3 size={17} strokeWidth={2.5} /></span>
            <span>flowboard</span>
          </Link>
          <span className="topbar-note">나의 작업 공간</span>
        </header>

        <div className="hero-copy">
          <p className="eyebrow">WORKSPACE</p>
          <h1>오늘, 무엇을<br />움직일까요?</h1>
          <p>아이디어를 작은 카드로 나누고, 한 칸씩 앞으로 옮겨보세요.</p>
        </div>

        <form className="create-board" onSubmit={createBoard}>
          <label className="sr-only" htmlFor="board-name">새 보드 이름</label>
          <input
            id="board-name"
            value={newBoardName}
            onChange={(event) => setNewBoardName(event.target.value)}
            placeholder="새 보드 이름을 입력하세요"
            maxLength={80}
            disabled={!isSupabaseConfigured || isSaving}
          />
          <button className="button button-dark" type="submit" disabled={!isSupabaseConfigured || isSaving || !newBoardName.trim()}>
            {isSaving ? <LoaderCircle className="spin" size={18} /> : <Plus size={18} />}
            보드 만들기
          </button>
        </form>

        {!isSupabaseConfigured && (
          <p className="notice">Supabase 환경 변수를 설정하면 보드를 저장할 수 있습니다.</p>
        )}
        {message && <p className="notice notice-error" role="alert">{message}</p>}

        <section className="board-section" aria-labelledby="my-boards">
          <div className="section-heading">
            <h2 id="my-boards">내 보드</h2>
            {!isLoading && <span>{boards.length}개</span>}
          </div>

          {isLoading ? (
            <div className="loading-state"><LoaderCircle className="spin" size={22} /> 불러오는 중</div>
          ) : boards.length ? (
            <div className="board-grid">
              {boards.map((board, index) => (
                <article className={`board-card accent-${index % 3}`} key={board.id}>
                  <div className="board-card-top">
                    <span className="board-number">{String(index + 1).padStart(2, "0")}</span>
                    <button className="icon-button" type="button" onClick={() => void deleteBoard(board)} aria-label={`${board.name} 삭제`}>
                      <Trash2 size={17} />
                    </button>
                  </div>
                  <Link href={`/board/${board.id}`} className="board-card-link">
                    <h3>{board.name}</h3>
                    <span className="open-board">보드 열기 <ArrowUpRight size={16} /></span>
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-illustration" aria-hidden="true"><span /><span /><span /></div>
              <h3>첫 보드를 만들어보세요</h3>
              <p>작업을 정리할 나만의 공간이 여기에 생깁니다.</p>
            </div>
          )}
        </section>

        {!boards.length && !isLoading && (
          <aside className="inspiration" aria-label="보드 아이디어">
            <p>이렇게 시작해 볼 수 있어요</p>
            <div>{starterBoards.map((board) => <span key={board.name} className={`tag ${board.accent}`}>{board.name}</span>)}</div>
          </aside>
        )}
      </section>
    </main>
  );
}
