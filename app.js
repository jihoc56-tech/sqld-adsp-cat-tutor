const STORAGE_KEYS = {
  theme: "nyanko_theme",
  wrong: "nyanko_wrong_notes",
};

const MOOD_TEXT = {
  idle: "공부할 준비 됐다냥!",
  thinking: "열심히 생각 중이다냥...",
  happy: "정답이다냥! 최고다옹!",
  sad: "아쉽다냥... 오답노트에 저장했다냥.",
  strict: "공부 범위 밖 질문은 안 된다냥!",
  excited: "문제 출제 시작! 집중하라냥!",
};

const state = {
  subject: "SQLD",
  emotion: "idle",
  theme: localStorage.getItem(STORAGE_KEYS.theme) || "light",
  wrongNotes: JSON.parse(localStorage.getItem(STORAGE_KEYS.wrong) || "[]"),
  history: [],
};

// 6종 표정 SVG 고양이
function getCatSVG(emotion = "idle") {
  const faces = {
    idle: `
      <circle cx="42" cy="58" r="4" fill="var(--cat-stroke)"/>
      <circle cx="78" cy="58" r="4" fill="var(--cat-stroke)"/>
      <path d="M54 70 Q60 75 66 70" fill="none" stroke="var(--cat-stroke)" stroke-width="3" stroke-linecap="round"/>
    `,
    thinking: `
      <circle cx="42" cy="57" r="3.5" fill="var(--cat-stroke)"/>
      <circle cx="78" cy="57" r="3.5" fill="var(--cat-stroke)"/>
      <path d="M53 72 L67 70" fill="none" stroke="var(--cat-stroke)" stroke-width="3" stroke-linecap="round"/>
      <text x="86" y="34" font-size="16" font-weight="700" fill="var(--cat-stroke)">?</text>
    `,
    happy: `
      <path d="M35 60 Q42 52 49 60" fill="none" stroke="var(--cat-stroke)" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M71 60 Q78 52 85 60" fill="none" stroke="var(--cat-stroke)" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M50 69 Q60 79 70 69" fill="none" stroke="var(--cat-stroke)" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="32" cy="67" rx="6" ry="3.5" fill="var(--cat-cheek)"/>
      <ellipse cx="88" cy="67" rx="6" ry="3.5" fill="var(--cat-cheek)"/>
    `,
    sad: `
      <path d="M35 55 L48 61" fill="none" stroke="var(--cat-stroke)" stroke-width="3" stroke-linecap="round"/>
      <path d="M85 55 L72 61" fill="none" stroke="var(--cat-stroke)" stroke-width="3" stroke-linecap="round"/>
      <circle cx="42" cy="62" r="2.8" fill="var(--cat-stroke)"/>
      <circle cx="78" cy="62" r="2.8" fill="var(--cat-stroke)"/>
      <path d="M53 75 Q60 69 67 75" fill="none" stroke="var(--cat-stroke)" stroke-width="3" stroke-linecap="round"/>
    `,
    strict: `
      <path d="M34 52 L49 58" fill="none" stroke="var(--cat-stroke)" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M86 52 L71 58" fill="none" stroke="var(--cat-stroke)" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="42" cy="60" r="3.5" fill="var(--cat-stroke)"/>
      <circle cx="78" cy="60" r="3.5" fill="var(--cat-stroke)"/>
      <path d="M54 73 L66 73" fill="none" stroke="var(--cat-stroke)" stroke-width="3.2" stroke-linecap="round"/>
    `,
    excited: `
      <polygon points="42,50 44,56 50,56 45,60 47,66 42,62 37,66 39,60 34,56 40,56" fill="var(--cat-stroke)"/>
      <polygon points="78,50 80,56 86,56 81,60 83,66 78,62 73,66 75,60 70,56 76,56" fill="var(--cat-stroke)"/>
      <path d="M52 70 Q60 78 68 70" fill="none" stroke="var(--cat-stroke)" stroke-width="3" stroke-linecap="round"/>
    `,
  };

  return `
    <svg viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M26 42 L20 14 L46 28 Q60 24 74 28 L100 14 L94 42 Q104 54 100 70 Q94 90 60 90 Q26 90 20 70 Q16 54 26 42 Z"
            fill="var(--cat-fill)" stroke="var(--cat-stroke)" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M12 60 L26 62 M12 69 L26 68 M94 62 L108 60 M94 68 L108 69"
            stroke="var(--cat-stroke)" stroke-width="2.2" stroke-linecap="round"/>
      <polygon points="56,64 64,64 60,68" fill="var(--cat-stroke)"/>
      ${faces[emotion] || faces.idle}
    </svg>
  `;
}

