import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';

const newsSeed = [
  {
    id: 1,
    category: '공지',
    title: '플랫폼 개편 안내: 소식 중심 UI로 전환',
    summary: '기존 호스팅 관리 중심 화면에서 소식 중심 포털 형태로 전환되었습니다.',
    date: '2026-03-07'
  },
  {
    id: 2,
    category: '업데이트',
    title: '모바일/태블릿 반응형 레이아웃 강화',
    summary: '핸드폰, 태블릿, 데스크톱에서 동일한 경험을 제공하도록 레이아웃을 재정비했습니다.',
    date: '2026-03-07'
  },
  {
    id: 3,
    category: '소식',
    title: '다크/화이트 테마 전환 애니메이션 적용',
    summary: '테마 변경 시 자연스럽게 색상과 그림자가 전환되도록 개선했습니다.',
    date: '2026-03-06'
  },
  {
    id: 4,
    category: '이벤트',
    title: '운영진 공지: 다음 주 정기 소식 브리핑',
    summary: '다음 주 월요일 오전 10시, 주요 운영 소식과 계획이 공개됩니다.',
    date: '2026-03-05'
  }
];

const ACCESS_PASSWORD = import.meta.env.VITE_SITE_PASS || '';
const PASS_KEY = 'platform_site_pass';

