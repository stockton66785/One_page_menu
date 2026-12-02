import "server-only";
import { existsSync } from "node:fs";
import type { Browser } from "puppeteer-core";

let browserPromise: Promise<Browser> | null = null;

const LOCAL_CANDIDATES = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].filter(Boolean) as string[];

async function launch(): Promise<Browser> {
  const puppeteer = (await import("puppeteer-core")).default;
  const serverless = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  if (serverless) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
      defaultViewport: { width: 800, height: 1200 },
    });
  }
  const exe = LOCAL_CANDIDATES.find((p) => existsSync(p));
  if (!exe) throw new Error("Chrome을 찾을 수 없어요. CHROME_PATH 환경변수를 설정하세요.");
  return puppeteer.launch({ executablePath: exe, headless: true, args: ["--no-sandbox", "--font-render-hinting=none"] });
}

export async function getBrowser(): Promise<Browser> {
  if (browserPromise) {
    const b = await browserPromise.catch(() => null);
    if (b && b.connected) return b;
  }
  browserPromise = launch();
  return browserPromise;
}
