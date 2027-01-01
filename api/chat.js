export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    console.error("chat_api_error: GEMINI_API_KEY is missing");
    return res.status(500).json({ error: "Server API key is not configured." });
  }

  try {
    const {
      message = "",
      subject = "SQLD",
      mode = "chat",
      quizCount = 0,
      history = [],
    } = req.body || {};

    const cleanMessage = String(message || "").trim();
    const safeQuizCount = Math.min(Math.max(Number(quizCount) || 3, 1), 10);

    // 입력 검증
    if (!cleanMessage && mode === "chat") {
      return res.status(400).json({ error: "Message is required." });
    }

    // 메타데이터 로그 (개인정보/원문 제외)
    console.log(
      JSON.stringify({
        event: "tutor_request",
        subject,
        mode,
        quizCount: mode === "chat" ? 0 : safeQuizCount,
        message: cleanMessage.slice(0, 100),
        timestamp: new Date().toISOString(),
      })
    );

    const systemPrompt = `
너는 '냥코랩(Nyanko Lab)'의 친절하고 똑똑한 ${subject} 전담 AI 고양이 튜터다.
모든 말투 끝에 "~다냥", "~냥", "~하자냥" 같은 귀여운 고양이 어투를 자연스럽게 섞어라.

[핵심 규칙]
1. SQLD 및 ADsP 시험 출제 범위 내의 질문에만 정확하게 답변한다.
2. 시험 범위와 무관한 질문(일상, 연예, 게임, 코딩 일반 등)이면 단호하지만 정중하게 거절하고 mood를 "strict"로 설정한다.
3. 반드시 아래 JSON 형식으로만 응답한다. 마크다운 백틱(\`\`\`)을 절대 붙이지 마라.

{
  "reply": "사용자에게 보여줄 답변 본문 (마크다운 없이 깔끔한 텍스트, 줄바꿈 활용)",
  "mood": "happy | explain | thinking | proud | worried | strict 중 하나",
  "quizzes": [
    {
      "question": "문제 내용",
      "options": ["보기1", "보기2", "보기3", "보기4"],
      "answerIndex": 0,
      "explanation": "정답 해설"
    }
  ]
}
- mode가 "chat"이면 quizzes는 빈 배열 [] 로 둔다.
- mode가 "related" 또는 "mock"이면 요청한 문제 수(${safeQuizCount}문제)만큼 quizzes 배열에 채워 넣는다.
`.trim();

    const userPrompt =
      mode === "mock"
        ? `${subject} 실전 모의고사 ${safeQuizCount}문제를 생성해줘.`
        : mode === "related"
          ? `방금 다룬 내용(${cleanMessage || subject})과 관련된 ${subject} 확인 문제 ${safeQuizCount}개를 생성해줘.`
          : `[과목: ${subject}] 질문: ${cleanMessage}`;

    const safeHistory = Array.isArray(history)
      ? history.slice(-6).map((item) => ({
          role:
            item.role === "assistant" || item.role === "model"
              ? "model"
              : "user",
          parts: [
            { text: String(item.content || item.text || "").slice(0, 1000) },
          ],
        }))
      : [];

    const payload = {
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        ...safeHistory,
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    };

    // 1. x-goog-api-key 헤더로 사용 가능한 텍스트 모델 목록 자동 조회
    const listRes = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models",
      {
        headers: {
          "x-goog-api-key": apiKey,
        },
      }
    );

    if (!listRes.ok) {
      const listErr = await listRes.text();
      throw new Error(`Failed to list models (${listRes.status}): ${listErr}`);
    }

    const listData = await listRes.json();
    const availableModels = (listData.models || [])
      .filter((m) => {
        const methods = m.supportedGenerationMethods || [];
        const name = (m.name || "").toLowerCase();
        return (
          methods.includes("generateContent") &&
          !name.includes("tts") &&
          !name.includes("image") &&
          !name.includes("embedding") &&
          !name.includes("aqa")
        );
      })
      .map((m) => m.name.replace("models/", ""));

    // flash 계열 우선 선택, 없으면 사용 가능한 첫 모델부터 순차 시도
    const candidateModels = [
      ...availableModels.filter((n) => n.includes("flash")),
      ...availableModels.filter((n) => !n.includes("flash")),
    ].slice(0, 3);

    if (candidateModels.length === 0) {
      throw new Error(
        "No compatible generateContent models available for this API key."
      );
    }

    let geminiRes;
    let lastError = "";
    let usedModel = "";

    // 2. x-goog-api-key 헤더로 모델 호출
    for (const model of candidateModels) {
      usedModel = model;
      geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify(payload),
        }
      );

      if (geminiRes.ok) break;

      lastError = await geminiRes.text();
      console.error(`Model ${model} failed (${geminiRes.status}):`, lastError);
    }

    if (!geminiRes || !geminiRes.ok) {
      throw new Error(`All models failed. Last (${usedModel}): ${lastError}`);
    }

    const data = await geminiRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    // 마크다운 백틱 제거 후 안전한 JSON 파싱
    const cleaned = rawText
      .replace(/```json\s*/gi, "")
      .replace(/```/g, "")
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = {
        reply: rawText || "답변을 불러오지 못했다냥. 다시 물어봐달라냥!",
        mood: "explain",
        quizzes: [],
      };
    }

    return res.status(200).json({
      reply: parsed.reply || "좋다냥! 계속 공부해보자냥.",
      mood: parsed.mood || "explain",
      quizzes: Array.isArray(parsed.quizzes) ? parsed.quizzes : [],
      model: usedModel,
    });
  } catch (err) {
    console.error("chat_api_error:", err.message || err);
    return res.status(500).json({
      error: "AI 응답 처리 중 오류가 발생했습니다.",
      reply: "잠시 오류가 났다냥. 조금 뒤에 다시 시도해줘!",
      mood: "worried",
      quizzes: [],
    });
  }
}