function App() {
  const initialAuthed = !ACCESS_PASSWORD || sessionStorage.getItem(PASS_KEY) === ACCESS_PASSWORD;
  const [authorized, setAuthorized] = useState(initialAuthed);
  const [theme, setTheme] = useState('light');
  const [news, setNews] = useState(newsSeed);
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return news;
    return news.filter(n =>
      n.title.toLowerCase().includes(query) ||
      n.summary.toLowerCase().includes(query) ||
      n.category.toLowerCase().includes(query)
    );
  }, [q, news]);

  if (!authorized) {
    return (
      <div className={`app ${theme}`}>
        <style>{`
          body { margin: 0; }
          .gate {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #030712;
            color: #f1f5f9;
            font-family: Pretendard, 'Apple SD Gothic Neo', sans-serif;
          }
          .gate-card {
            width: 320px;
            border: 1px solid #1f2937;
            border-radius: 16px;
            padding: 20px;
            background: rgba(15,23,42,.9);
            box-shadow: 0 20px 40px rgba(0,0,0,.45);
          }
          .gate-card h3 { margin-top: 0; }
          .gate-card input, .gate-card button {
            width: 100%;
            padding: 10px 12px;
            border-radius: 10px;
            border: 1px solid #334155;
            margin-top: 10px;
            background: #0f172a;
            color: #e2e8f0;
          }
          .gate-card button {
            cursor: pointer;
            font-weight: 700;
            background: linear-gradient(135deg,#2563eb,#7c3aed);
            border: none;
          }
        `}</style>
        <div className="gate">
          <div className="gate-card">
            <h3>접속 비밀번호 입력</h3>
            <p style={{ fontSize: '13px', color: '#94a3b8' }}>관리자가 공유한 비밀번호를 입력하세요.</p>
            <input type="password" id="gatePass" placeholder="Password" />
            <button onClick={() => {
              const val = document.getElementById('gatePass')?.value || '';
              if (val === ACCESS_PASSWORD) {
                sessionStorage.setItem(PASS_KEY, ACCESS_PASSWORD);
                setAuthorized(true);
              } else {
                alert('비밀번호가 올바르지 않습니다.');
              }
            }}>접속</button>
          </div>
        </div>
      </div>
    );
  }

  const toggleTheme = () => setTheme(prev => (prev === 'light' ? 'dark' : 'light'));

  const addDemoNews = () => {
    const today = new Date().toISOString().slice(0, 10);
    const id = Date.now();
    setNews(prev => [
      {
        id,
        category: '속보',
        title: '신규 공지 등록: 소식 모듈 테스트 성공',
        summary: '데모 소식이 자동으로 상단에 추가되었습니다. 실제 API 연동 시 DB 기반으로 변경 가능합니다.',
        date: today
      },
      ...prev
    ]);
  };

  return (
    <div className={`app ${theme}`}>
      <style>{`
        :root {
          --bg: #f8fafc;
          --bg-soft: #ffffff;
          --text: #0f172a;
          --muted: #475569;
          --card: #ffffff;
          --border: #dbe3f0;
          --accent: #2563eb;
          --accent2: #7c3aed;
        }
        .app.dark {
          --bg: #020617;
          --bg-soft: #0f172a;
          --text: #e2e8f0;
          --muted: #94a3b8;
          --card: #111827;
          --border: #243244;
          --accent: #60a5fa;
          --accent2: #a78bfa;
        }
        * { box-sizing: border-box; }
        body { margin: 0; }
        .app {
          min-height: 100vh;
          color: var(--text);
          background:
            radial-gradient(circle at 10% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 36%),
            radial-gradient(circle at 90% 5%, color-mix(in srgb, var(--accent2) 18%, transparent), transparent 34%),
            linear-gradient(180deg, var(--bg) 0%, var(--bg-soft) 100%);
          transition: background .35s ease, color .35s ease;
          font-family: Pretendard, 'Apple SD Gothic Neo', sans-serif;
        }
        .wrap { max-width: 1120px; margin: 0 auto; padding: 18px 16px 32px; }
        .topbar {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          border: 1px solid var(--border); background: var(--card); border-radius: 16px; padding: 14px 16px;
          box-shadow: 0 12px 28px rgba(0,0,0,.08);
          transition: all .35s ease;
        }
        .brand h1 { margin: 0; font-size: clamp(1.05rem,2.3vw,1.45rem); }
        .brand p { margin: 4px 0 0; color: var(--muted); font-size: .92rem; }
        .btn {
          border: 1px solid var(--border); background: var(--card); color: var(--text);
          padding: 10px 12px; border-radius: 12px; cursor: pointer; font-weight: 700;
          transition: all .28s ease;
        }
        .btn.primary { background: linear-gradient(135deg,var(--accent),var(--accent2)); border: none; color: #fff; }
        .hero {
          margin-top: 14px; border: 1px solid var(--border); border-radius: 20px; padding: clamp(18px, 4vw, 34px);
          background: var(--card); box-shadow: 0 14px 34px rgba(0,0,0,.08);
          transition: all .35s ease;
        }
        .hero h2 { margin: 0; line-height: 1.2; font-size: clamp(1.4rem, 4.2vw, 2.45rem); }
        .hero h2 span { color: var(--accent); }
        .hero p { color: var(--muted); max-width: 760px; margin-top: 10px; }
        .quick { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
        .quick a {
          text-decoration: none; color: #fff; background: linear-gradient(130deg,var(--accent),var(--accent2));
          padding: 10px 14px; border-radius: 12px; font-weight: 700;
        }
        .section {
          margin-top: 14px; border: 1px solid var(--border); border-radius: 16px; background: var(--card);
          padding: 16px; transition: all .35s ease;
        }
        .section-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
        .section h3 { margin: 0; }
        .search {
          margin-top: 10px; width: 100%; border: 1px solid var(--border); border-radius: 12px;
          padding: 10px 12px; background: var(--bg-soft); color: var(--text);
          transition: all .3s ease;
        }
        .grid {
          margin-top: 12px;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }
        .card {
          border: 1px solid var(--border); border-radius: 14px; padding: 12px;
          background: color-mix(in srgb, var(--card) 88%, transparent);
          backdrop-filter: blur(6px);
          transition: transform .2s ease, border-color .2s ease;
        }
        .card:hover { transform: translateY(-2px); border-color: var(--accent); }
        .meta { color: var(--muted); font-size: .85rem; margin-bottom: 6px; }
        .title { margin: 0; font-size: 1rem; line-height: 1.35; }
        .summary { margin: 8px 0 0; color: var(--muted); font-size: .92rem; }
        .foot { margin-top: 18px; color: var(--muted); text-align: center; font-size: .9rem; }

        @media (max-width: 940px) {
          .grid { grid-template-columns: repeat(2, minmax(0,1fr)); }
        }
        @media (max-width: 640px) {
          .topbar { flex-direction: column; align-items: flex-start; }
          .grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="wrap">
        <header className="topbar">
          <div className="brand">
            <h1>로블계 반대단 공식</h1>
            <p></p>
          </div>
          <button className="btn" onClick={toggleTheme}>
            {theme === 'light' ? '🌙 다크' : '☀️ 화이트'}
          </button>
        </header>

        <section className="hero">
          <h2>소개</h2>
          <p>
           로블계 반대단은 논란있는 유튜버의 자료를 수집 및 영상으로 만들어 업로들합니다.
          </p>
          <div className="quick">
            <a href="#news">소식 바로가기</a>
            <a href="#contact">문의 바로가기</a>
          </div>
        </section>

        <section id="notice" className="section">
          <h3>안내</h3>
          <p style={{ marginTop: 8, color: 'var(--muted)' }}>
            본 페이지는 소식 전달에 집중된 구성입니다. 필요 시 관리자 글쓰기/API 연동 형태로 확장 가능합니다.
          </p>
        </section>

        <section id="news" className="section">
          <div className="section-head">
            <h3>최신 소식</h3>
            <button className="btn primary" onClick={addDemoNews}>데모 소식 추가</button>
          </div>
          <input className="search" placeholder="소식 검색 (제목/요약/카테고리)" value={q} onChange={e => setQ(e.target.value)} />

          <div className="grid">
            {filtered.map(item => (
              <article key={item.id} className="card">
                <div className="meta">{item.category} · {item.date}</div>
                <h4 className="title">{item.title}</h4>
                <p className="summary">{item.summary}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="contact" className="section">
          <h3>문의</h3>
          <p style={{ color: 'var(--muted)', marginTop: 8 }}>r.i.a@ria.pe.kr · 015-8504-8911</p>
        </section>

        <footer className="foot">© 2026 로블계 반대단 공식</footer>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
