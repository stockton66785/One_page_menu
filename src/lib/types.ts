export type Lang = "en" | "ja" | "zh-Hans" | "zh-Hant";
export const ALL_LANGS: Lang[] = ["en", "ja", "zh-Hans", "zh-Hant"];

export type AllergenCode =
  | "egg" | "milk" | "buckwheat" | "peanut" | "soy" | "wheat" | "mackerel" | "crab" | "shrimp"
  | "pork" | "peach" | "tomato" | "sulfite" | "walnut" | "chicken" | "beef" | "squid" | "shellfish" | "pinenut";

export interface ItemTranslation {
  name: string;
  desc?: string;
}

export interface MenuItem {
  id: string;
  nameKo: string;
  /** 로마자 표기 (예: Kimchi-jjigae) */
  roman?: string;
  price: string; // 숫자만 (예: "9000"), 비어 있으면 가격 미표시
  /** AI 인식 확신도가 낮을 때 사장님에게 보여줄 이유 */
  issue?: string;
  tr: Partial<Record<Lang, ItemTranslation>>;
  /** 번역에 사용된 한국어 이름. nameKo와 다르면 다시 번역 필요 */
  trSource?: string;
  spicy: boolean;
  allergens: AllergenCode[];
  /** true = AI 추정값 그대로, false = 사장님이 확인/수정함 */
  allergensGuessed: boolean;
}

export interface Category {
  id: string;
  nameKo: string;
  tr: Partial<Record<Lang, string>>;
  trSource?: string;
  items: MenuItem[];
}

export type TemplateId = "nopo" | "pocha" | "cafe" | "bunsik";
export type SheetSize = "a4p" | "a4l" | "a5";
export type LangLayout = "combined" | "perLang";

export interface Design {
  template: TemplateId;
  accent: string;
  size: SheetSize;
  layout: LangLayout;
  showAllergens: boolean;
  /** 사장님이 템플릿을 직접 골랐는지 (안 골랐으면 메뉴를 보고 추천) */
  picked?: boolean;
}

export interface MenuDoc {
  shopName: string;
  langs: Lang[];
  categories: Category[];
  design: Design;
}

export interface Draft extends MenuDoc {
  /** 서버에 저장된 경우의 ID (수정 링크) */
  savedId?: string;
  savedAt?: number;
  /** 마지막 저장 이후 변경 여부 */
  dirty?: boolean;
  /** 사진 없이 직접 입력으로 시작했는지 */
  manual?: boolean;
  /** 마지막으로 머문 단계 (이어하기용) */
  lastStep?: Step;
  updatedAt: number;
}

export type Step = "photo" | "review" | "translate" | "design" | "done";
