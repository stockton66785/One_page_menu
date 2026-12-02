# 배포 안내 (휴대폰으로 따라 하기)

순서: ① Anthropic API 키 → ② Supabase(저장소) → ③ GitHub에 코드 올리기 → ④ Vercel로 배포.
각 서비스의 화면 이름은 바뀔 수 있어요. 버튼 이름이 조금 달라도 비슷한 메뉴를 찾으면 돼요.

---

## ① Anthropic API 키 만들기 (AI 번역용)

1. 휴대폰 브라우저에서 `console.anthropic.com` 접속 → 로그인
2. **Billing(결제)** 에서 결제 수단 등록·충전 (사용한 만큼 과금)
3. **API Keys** → **Create Key** → 이름 `hanjang-menu` → 만들어진 `sk-ant-...` 키를 **복사해서 메모** (다시 볼 수 없어요)
4. 권장: **Limits** 에서 월 사용 한도를 정해두기

> 키를 넣지 않고 배포하면 '체험 모드'로 동작해요 (예시 메뉴만 보임).

## ② Supabase 만들기 (메뉴판 저장용, 무료 요금제로 시작 가능)

1. `supabase.com` → 로그인 → **New project**
2. 이름 `hanjang-menu`, 지역은 **Northeast Asia (Seoul)**, 데이터베이스 비밀번호는 아무거나 길게 → 만들기 (1~2분)
3. 왼쪽 메뉴 **SQL Editor** → **New query**
4. 이 저장소의 `supabase/schema.sql` 내용을 통째로 붙여넣고 **Run** → `Success` 확인
5. **Project Settings → API** (또는 Data API) 에서 두 가지를 복사해 메모
   - **Project URL** → `SUPABASE_URL`
   - **service_role** 키 (secret) → `SUPABASE_SERVICE_ROLE_KEY`
   - ⚠️ service_role 키는 비밀번호와 같아요. 다른 곳에 올리지 마세요.

## ③ GitHub에 코드 올리기

Claude와 작업한 경우: GitHub에 빈 저장소(예: `hanjang-menu`, **Private** 권장)를 만들고 Claude에게 "이 저장소에 올려줘"라고 하면 됩니다.

## ④ Vercel로 배포

1. `vercel.com` → **GitHub로 로그인**
2. **Add New → Project** → `hanjang-menu` 저장소 **Import**
3. **Environment Variables** 에 아래를 하나씩 추가
   | 이름 | 값 |
   |---|---|
   | `ANTHROPIC_API_KEY` | ①에서 복사한 키 |
   | `SUPABASE_URL` | ②의 Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | ②의 service_role 키 |
   | `IP_HASH_SALT` | 아무 긴 글자 (예: 키보드로 막 친 30글자) |
4. **Deploy** → 2~3분 뒤 `https://...vercel.app` 주소가 나오면 완료
5. 확인: 주소로 들어가서 → 메뉴판 사진으로 끝까지 진행 → **인쇄용 PDF 받기**가 되는지

### 문제가 생기면

- **PDF 받기가 실패**: Vercel 프로젝트 **Settings → Functions** 에서 메모리를 1024MB 이상으로. 그래도 안 되면 **Deployment Protection**(배포 보호)이 켜져 있는지 확인하고, 켜져 있다면 환경변수 `RENDER_ORIGIN` 에 운영 주소(`https://내주소.vercel.app`)를 넣기
- **사진 읽기·번역이 중간에 끊김(시간 초과)**: 요금제에 따라 서버 함수의 최대 실행 시간이 짧을 수 있어요. Vercel 프로젝트 **Settings → Functions** 에서 최대 실행 시간을 확인하고, 사진 수를 줄이거나 요금제를 확인하세요.
- **수정 링크가 다음 날 안 열림**: Supabase 환경변수 2개가 빠졌을 가능성이 커요
- **"오늘 AI 사용 횟수를 모두 썼어요"**: `AI_DAILY_LIMIT` 값을 늘리기 (기본 20회)

## 비용 감 잡기 (직접 확인 필요)

- Vercel·Supabase는 무료 요금제로 시작할 수 있지만, 사용량이 늘면 유료 전환이 필요할 수 있어요.
- AI 비용은 사진 읽기 1회 + 번역 1회가 한 메뉴판에 기본으로 들어가요. 같은 메뉴 이름은 저장해 두고 재사용해서 두 번째부터는 번역 비용이 줄어요.
- 정확한 요금은 각 서비스의 요금 페이지에서 확인하세요.