function setEmotion(emotion) {
  state.emotion = emotion;
  document.getElementById("catAvatarDesktop").innerHTML = getCatSVG(emotion);
  document.getElementById("catAvatarMobile").innerHTML = getCatSVG(emotion);
  document.getElementById("catMoodText").textContent = MOOD_TEXT[emotion] || MOOD_TEXT.idle;
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_KEYS.theme, theme);
  document.querySelectorAll("[data-theme-btn]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.themeBtn === theme);
  });
}

function addMessage(role, text) {
  const feed = document.getElementById("chatFeed");
  const el = document.createElement("div");
  el.className = `msg ${role}`;
  el.textContent = text;
  feed.appendChild(el);
  feed.scrollTop = feed.scrollHeight;
  return el;
}

function saveWrongNote(item) {
  state.wrongNotes.unshift({
    id: Date.now() + Math.random(),
    subject: state.subject,
    ...item,
  });
  localStorage.setItem(STORAGE_KEYS.wrong, JSON.stringify(state.wrongNotes));
  renderWrongNotes();
}

function renderWrongNotes() {
  const list = document.getElementById("wrongList");
  const badge = document.getElementById("wrongCountBadge");
  badge.textContent = state.wrongNotes.length;

  if (!state.wrongNotes.length) {
    list.innerHTML = `<div class="wrong-item"><p>아직 저장된 오답이 없다냥. 완벽하다옹!</p></div>`;
    return;
  }

  list.innerHTML = state.wrongNotes
    .map(
      (n) => `
      <div class="wrong-item">
        <div class="wrong-item-top">
          <span>${n.subject}</span>
          <button class="chip-btn" onclick="deleteWrongNote(${n.id})">삭제</button>
        </div>
        <strong>${n.q}</strong>
        <p class="subtitle">정답: ${n.options[n.answer]}</p>
        <p style="font-size:0.84rem;">${n.explain}</p>
      </div>
    `
    )
    .join("");
}

window.deleteWrongNote = function (id) {
  state.wrongNotes = state.wrongNotes.filter((n) => n.id !== id);
  localStorage.setItem(STORAGE_KEYS.wrong, JSON.stringify(state.wrongNotes));
  renderWrongNotes();
};

// 공통 API 호출 함수
async function callTutorAPI({ mode, message = "", quizCount = 3 }) {
  setEmotion("thinking");

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject: state.subject,
        mode,
        message,
        quizCount,
        history: state.history.slice(-6),
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setEmotion("sad");
      addMessage("bot", data.reply || "오류가 발생했다냥. 잠시 후 다시 시도해줘!");
      return null;
    }

    setEmotion(data.mood || data.emotion || "idle");
    return data;
  } catch (err) {
    setEmotion("sad");
    addMessage("bot", "서버와 연결되지 않았다냥! Vercel 배포 주소를 확인해줘.");
    return null;
  }
}

