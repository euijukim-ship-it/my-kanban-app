export type Board = {
  id: string;
  name: string;
  created_at: string;
};

export type Card = {
  id: string;
  column_id: string;
  title: string;
  description: string | null;
  position: number;
  created_at: string;
};

export type BoardColumn = {
  id: string;
  board_id: string;
  name: string;
  position: number;
  created_at: string;
  cards: Card[];
};
