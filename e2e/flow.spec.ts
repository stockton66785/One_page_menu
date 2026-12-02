import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

const PHOTO = path.join(__dirname, "fixtures", "menu.jpg");

async function freshStart(page: Page) {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

test("사진으로 시작해서 PDF까지 (체험 모드)", async ({ page }) => {
  await freshStart(page);
  await page.locator("input[type=file][multiple]").first().setInputFiles(PHOTO);
  await expect(page).toHaveURL(/\/make\/photo/);
  await page.getByLabel("가게 이름").fill("테스트식당");
  await page.getByRole("button", { name: /메뉴 읽어오기/ }).click();

  await expect(page).toHaveURL(/\/make\/review/);
  await expect(page.getByRole("heading", { name: /메뉴 \d+개를 찾았어요/ })).toBeVisible();
  // 흐린 가격 경고와 입력
  await expect(page.getByText("글씨가 흐려서")).toBeVisible();
  await page.getByLabel("비빔밥 가격").fill("9500");
  // 메뉴 이름도 고칠 수 있다
  await page.locator("input[data-name]").first().fill("김치찌개");
  await page.getByRole("button", { name: "이대로 번역하기" }).click();

  await expect(page).toHaveURL(/\/make\/translate/);
  await expect(page.getByText("Kimchi Stew", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "日本語" }).click();
  await expect(page.getByText("キムチチゲ").first()).toBeVisible();

  // 번역 고치기
  await page.getByRole("button", { name: "계란말이 번역 고치기" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("이름").first().fill("卵焼き");
  await dialog.getByRole("button", { name: "저장" }).click();
  await expect(page.getByText("卵焼き", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "디자인 고르기" }).click();
  await expect(page).toHaveURL(/\/make\/design/);
  await expect(page.getByRole("button", { name: "메뉴판 크게 보기" })).toBeVisible();
  for (const t of ["포차·술집", "카페·디저트", "분식·캐주얼", "노포·한식"]) {
    await page.getByRole("button", { name: new RegExp(t) }).click();
    await expect(page.getByRole("button", { name: new RegExp(t) })).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "A4 가로" }).click();
  await page.getByRole("button", { name: "이 디자인으로 완성하기" }).click();

  await expect(page).toHaveURL(/\/make\/done/);
  await expect(page.getByText(/\/edit\//)).toBeVisible();
  const [pdf] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "인쇄용 PDF 받기" }).click()]);
  // (Node용 Playwright는 한글 파일 이름을 'download'로 보고하므로 내용으로 확인)
  const pdfHead = fs.readFileSync((await pdf.path())!).subarray(0, 5).toString();
  expect(pdfHead).toBe("%PDF-");
  const [png] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /이미지로 저장/ }).click()]);
  const pngHead = fs.readFileSync((await png.path())!).subarray(1, 4).toString();
  expect(pngHead).toBe("PNG");

  // 수정 링크로 다시 열기
  const link = (await page.getByText(/\/edit\//).textContent())!.trim();
  await page.evaluate(() => localStorage.removeItem("hanjang:draft:v1"));
  await page.goto(link);
  await expect(page).toHaveURL(/\/make\/done/);
  await expect(page.getByRole("heading", { name: "메뉴판이 완성됐어요" })).toBeVisible();

  // 가격 수정 후 다시 저장
  await page.getByRole("link", { name: "메뉴·가격" }).click();
  await page.getByLabel("김치찌개 가격").fill("9900");
  // 이미 저장한 메뉴판은 번역·디자인을 거치지 않고 바로 저장
  await page.getByRole("button", { name: "고친 내용 저장하기" }).click();
  await expect(page).toHaveURL(/\/make\/done/);
  await expect(page.getByText(link)).toBeVisible();
  await expect(page.getByText("링크 만드는 중")).toBeHidden();

  // 서버에 저장된 값으로 다시 열어도 고친 가격이 그대로
  await page.evaluate(() => localStorage.removeItem("hanjang:draft:v1"));
  await page.goto(link);
  await page.getByRole("link", { name: "메뉴·가격" }).click();
  await expect(page.getByLabel("김치찌개 가격")).toHaveValue("9,900");

  // 처음 화면에 '내가 만든 메뉴판'이 보인다
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "내가 만든 메뉴판" })).toBeVisible();
  await expect(page.getByText("테스트식당")).toBeVisible();
});

