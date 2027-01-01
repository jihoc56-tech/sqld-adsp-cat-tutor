// ===== 냥코랩 (Nyanko Lab) 프론트엔드 app.js =====
(() => {
  // 상태 관리
  const state = {
    subject: localStorage.getItem("nyanko_subject") || "SQLD",
    theme: localStorage.getItem("nyanko_theme") || "light",
    history: [],
    wrongNotes: JSON.parse(localStorage.getItem("nyanko_wrong_notes") || "[]"),
    isLoading: false,
  };

  // DOM 요소 유연 탐색
  const $ = (selectors) => document.querySelector(selectors);

  const chatContainer =
    $("#chat-messages") ||
    $(".chat-messages") ||
    $("#messages") ||
    $(".messages") ||
    $("#chat-box") ||
    $(".chat-box");

  const chatForm =
    $("#chat-form") ||
    $(".chat-form") ||
    $("form");

  const messageInput =
    $("#message-input") ||
    $("#chat-input") ||
    $(".chat-input") ||
    $("textarea") ||
    $('input[type="text"]');

  const sendBtn =
    $("#send-btn") ||
    $(".send-btn") ||
    $('button[type="submit"]');

  const mockCountInput =
    $("#quiz-count") ||
    $("#mock-count") ||
    $('input[type="number"]') ||
    $("select");

  const mockGenBtn =
    $("#generate-mock-btn") ||
    $("#mock-btn") ||
    Array.from(document.querySelectorAll("button")).find((b) =>
      b.textContent.trim().includes("생성")
    );

  const wrongNoteCountEl =
    $("#wrong-note-count") ||
    $(".wrong-note-count") ||
    $(".badge");

  // 테마 적용
  function applyTheme(theme) {
    state.theme = theme;
    localStorage.setItem("nyanko_theme", theme);
    document.body.dataset.theme = theme;
    if (theme === "dark") {
      document.body.classList.add("dark", "dark-mode");
    } else {
      document.body.classList.remove("dark", "dark-mode");
    }
  }

  // 오답노트 카운트 업데이트
  function updateWrongNoteCount() {
    if (wrongNoteCountEl) {
      wrongNoteCountEl.textContent = String(state.wrongNotes.length);
    }
  }

  // 스크롤 맨 아래로
  function scrollToBottom() {
    if (!chatContainer) return;
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }

  // 말풍선 추가
  function addMessage(role, text, extraNode = null) {
    if (!chatContainer) return null;

    const msgDiv = document.createElement("div");
    msgDiv.className = `message ${role === "user" ? "user-message" : "assistant-message bot-message"}`;

    const bubble = document.createElement("div");
    bubble.className = "message-content bubble";
    bubble.style.whiteSpace = "pre-wrap";
    bubble.textContent = text;
    msgDiv.appendChild(bubble);

    if (extraNode) {
      msgDiv.appendChild(extraNode);
    }

    chatContainer.appendChild(msgDiv);
    scrollToBottom();
    return msgDiv;
  }

  // 오답노트 저장
  function saveWrongNote(q) {
    const exists = state.wrongNotes.some((item) => item.question === q.question);
    if (!exists) {
      state.wrongNotes.push({
        subject: state.subject,
        question: q.question,
        options: q.options || [],
        answerIndex: q.answerIndex,
        explanation: q.explanation || "",
        savedAt: new Date().toISOString(),
      });
      localStorage.setItem("nyanko_wrong_notes", JSON.stringify(state.wrongNotes));
      updateWrongNoteCount();
    }
  }

  // ===== 퀴즈 / 모의고사 카드 렌더링 (핵심) =====
  function renderQuizzes(quizzes) {
    if (!chatContainer || !Array.isArray(quizzes) || quizzes.length === 0) return;

    const wrapper = document.createElement("div");
    wrapper.className = "quiz-list";
    wrapper.style.cssText = "display:flex;flex-direction:column;gap:12px;margin:10px 0 18px 0;width:100%;max-width:720px;";

    quizzes.forEach((q, idx) => {
      const card = document.createElement("div");
      card.className = "quiz-card";
      card.style.cssText =
        "background:var(--card-bg, #ffffff);color:var(--text-color, #1f2937);border:1px solid #d1d5db;border-radius:14px;padding:16px;box-shadow:0 2px 6px rgba(0,0,0,0.05);";

      const title = document.createElement("p");
      title.style.cssText = "font-weight:700;font-size:15px;line-height:1.5;margin:0 0 12px 0;";
      title.textContent = `Q${idx + 1}. ${q.question || "문제 내용 없음"}`;
      card.appendChild(title);

      const optionsBox = document.createElement("div");
      optionsBox.style.cssText = "display:flex;flex-direction:column;gap:8px;";

      const feedback = document.createElement("div");
      feedback.style.cssText =
        "display:none;margin-top:12px;padding:10px 12px;border-radius:10px;font-size:14px;line-height:1.5;";

      const options = Array.isArray(q.options) ? q.options : [];
      let answered = false;

      options.forEach((opt, optIdx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = `${optIdx + 1}. ${opt}`;
        btn.style.cssText =
          "width:100%;text-align:left;padding:10px 12px;border:1px solid #d1d5db;border-radius:10px;background:#f9fafb;color:#111827;font-size:14px;cursor:pointer;transition:all 0.15s ease;";

        btn.addEventListener("mouseenter", () => {
          if (!answered) btn.style.background = "#eff6ff";
        });
        btn.addEventListener("mouseleave", () => {
          if (!answered) btn.style.background = "#f9fafb";
        });

        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;

          const isCorrect = optIdx === Number(q.answerIndex);
          const allBtns = optionsBox.querySelectorAll("button");

          allBtns.forEach((b, i) => {
            b.style.cursor = "default";
            if (i === Number(q.answerIndex)) {
              b.style.background = "#dcfce7";
              b.style.borderColor = "#16a34a";
              b.style.fontWeight = "600";
            } else if (i === optIdx && !isCorrect) {
              b.style.background = "#fee2e2";
              b.style.borderColor = "#dc2626";
            }
          });

          feedback.style.display = "block";
          if (isCorrect) {
            feedback.style.background = "#dcfce7";
            feedback.style.color = "#166534";
            feedback.textContent = `정답이다냥! ${q.explanation || ""}`;
          } else {
            feedback.style.background = "#fee2e2";
            feedback.style.color = "#991b1b";
            feedback.textContent = `아쉽다냥! 정답은 ${Number(q.answerIndex) + 1}번이다냥. ${q.explanation || ""}`;
            saveWrongNote(q);
          }

          scrollToBottom();
        });

        optionsBox.appendChild(btn);
      });

      card.appendChild(optionsBox);
      card.appendChild(feedback);
      wrapper.appendChild(card);
    });

    chatContainer.appendChild(wrapper);
    scrollToBottom();
  }

  // ===== /api/chat 호출 공통 함수 =====
  async function requestTutor({ message = "", mode = "chat", quizCount = 0 }) {
    if (state.isLoading) return;
    state.isLoading = true;

    const loadingMsg = addMessage("assistant", "생각 중이다냥... 🐾");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          subject: state.subject,
          mode,
          quizCount,
          history: state.history.slice(-6),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (loadingMsg) loadingMsg.remove();

      if (!res.ok) {
        addMessage("assistant", data.reply || "오류가 났다냥. 잠시 후 다시 시도해줘!");
        return;
      }

      // 답변 말풍선 표시
      const replyText = data.reply || "좋다냥! 계속 공부해보자냥.";
      addMessage("assistant", replyText);

      // 히스토리 저장
      if (message) state.history.push({ role: "user", content: message });
      state.history.push({ role: "assistant", content: replyText });

      // 퀴즈 배열이 있으면 화면에 카드로 렌더링!
      if (Array.isArray(data.quizzes) && data.quizzes.length > 0) {
        renderQuizzes(data.quizzes);
      }
    } catch (err) {
      if (loadingMsg) loadingMsg.remove();
      addMessage("assistant", "네트워크 오류가 났다냥. 인터넷 연결을 확인해줘!");
      console.error(err);
    } finally {
      state.isLoading = false;
    }
  }

  // ===== 이벤트 연결 =====
  // 1. 일반 질문 전송
  function handleSend(e) {
    if (e) e.preventDefault();
    if (!messageInput) return;
    const text = messageInput.value.trim();
    if (!text) return;

    messageInput.value = "";
    addMessage("user", text);
    requestTutor({ message: text, mode: "chat", quizCount: 0 });
  }

  if (chatForm) {
    chatForm.addEventListener("submit", handleSend);
  } else if (sendBtn) {
    sendBtn.addEventListener("click", handleSend);
  }

  if (messageInput) {
    messageInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    });
  }

  // 2. 모의고사 생성 버튼
  if (mockGenBtn) {
    mockGenBtn.addEventListener("click", () => {
      const count = mockCountInput ? Math.min(Math.max(Number(mockCountInput.value) || 5, 1), 10) : 5;
      addMessage("user", `${state.subject} 실전 모의고사 ${count}문제 생성해줘!`);
      requestTutor({
        message: `${state.subject} 실전 모의고사 ${count}문제`,
        mode: "mock",
        quizCount: count,
      });
    });
  }

  // 3. 과목 / 테마 버튼 자동 연결
  document.querySelectorAll("button").forEach((btn) => {
    const label = btn.textContent.trim();

    if (label === "SQLD" || label === "ADsP") {
      btn.addEventListener("click", () => {
        state.subject = label;
        localStorage.setItem("nyanko_subject", label);
        addMessage("assistant", `${label} 학습 모드로 전환했다냥! 무엇이든 물어보라냥.`);
      });
    } else if (label === "화이트") {
      btn.addEventListener("click", () => applyTheme("light"));
    } else if (label === "블랙") {
      btn.addEventListener("click", () => applyTheme("dark"));
    } else if (label.includes("개념 요약")) {
      btn.addEventListener("click", () => {
        const msg = `${state.subject} 핵심 개념을 한눈에 보기 좋게 요약해줘.`;
        addMessage("user", msg);
        requestTutor({ message: msg, mode: "chat" });
      });
    } else if (label.includes("빈출 비교정리")) {
      btn.addEventListener("click", () => {
        const msg = `${state.subject} 시험에 자주 나오는 헷갈리는 개념들을 비교 정리해줘.`;
        addMessage("user", msg);
        requestTutor({ message: msg, mode: "chat" });
      });
    } else if (label.includes("방금 내용 3문제")) {
      btn.addEventListener("click", () => {
        const msg = `방금 다룬 ${state.subject} 내용으로 확인 문제 3개 내줘!`;
        addMessage("user", msg);
        requestTutor({ message: msg, mode: "related", quizCount: 3 });
      });
    } else if (label.includes("범위 외 테스트")) {
      btn.addEventListener("click", () => {
        const msg = `오늘 저녁 메뉴 추천해줘.`;
        addMessage("user", msg);
        requestTutor({ message: msg, mode: "chat" });
      });
    }
  });

  // 초기 실행
  applyTheme(state.theme);
  updateWrongNoteCount();
})();