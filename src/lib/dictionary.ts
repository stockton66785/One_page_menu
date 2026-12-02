import type { AllergenCode, Lang } from "./types";

/**
 * 자주 쓰는 메뉴의 기본 번역 사전.
 * - API 키가 없는 데모 모드에서 번역 대신 사용
 * - 실제 모드에서도 AI 결과가 비어 있을 때 대체값으로 사용
 * 표기 원칙: 고유 음식명은 로마자 음역 + 이해를 돕는 영어 설명 (한식메뉴 외국어 표기 방식)
 */
export interface DictEntry {
  roman: string;
  spicy?: boolean;
  allergens?: AllergenCode[];
  t: Record<Lang, [name: string, desc: string]>;
}

export const DISH_DICT: Record<string, DictEntry> = {
  김치찌개: {
    roman: "Kimchi-jjigae", spicy: true, allergens: ["pork", "soy"],
    t: {
      en: ["Kimchi Stew", "Spicy stew with aged kimchi, pork and tofu"],
      ja: ["キムチチゲ", "熟成キムチと豚肉、豆腐の辛いスープ"],
      "zh-Hans": ["泡菜汤", "用熟成泡菜、猪肉和豆腐煮的辣汤"],
      "zh-Hant": ["泡菜湯", "用熟成泡菜、豬肉和豆腐煮的辣湯"],
    },
  },
  된장찌개: {
    roman: "Doenjang-jjigae", allergens: ["soy"],
    t: {
      en: ["Soybean Paste Stew", "Savory stew with tofu, zucchini and potato"],
      ja: ["テンジャンチゲ", "韓国味噌に豆腐と野菜を入れたスープ"],
      "zh-Hans": ["大酱汤", "用韩式大酱、豆腐和蔬菜煮的汤"],
      "zh-Hant": ["大醬湯", "用韓式大醬、豆腐和蔬菜煮的湯"],
    },
  },
  순두부찌개: {
    roman: "Sundubu-jjigae", spicy: true, allergens: ["soy"],
    t: {
      en: ["Soft Tofu Stew", "Spicy stew with silky soft tofu"],
      ja: ["スンドゥブチゲ", "おぼろ豆腐の辛いスープ"],
      "zh-Hans": ["嫩豆腐汤", "加入嫩豆腐的辣汤"],
      "zh-Hant": ["嫩豆腐湯", "加入嫩豆腐的辣湯"],
    },
  },
  제육볶음: {
    roman: "Jeyuk-bokkeum", spicy: true, allergens: ["pork", "soy", "wheat"],
    t: {
      en: ["Spicy Stir-fried Pork", "Pork stir-fried in a sweet and spicy chili sauce"],
      ja: ["豚肉の甘辛炒め", "豚肉を甘辛いコチュジャンだれで炒めた料理"],
      "zh-Hans": ["辣炒猪肉", "用甜辣酱炒的猪肉"],
      "zh-Hant": ["辣炒豬肉", "用甜辣醬炒的豬肉"],
    },
  },
  비빔밥: {
    roman: "Bibimbap", allergens: ["egg", "soy", "wheat"],
    t: {
      en: ["Bibimbap", "Rice topped with vegetables, egg and chili paste"],
      ja: ["ビビンバ", "野菜と卵、コチュジャンをのせて混ぜるご飯"],
      "zh-Hans": ["拌饭", "米饭配蔬菜、鸡蛋和辣椒酱，拌匀后食用"],
      "zh-Hant": ["拌飯", "米飯配蔬菜、雞蛋和辣椒醬，拌勻後食用"],
    },
  },
  계란말이: {
    roman: "Gyeran-mari", allergens: ["egg"],
    t: {
      en: ["Rolled Omelette", "Fluffy rolled egg with chopped vegetables"],
      ja: ["韓国風卵焼き", "刻み野菜を入れたふんわり卵焼き"],
      "zh-Hans": ["鸡蛋卷", "加入蔬菜碎的松软鸡蛋卷"],
      "zh-Hant": ["雞蛋捲", "加入蔬菜碎的鬆軟雞蛋捲"],
    },
  },
  불고기: {
    roman: "Bulgogi", allergens: ["beef", "soy", "wheat"],
    t: {
      en: ["Bulgogi", "Thinly sliced beef marinated in sweet soy sauce"],
      ja: ["プルコギ", "甘い醤油だれに漬けた薄切り牛肉"],
      "zh-Hans": ["烤牛肉", "用甜酱油腌制的薄切牛肉"],
      "zh-Hant": ["烤牛肉", "用甜醬油醃製的薄切牛肉"],
    },
  },
  삼겹살: {
    roman: "Samgyeopsal", allergens: ["pork"],
    t: {
      en: ["Grilled Pork Belly", "Pork belly grilled at your table"],
      ja: ["サムギョプサル", "テーブルで焼く豚バラ肉"],
      "zh-Hans": ["烤五花肉", "在餐桌上现烤的五花肉"],
      "zh-Hant": ["烤五花肉", "在餐桌上現烤的五花肉"],
    },
  },
  냉면: {
    roman: "Naengmyeon", allergens: ["buckwheat", "wheat", "beef", "egg"],
    t: {
      en: ["Cold Buckwheat Noodles", "Chewy noodles in chilled broth"],
      ja: ["冷麺", "冷たいスープで食べるコシのある麺"],
      "zh-Hans": ["冷面", "配冰凉汤底的筋道面条"],
      "zh-Hant": ["冷麵", "配冰涼湯底的筋道麵條"],
    },
  },
  갈비탕: {
    roman: "Galbi-tang", allergens: ["beef", "soy"],
    t: {
      en: ["Short Rib Soup", "Clear soup with tender beef short ribs"],
      ja: ["カルビタン", "牛カルビを煮込んだ澄んだスープ"],
      "zh-Hans": ["排骨汤", "用牛排骨炖煮的清汤"],
      "zh-Hant": ["排骨湯", "用牛排骨燉煮的清湯"],
    },
  },
  떡볶이: {
    roman: "Tteokbokki", spicy: true, allergens: ["wheat", "soy"],
    t: {
      en: ["Spicy Rice Cakes", "Chewy rice cakes in sweet and spicy sauce"],
      ja: ["トッポッキ", "もちもちの餅を甘辛いソースで煮た料理"],
      "zh-Hans": ["辣炒年糕", "用甜辣酱煮的年糕"],
      "zh-Hant": ["辣炒年糕", "用甜辣醬煮的年糕"],
    },
  },
  김밥: {
    roman: "Gimbap", allergens: ["egg"],
    t: {
      en: ["Seaweed Rice Roll", "Rice and vegetables rolled in seaweed"],
      ja: ["キンパ", "ご飯と具材を海苔で巻いた韓国風のり巻き"],
      "zh-Hans": ["紫菜包饭", "用紫菜卷起米饭和蔬菜"],
      "zh-Hant": ["紫菜包飯", "用紫菜捲起米飯和蔬菜"],
    },
  },
  라면: {
    roman: "Ramyeon", spicy: true, allergens: ["wheat", "soy"],
    t: {
      en: ["Korean Ramen", "Spicy Korean instant noodle soup"],
      ja: ["韓国ラーメン（ラミョン）", "辛口の韓国インスタント麺"],
      "zh-Hans": ["韩国拉面", "韩式辣味方便面"],
      "zh-Hant": ["韓國拉麵", "韓式辣味泡麵"],
    },
  },
  순대: {
    roman: "Sundae", allergens: ["pork"],
    t: {
      en: ["Korean Blood Sausage", "Pork casing stuffed with glass noodles"],
      ja: ["スンデ", "春雨などを詰めた韓国風腸詰め"],
      "zh-Hans": ["米肠", "灌入粉条等的韩式血肠"],
      "zh-Hant": ["米腸", "灌入冬粉等的韓式血腸"],
    },
  },
  튀김: {
    roman: "Twigim", allergens: ["wheat", "egg"],
    t: {
      en: ["Korean Fritters", "Assorted deep-fried snacks"],
      ja: ["韓国風天ぷら", "いろいろな具材の揚げ物"],
      "zh-Hans": ["炸物", "各式油炸小吃"],
      "zh-Hant": ["炸物", "各式油炸小吃"],
    },
  },
  어묵: {
    roman: "Eomuk", allergens: ["wheat"],
    t: {
      en: ["Fish Cake", "Fish cake skewers in warm broth"],
      ja: ["韓国おでん", "温かいスープの練り物串"],
      "zh-Hans": ["鱼糕", "热汤里的鱼糕串"],
      "zh-Hant": ["魚糕", "熱湯裡的魚糕串"],
    },
  },
  해물파전: {
    roman: "Haemul-pajeon", allergens: ["wheat", "egg", "squid", "shrimp", "shellfish"],
    t: {
      en: ["Seafood Green Onion Pancake", "Crispy pancake with seafood and green onion"],
      ja: ["海鮮チヂミ", "海鮮とねぎのカリッと焼いたチヂミ"],
      "zh-Hans": ["海鲜葱饼", "加入海鲜和大葱的煎饼"],
      "zh-Hant": ["海鮮蔥餅", "加入海鮮和大蔥的煎餅"],
    },
  },
  공기밥: {
    roman: "Gonggi-bap",
    t: {
      en: ["Steamed Rice", "A bowl of white rice"],
      ja: ["ご飯", "白いご飯"],
      "zh-Hans": ["米饭", "一碗白米饭"],
      "zh-Hant": ["白飯", "一碗白米飯"],
    },
  },
  소주: {
    roman: "Soju",
    t: {
      en: ["Soju", "Korean distilled spirit"],
      ja: ["焼酎（ソジュ）", "韓国の焼酎"],
      "zh-Hans": ["烧酒", "韩国烧酒"],
      "zh-Hant": ["燒酒", "韓國燒酒"],
    },
  },
  맥주: {
    roman: "Maekju",
    t: {
      en: ["Beer", ""],
      ja: ["ビール", ""],
      "zh-Hans": ["啤酒", ""],
      "zh-Hant": ["啤酒", ""],
    },
  },
  막걸리: {
    roman: "Makgeolli",
    t: {
      en: ["Makgeolli (Rice Wine)", "Milky Korean rice wine"],
      ja: ["マッコリ", "韓国のにごり酒"],
      "zh-Hans": ["马格利酒", "韩国传统米酒"],
      "zh-Hant": ["馬格利酒", "韓國傳統米酒"],
    },
  },
  아메리카노: {
    roman: "Amerikano",
    t: {
      en: ["Americano", ""],
      ja: ["アメリカーノ", ""],
      "zh-Hans": ["美式咖啡", ""],
      "zh-Hant": ["美式咖啡", ""],
    },
  },
  카페라떼: {
    roman: "Kape-latte", allergens: ["milk"],
    t: {
      en: ["Café Latte", ""],
      ja: ["カフェラテ", ""],
      "zh-Hans": ["拿铁咖啡", ""],
      "zh-Hant": ["拿鐵咖啡", ""],
    },
  },
};

