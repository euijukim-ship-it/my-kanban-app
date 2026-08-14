# Flowboard

Supabase와 Next.js로 만든 팀 프로젝트용 Kanban 보드입니다. 보드를 만들면 `할 일`, `진행 중`, `완료` 기본 컬럼이 자동으로 생성되며, 카드를 추가·이동·삭제할 수 있습니다.

## 기술 스택

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Supabase (PostgreSQL)
- Vercel (배포 예정)

## 시작하기

1. 의존성을 설치합니다.

   ```bash
   npm install
   ```

2. 프로젝트 루트에 `.env.local`을 만들고 Supabase 연결 정보를 설정합니다.

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
   ```

3. 개발 서버를 실행합니다.

   ```bash
   npm run dev
   ```

4. 브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다.

## 주요 기능

- 보드 생성, 조회, 삭제
- 보드 생성 시 기본 3개 컬럼 자동 생성
- 동적 라우팅: `/board/[id]`
- 카드 생성, 삭제
- 이전/다음 컬럼으로 카드 이동
- 데이터베이스 외래 키와 `ON DELETE CASCADE`를 사용한 연쇄 삭제

> 학습 목적상 Supabase RLS를 비활성화했습니다. 실제 서비스에서는 RLS를 활성화하고 인증·정책을 반드시 설정하세요.
