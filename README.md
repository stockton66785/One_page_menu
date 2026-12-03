# 한장메뉴 (가칭)

소상공인을 위한 **외국어 메뉴판 번역 + 디자인** 웹서비스.
메뉴판 사진 한 장 → 메뉴·가격 확인 → 영어·일본어·중국어(간체/번체) 번역 → 가게 분위기에 맞는 템플릿 → 인쇄용 PDF.

- 회원가입 없음. 완성하면 **수정 링크**를 받아 언제든 가격을 고칠 수 있음
- 사진은 저장하지 않음 (메뉴 이름·가격·번역만 저장)
- API 키 없이 실행하면 **체험 모드** (예시 메뉴 + 기본 사전 번역)

## 화면 흐름

| 경로 | 화면 |
|---|---|
| `/` | 홈 (촬영·앨범·직접 입력, 이어하기, 내가 만든 메뉴판) |
| `/make/photo` | 1/4 사진·언어·가게 이름 |
| `/make/review` | 2/4 메뉴·가격 확인 (흐린 항목 노란색 표시) |
| `/make/translate` | 3/4 번역 결과 확인·수정 (매움, 알레르기) |
| `/make/design` | 4/4 템플릿 4종·색·크기·언어 배치 |
| `/make/done` | 완성: PDF·PNG 받기, 수정 링크 공유 |
| `/edit/[id]` | 수정 링크로 다시 열기 |
| `/print` | PDF 렌더링용 / 브라우저 인쇄 대체 경로 |

## 기술 구성

- Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
- AI: Google Gemini API(기본, 무료 요금제) 또는 Anthropic Claude API — JSON 형식으로 사진 인식·번역 (`src/lib/server/ai.ts`). Gemini는 모델 목록을 차례로 시도(없거나 한도 초과 시 다음 모델)
- 저장: Supabase (`supabase/schema.sql`). 키가 없으면 로컬 파일
- PDF·PNG: 서버의 headless Chromium (`puppeteer-core` + `@sparticuz/chromium`)이 `/print` 페이지를 그대로 출력
- 글꼴: `@fontsource`로 직접 포함 (외부 글꼴 서버 의존 없음 → PDF에서 글자 깨짐 없음)

### 메뉴판 렌더링 (`src/components/sheet/`)

화면 밖에 실제 글꼴로 메뉴를 그려 높이를 잰 뒤 페이지를 나눈다.
- 분류 제목은 첫 메뉴와 같이 다님, 단 높이를 균형 있게 맞춤
- 장 수를 줄일 수 있으면 글자를 최대 14%까지 줄이고(최소 12px), 단 수를 늘려봄
- 외국어 3개 이상이면 알레르기를 ①② 번호로 표시하고 아래에 번호표

## 개발

```bash
npm install
cp .env.example .env.local   # 비워두면 체험 모드
npm run dev
```

AI 비용 없이 AI 모드 코드 경로를 시험하려면:

```bash
npm run fake-ai &                                   # 가짜 AI 서버 (포트 4010, Gemini·Claude 형식 모두)
GEMINI_API_KEY=test GEMINI_BASE_URL=http://localhost:4010 npm run dev
# Claude 경로: ANTHROPIC_API_KEY=test ANTHROPIC_BASE_URL=http://localhost:4010 npm run dev
# FAKE_AI_MODE=not_menu | error | partial | quota 로 실패 상황도 재현 가능
```

## 테스트

```bash
npm run typecheck
npm run lint
npx playwright install chromium   # 처음 한 번
npm run test:e2e                  # 체험 모드로 전체 흐름(사진→PDF, 직접 입력, 수정 링크) 검사
```

## 배포

[SETUP.md](./SETUP.md) — 휴대폰만으로 따라 할 수 있는 단계별 안내.
결정 사항과 이유는 [DECISIONS.md](./DECISIONS.md).
