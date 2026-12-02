import type { Category, SheetSize, TemplateId } from "./types";

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  fits: string;
  feature: string;
  accents: { value: string; label: string }[];
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "nopo",
    name: "노포·한식",
    fits: "백반집·국밥집·한정식",
    feature: "한지 느낌 · 명조체 · 2단",
    accents: [
      { value: "#8C2F1B", label: "적갈색" },
      { value: "#1F4E3D", label: "먹녹색" },
      { value: "#1F3A5F", label: "남색" },
      { value: "#2B2118", label: "먹색" },
    ],
  },
  {
    id: "pocha",
    name: "포차·술집",
    fits: "포차·이자카야·호프·바",
    feature: "어두운 배경 · 큰 글씨 · 번호",
    accents: [
      { value: "#FF7A3D", label: "주황" },
      { value: "#F2C94C", label: "노랑" },
      { value: "#5CE1B8", label: "민트" },
      { value: "#F25C8A", label: "분홍" },
    ],
  },
  {
    id: "cafe",
    name: "카페·디저트",
    fits: "카페·베이커리·디저트",
    feature: "넓은 여백 · 가는 글씨 · 가운데",
    accents: [
      { value: "#5C6B52", label: "세이지" },
      { value: "#8A5A3B", label: "커피" },
      { value: "#3F5A78", label: "블루그레이" },
      { value: "#2A2A28", label: "차콜" },
    ],
  },
  {
    id: "bunsik",
    name: "분식·캐주얼",
    fits: "분식·떡볶이·치킨·패스트푸드",
    feature: "밝은 색 · 카드형 · 스티커 가격",
    accents: [
      { value: "#FFD43B", label: "노랑" },
      { value: "#8CE99A", label: "연두" },
      { value: "#74C0FC", label: "하늘" },
      { value: "#FFA8A8", label: "분홍" },
    ],
  },
];

export function templateMeta(id: TemplateId): TemplateMeta {
  return TEMPLATES.find((t) => t.id === id)!;
}

export const SIZES: Record<SheetSize, { w: number; h: number; label: string; sub?: string }> = {
  a4p: { w: 794, h: 1123, label: "A4 세로" },
  a4l: { w: 1123, h: 794, label: "A4 가로" },
  a5: { w: 559, h: 794, label: "테이블용", sub: "A5" },
};

/**
 * 템플릿·크기별 단(column) 수 후보. 첫 번째가 기본이고,
 * 메뉴가 많아 장 수가 늘어나면 뒤의 후보(단을 늘림)로 바꿔서 장 수를 줄인다.
 */
export function columnOptions(template: TemplateId, size: SheetSize): number[] {
  if (size === "a5") return template === "bunsik" || template === "nopo" ? [1] : [1];
  if (size === "a4l") return template === "nopo" || template === "bunsik" ? [3] : [2, 3];
  if (template === "pocha" || template === "cafe") return [1, 2];
  return [2];
}

const KEYWORDS: Record<Exclude<TemplateId, "nopo">, string[]> = {
  cafe: ["커피", "아메리카노", "라떼", "카페", "에스프레소", "에이드", "스무디", "케이크", "크로플", "와플", "디저트", "마카롱", "쿠키", "빙수", "프라푸치노", "밀크티", "유자차", "녹차"],
  bunsik: ["떡볶이", "김밥", "라면", "순대", "튀김", "어묵", "오뎅", "분식", "쫄면", "만두", "핫도그", "치킨", "돈가스", "주먹밥"],
  pocha: ["안주", "소주", "맥주", "하이볼", "사케", "와인", "칵테일", "포차", "꼬치", "골뱅이", "파전", "노가리", "오돌뼈", "닭발", "생맥주"],
};

/** 메뉴 이름을 보고 어울리는 템플릿을 추천 */
export function recommendTemplate(categories: Category[]): TemplateId {
  const names = categories.flatMap((c) => [c.nameKo, ...c.items.map((i) => i.nameKo)]).join(" ");
  const score = (words: string[]) => words.reduce((n, w) => n + (names.split(w).length - 1), 0);
  const scores = {
    cafe: score(KEYWORDS.cafe),
    bunsik: score(KEYWORDS.bunsik),
    pocha: score(KEYWORDS.pocha),
  };
  const total = categories.reduce((n, c) => n + c.items.length, 0) || 1;
  const best = (Object.entries(scores) as [TemplateId, number][]).sort((a, b) => b[1] - a[1])[0];
  // 메뉴의 3분의 1 이상이 해당 분위기 키워드와 맞을 때만 추천을 바꾼다
  if (best[1] >= Math.max(2, total / 3)) return best[0];
  return "nopo";
}
