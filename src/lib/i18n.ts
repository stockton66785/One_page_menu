import type { AllergenCode, Lang } from "./types";

export const LANG_INFO: Record<Lang, { native: string; ko: string; short: string }> = {
  en: { native: "English", ko: "영어", short: "EN" },
  ja: { native: "日本語", ko: "일본어", short: "JP" },
  "zh-Hans": { native: "简体中文", ko: "중국어 (중국 본토)", short: "简" },
  "zh-Hant": { native: "繁體中文", ko: "중국어 (대만·홍콩)", short: "繁" },
};

/** 메뉴판에 인쇄되는 고정 문구 */
export const SHEET_TEXT: Record<
  Lang,
  { menu: string; spicy: string; contains: string; allergyNote: string; priceNote: string; enjoy: string; market: string }
> = {
  en: {
    menu: "MENU",
    spicy: "Spicy",
    contains: "Contains:",
    allergyNote: "Please tell our staff about any allergies before ordering.",
    priceNote: "Prices in Korean won (₩)",
    enjoy: "Enjoy your meal",
    market: "Market price",
  },
  ja: {
    menu: "メニュー",
    spicy: "辛い",
    contains: "アレルゲン：",
    allergyNote: "アレルギーのある方は、ご注文前にスタッフへお知らせください。",
    priceNote: "価格はウォン（₩）表示です",
    enjoy: "ごゆっくりお召し上がりください",
    market: "時価",
  },
  "zh-Hans": {
    menu: "菜单",
    spicy: "辣",
    contains: "含有：",
    allergyNote: "如有过敏，请在点餐前告知店员。",
    priceNote: "价格单位：韩元（₩）",
    enjoy: "祝您用餐愉快",
    market: "时价",
  },
  "zh-Hant": {
    menu: "菜單",
    spicy: "辣",
    contains: "含有：",
    allergyNote: "如有過敏，請在點餐前告知店員。",
    priceNote: "價格單位：韓元（₩）",
    enjoy: "祝您用餐愉快",
    market: "時價",
  },
};

export const KO_SHEET = {
  allergyNote: "알레르기가 있으시면 주문 전에 직원에게 말씀해 주세요.",
  priceNote: "가격 단위: 원",
};

/**
 * 식약처 알레르기 유발물질 표시 대상(19개 항목, 22개 식품).
 * 출처: 대한민국 정책브리핑(korea.kr) 식품의약품안전처 안내
 */
export const ALLERGENS: { code: AllergenCode; ko: string; en: string; ja: string; "zh-Hans": string; "zh-Hant": string }[] = [
  { code: "egg", ko: "알류(달걀 등)", en: "egg", ja: "卵", "zh-Hans": "蛋类", "zh-Hant": "蛋類" },
  { code: "milk", ko: "우유", en: "milk", ja: "乳", "zh-Hans": "牛奶", "zh-Hant": "牛奶" },
  { code: "buckwheat", ko: "메밀", en: "buckwheat", ja: "そば", "zh-Hans": "荞麦", "zh-Hant": "蕎麥" },
  { code: "peanut", ko: "땅콩", en: "peanut", ja: "落花生", "zh-Hans": "花生", "zh-Hant": "花生" },
  { code: "soy", ko: "대두", en: "soy", ja: "大豆", "zh-Hans": "大豆", "zh-Hant": "大豆" },
  { code: "wheat", ko: "밀", en: "wheat", ja: "小麦", "zh-Hans": "小麦", "zh-Hant": "小麥" },
  { code: "mackerel", ko: "고등어", en: "mackerel", ja: "さば", "zh-Hans": "鲭鱼", "zh-Hant": "鯖魚" },
  { code: "crab", ko: "게", en: "crab", ja: "かに", "zh-Hans": "螃蟹", "zh-Hant": "螃蟹" },
  { code: "shrimp", ko: "새우", en: "shrimp", ja: "えび", "zh-Hans": "虾", "zh-Hant": "蝦" },
  { code: "pork", ko: "돼지고기", en: "pork", ja: "豚肉", "zh-Hans": "猪肉", "zh-Hant": "豬肉" },
  { code: "peach", ko: "복숭아", en: "peach", ja: "もも", "zh-Hans": "桃子", "zh-Hant": "桃子" },
  { code: "tomato", ko: "토마토", en: "tomato", ja: "トマト", "zh-Hans": "番茄", "zh-Hant": "番茄" },
  { code: "sulfite", ko: "아황산류", en: "sulfites", ja: "亜硫酸塩", "zh-Hans": "亚硫酸盐", "zh-Hant": "亞硫酸鹽" },
  { code: "walnut", ko: "호두", en: "walnut", ja: "くるみ", "zh-Hans": "核桃", "zh-Hant": "核桃" },
  { code: "chicken", ko: "닭고기", en: "chicken", ja: "鶏肉", "zh-Hans": "鸡肉", "zh-Hant": "雞肉" },
  { code: "beef", ko: "쇠고기", en: "beef", ja: "牛肉", "zh-Hans": "牛肉", "zh-Hant": "牛肉" },
  { code: "squid", ko: "오징어", en: "squid", ja: "いか", "zh-Hans": "鱿鱼", "zh-Hant": "魷魚" },
  { code: "shellfish", ko: "조개류(굴·전복·홍합 등)", en: "shellfish", ja: "貝類", "zh-Hans": "贝类", "zh-Hant": "貝類" },
  { code: "pinenut", ko: "잣", en: "pine nut", ja: "松の実", "zh-Hans": "松子", "zh-Hant": "松子" },
];

export const ALLERGEN_CODES = ALLERGENS.map((a) => a.code);

export function allergenLabel(code: AllergenCode, lang: Lang | "ko"): string {
  const a = ALLERGENS.find((x) => x.code === code);
  if (!a) return code;
  if (lang === "ko") return a.ko.replace(/\(.*\)/, "");
  return a[lang];
}

export function allergenList(codes: AllergenCode[], lang: Lang | "ko"): string {
  const sep = lang === "en" ? ", " : lang === "ko" ? ", " : "・";
  const sepZh = "、";
  const s = lang === "zh-Hans" || lang === "zh-Hant" ? sepZh : sep;
  return codes.map((c) => allergenLabel(c, lang)).join(s);
}

export const MARKET_PRICE = "시가";

/** 가격 입력값 정리: 숫자만, 또는 '시가' */
export function normalizePrice(v: string): string {
  if (/시가|싯가|時価|时价|market/i.test(v)) return MARKET_PRICE;
  return v.replace(/[^0-9]/g, "").slice(0, 8);
}

export function formatPrice(p: string): string {
  if (p === MARKET_PRICE) return MARKET_PRICE;
  const digits = p.replace(/[^0-9]/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("ko-KR");
}
