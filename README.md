<img width="2000" height="1000" alt="고양이튜터2" src="https://github.com/user-attachments/assets/e87537a0-c244-4ba8-b27a-21d51aa69b27" />
<img width="2000" height="1000" alt="고양이튜터" src="https://github.com/user-attachments/assets/9ecf349e-ff2d-46d2-8bad-e435425eb7a8" />
# 🐾 냥코랩 (Nyanko Lab) — SQLD · ADsP AI 튜터

SQLD·ADsP 수험생을 위한 AI 개념 학습 및 퀴즈 생성 웹 서비스입니다.  
프론트엔드(HTML/CSS/JS)와 Vercel Serverless Functions, Google Gemini API를 연동해 API 키 노출 없는 서버리스 구조로 구현하고 배포까지 완료했습니다.

- **개발 기간:** 2026.12 – 2027.01 (1인 개발)
- **기술 스택:** HTML5, CSS3, Vanilla JS, LocalStorage, Vercel Serverless Functions, Google Gemini API (`v1beta`), Git/GitHub
- **배포 링크:** https://sqld-adsp-cat-tutor-git-main-team-nyanko-lab.vercel.app
- **저장소:** https://github.com/jihoc56-tech/sqld-adsp-cat-tutor

---

## 주요 기능
- **과목별 AI 튜터링:** SQLD / ADsP 과목 토글에 따라 시스템 프롬프트를 제어해 시험 범위 내 질문만 답변
- **맞춤형 퀴즈 및 모의고사:** 대화 맥락 기반 확인 문제(`related`) 및 실전 모의고사(`mock`) 자동 생성·채점·해설
- **오답 노트 및 반응형 UI:** `LocalStorage` 기반 오답 기록 저장 및 모바일 환경 최적화
- **서버리스 API 프록시:** 클라이언트 직접 호출 대신 `/api/chat` 서버리스 함수를 경유해 `GEMINI_API_KEY` 은닉

---

## 핵심 트러블슈팅 및 성과
1. **동적 모델 탐색 로직 구현 (`404` 해결)**
   - **문제:** 하드코딩된 모델명(`1.5 / 2.0 / 2.5`)과 API 버전 불일치로 `404` 오류 발생
   - **해결:** `/v1beta/models`를 선조회해 사용 가능한 `generateContent` 텍스트 모델만 필터링하고 `flash` 계열을 우선 순차 호출하도록 개선
   - **성과:** 모델명 변경·종료 시에도 코드 수정 없이 대응 가능한 유연한 구조 확보
2. **헤더 인증 방식 전환 (`400 API_KEY_INVALID` 해결)**
   - **문제:** URL 쿼리(`?key=`) 호출 시 신규 발급 키(`AQ.` 포맷)에서 인증 오류 발생
   - **해결:** 모델 목록 조회 및 생성 요청 전체를 `x-goog-api-key` HTTP 헤더 인증 방식으로 전환하고 Vercel 환경 변수·재배포 파이프라인 점검 완료
   - **성과:** 배포 환경 인증 정상화 및 URL 로그상 키 노출 위험 제거
3. **응답 안정성 및 로깅 개선**
   - 마크다운 백틱(````json````) 자동 제거 및 `try-catch` 폴백 처리로 JSON 파싱 오류 방지
   - 질문 원문을 제외한 메타데이터(`subject`, `mode`, `quizCount`, `timestamp`)만 로깅하도록 설계

---

## 향후 보완 계획
- **로그인 환경 구축:** OAuth/이메일 인증 및 DB(Supabase 등) 연동을 통해 `LocalStorage` 기반의 기기 종속 한계 개선
- **학습 분석 기능:** 누적 정답률 기반 취약 단원 시각화 리포트 추가
- **운영 안정화:** API 호출 횟수 제한(Rate Limiting) 적용 및 중복 배포 환경 정리

## 📂 프로젝트 구조

```text
sqld-adsp-cat-tutor/
├── api/
│   └── chat.js        # Vercel Serverless Function (Gemini API 프록시 및 동적 모델 탐색)
├── index.html         # 메인 UI 및 과목/모드 선택 인터페이스
├── style.css          # 반응형 스타일시트
├── app.js             # 프론트엔드 상태 관리, API 호출 및 LocalStorage 오답 노트
└── README.md