// 실제 AI 문제 · 모의고사 생성
async function renderDemoQuiz(type, count) {
  const label = type === "mock" ? `${state.subject} 모의고사` : `${state.subject} 연관 개념 문제`;
  const loadingMsg = addMessage("bot", `${label} ${count}문제를 출제 중이다냥...`);

  const data = await callTutorAPI({ mode: type, quizCount: count });
  loadingMsg.remove();
  if (!data) return;

  const wrapper = addMessage("bot", data.reply || `${label} ${count}문제다냥! 풀어보자옹.`);

  // 백엔드 응답 키(quizzes, question, answerIndex, explanation)를 기존 구조에 맞게 통일
  const rawQuizzes = Array.isArray(data.quizzes)
    ? data.quizzes
    : Array.isArray(data.quiz)
    ? data.quiz
    : [];

  const normalizedQuizzes = rawQuizzes.map((item) => ({
    q: item.question || item.q || "문제 내용 없음",
    options: Array.isArray(item.options) ? item.options : [],
    answer: Number.isFinite(Number(item.answerIndex))
      ? Number(item.answerIndex)
      : Number(item.answer) || 0,
    explain: item.explanation || item.explain || "",
  }));

  normalizedQuizzes.forEach((qData, qIdx) => {
    const card = document.createElement("div");
    card.className = "quiz-card";
    card.innerHTML = `<strong>[Q${qIdx + 1}] ${qData.q}</strong>`;

    const optWrap = document.createElement("div");
    optWrap.className = "quiz-options";

    let solved = false;
    qData.options.forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.className = "quiz-opt";
      btn.textContent = `${idx + 1}. ${opt}`;
      btn.onclick = () => {
        if (solved) return;
        solved = true;
        if (idx === qData.answer) {
          btn.classList.add("correct");
          setEmotion("happy");
        } else {
          btn.classList.add("wrong");
          if (optWrap.children[qData.answer]) {
            optWrap.children[qData.answer].classList.add("correct");
          }
          setEmotion("sad");
          saveWrongNote(qData);
        }
        const ex = document.createElement("p");
        ex.className = "quiz-explain";
        ex.textContent = `해설: ${qData.explain}`;
        card.appendChild(ex);
      };
      optWrap.appendChild(btn);
    });

    card.appendChild(optWrap);
    wrapper.appendChild(card);
  });
}

// 실제 AI 학습 챗봇 응답
async function handleDemoReply(input) {
  state.history.push({ role: "user", text: input });

  const loadingMsg = addMessage("bot", "생각 중이다냥...");
  const data = await callTutorAPI({ mode: "chat", message: input });
  loadingMsg.remove();
  if (!data) return;

  state.history.push({ role: "model", text: data.reply });
  addMessage("bot", data.reply);
}

// 이벤트 연결
document.addEventListener("DOMContentLoaded", () => {
  applyTheme(state.theme);
  setEmotion("idle");
  renderWrongNotes();
  addMessage("bot", "안녕하다냥! SQLD / ADsP 전담 고양이 튜터다옹.\n왼쪽(또는 모바일 메뉴)에서 과목, 화이트/블랙 테마, 원하는 문제 수를 골라보자냥!");

  // 테마 버튼
  document.querySelectorAll("[data-theme-btn]").forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.themeBtn));
  });
  document.getElementById("quickThemeBtn").addEventListener("click", () => {
    applyTheme(state.theme === "light" ? "dark" : "light");
  });

  // 과목 버튼
  document.querySelectorAll("[data-subject]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.subject = btn.dataset.subject;
      document.querySelectorAll("[data-subject]").forEach((b) => b.classList.toggle("active", b === btn));
      document.getElementById("currentSubjectTitle").textContent = `${state.subject} 학습 모드`;
      setEmotion("idle");
    });
  });

  // 탭 전환
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
      closeSidebar();
    });
  });

  // 문제 생성
  document.getElementById("generateQuizBtn").addEventListener("click", () => {
    const type = document.getElementById("quizType").value;
    const count = Math.max(1, Math.min(50, Number(document.getElementById("quizCount").value) || 3));
    renderDemoQuiz(type, count);
    closeSidebar();
  });

  // 빠른 버튼
  document.querySelectorAll(".chip-btn[data-prompt], .chip-btn[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.action === "quick-quiz") {
        renderDemoQuiz("related", 3);
      } else {
        addMessage("user", btn.dataset.prompt);
        handleDemoReply(btn.dataset.prompt);
      }
    });
  });

  // 채팅 전송
  document.getElementById("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const inputEl = document.getElementById("chatInput");
    const text = inputEl.value.trim();
    if (!text) return;
    inputEl.value = "";
    addMessage("user", text);
    handleDemoReply(text);
  });

  // 오답노트 비우기
  document.getElementById("clearWrongBtn").addEventListener("click", () => {
    state.wrongNotes = [];
    localStorage.setItem(STORAGE_KEYS.wrong, "[]");
    renderWrongNotes();
  });

  // 모바일 사이드바
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("backdrop");
  const openSidebar = () => {
    sidebar.classList.add("open");
    backdrop.classList.add("open");
  };
  const closeSidebar = () => {
    sidebar.classList.remove("open");
    backdrop.classList.remove("open");
  };
  document.getElementById("openSidebarBtn").addEventListener("click", openSidebar);
  document.getElementById("closeSidebarBtn").addEventListener("click", closeSidebar);
  backdrop.addEventListener("click", closeSidebar);
});