test("사진 없이 직접 입력", async ({ page }) => {
  await freshStart(page);
  await page.getByRole("button", { name: "사진 없이 직접 입력할게요" }).click();
  await expect(page).toHaveURL(/\/make\/photo/);
  // 언어를 모두 끄면 진행할 수 없다
  await page.getByRole("button", { name: /English/ }).click();
  await page.getByRole("button", { name: /日本語/ }).click();
  await expect(page.getByText("언어를 1개 이상 골라주세요")).toBeVisible();
  await page.getByRole("button", { name: /简体中文/ }).click();
  await page.getByRole("button", { name: "메뉴 직접 입력하기" }).click();

  await expect(page.getByRole("heading", { name: "메뉴를 입력해 주세요" })).toBeVisible();
  await page.locator("input[data-name]").first().fill("떡볶이");
  await page.getByLabel("떡볶이 가격").fill("5000");
  await page.getByRole("button", { name: /메뉴 추가/ }).first().click();
  // 새 줄이 생기면 바로 이름 칸에 커서가 간다
  await expect(page.locator("input[data-name]").nth(1)).toBeFocused();
  await page.locator("input[data-name]").nth(1).fill("우리집특제비빔국수");
  // 가격 대신 '시가'
  await page.getByLabel("우리집특제비빔국수 가격").focus();
  await page.getByRole("button", { name: "가격 대신 '시가'로 표시" }).click();
  await expect(page.getByLabel("우리집특제비빔국수 가격")).toHaveValue("시가");
  // 순서 바꾸기
  await page.getByRole("button", { name: "순서 바꾸기" }).first().click();
  await page.getByRole("button", { name: "우리집특제비빔국수 위로" }).click();
  await page.getByRole("button", { name: "순서 바꾸기 끝" }).first().click();
  await expect(page.locator("input[data-name]").first()).toHaveValue("우리집특제비빔국수");
  await page.getByRole("button", { name: "이대로 번역하기" }).click();

  await expect(page).toHaveURL(/\/make\/translate/);
  await expect(page.getByText("辣炒年糕")).toBeVisible();
  // 사전에 없는 메뉴는 체험 모드에서 소리 나는 대로
  await expect(page.getByText(/Urijip/)).toBeVisible();
  await page.getByRole("button", { name: "디자인 고르기" }).click();
  // 분식 메뉴라 분식 템플릿을 추천
  await expect(page.getByText("'분식·캐주얼'을 추천했어요")).toBeVisible();
});

test("이어서 하기와 새로 만들기 확인", async ({ page }) => {
  await freshStart(page);
  await page.getByRole("button", { name: "사진 없이 직접 입력할게요" }).click();
  await page.getByRole("button", { name: "메뉴 직접 입력하기" }).click();
  await page.locator("input[data-name]").first().fill("김밥");
  await page.goto("/");
  await expect(page.getByText("만들던 메뉴판이 있어요")).toBeVisible();
  await page.getByRole("button", { name: "사진 없이 직접 입력할게요" }).click();
  await expect(page.getByRole("dialog", { name: "새 메뉴판을 만들까요?" })).toBeVisible();
  await page.getByRole("button", { name: "만들던 것 이어서 하기" }).click();
  await expect(page).toHaveURL(/\/make\/review/);
  await expect(page.locator("input[data-name]").first()).toHaveValue("김밥");
});

test("없는 수정 링크", async ({ page }) => {
  await page.goto("/edit/aaaaaaaaaaaaaaaaaaaaaa");
  await expect(page.getByText("찾을 수 없어요")).toBeVisible();
});