export const CATEGORY_DICT: Record<string, Record<Lang, string>> = {
  식사: { en: "Meals", ja: "お食事", "zh-Hans": "餐点", "zh-Hant": "餐點" },
  메인: { en: "Main Dishes", ja: "メイン", "zh-Hans": "主菜", "zh-Hant": "主菜" },
  주류: { en: "Drinks", ja: "お酒", "zh-Hans": "酒类", "zh-Hant": "酒類" },
  술: { en: "Drinks", ja: "お酒", "zh-Hans": "酒类", "zh-Hant": "酒類" },
  음료: { en: "Beverages", ja: "ドリンク", "zh-Hans": "饮料", "zh-Hant": "飲料" },
  안주: { en: "Bar Snacks", ja: "おつまみ", "zh-Hans": "下酒菜", "zh-Hant": "下酒菜" },
  사이드: { en: "Sides", ja: "サイドメニュー", "zh-Hans": "配菜", "zh-Hant": "配菜" },
  커피: { en: "Coffee", ja: "コーヒー", "zh-Hans": "咖啡", "zh-Hant": "咖啡" },
  디저트: { en: "Dessert", ja: "デザート", "zh-Hans": "甜点", "zh-Hant": "甜點" },
  분식: { en: "Street Snacks", ja: "軽食", "zh-Hans": "小吃", "zh-Hant": "小吃" },
  메뉴: { en: "Menu", ja: "メニュー", "zh-Hans": "菜单", "zh-Hant": "菜單" },
  추가: { en: "Extras", ja: "追加", "zh-Hans": "加点", "zh-Hant": "加點" },
};

/** 데모 모드의 "사진 인식" 결과 */
export const DEMO_SCAN = {
  categories: [
    {
      name: "식사",
      items: [
        { name: "김치찌개", price: "9000" },
        { name: "된장찌개", price: "9000" },
        { name: "제육볶음", price: "10000" },
        { name: "비빔밥", price: "", issue: "사진에서 가격이 흐리게 보여요. 맞는 가격을 적어주세요." },
        { name: "계란말이", price: "8000" },
      ],
    },
    {
      name: "주류",
      items: [
        { name: "소주", price: "5000" },
        { name: "맥주", price: "5000" },
        { name: "막걸리", price: "6000" },
      ],
    },
  ],
};
