import type {
  IProduct,
  ISearchResult,
  ISearchSuggestion,
  IProductFilters,
} from "../model/types";
import { simulateNetworkDelay } from "@/shared/lib/simulateDelay";

const mockProducts: IProduct[] = [
  {
    id: "p-001",
    name: "Многофункциональное устройство HP LaserJet Pro MFP M428fdw",
    description:
      "Лазерное МФУ с функциями печати, сканирования, копирования и факса. Скорость печати до 38 стр/мин.",
    price: 42500,
    unit: "шт.",
    categoryId: "g-1-1",
    categoryPath: [
      "Электроника и оргтехника",
      "Многофункциональные устройства (МФУ)",
    ],
    supplierId: "sup-1",
    supplierName: "ООО «ТехноПоставка»",
    imageUrl: "",
    views: 1842,
    offersCount: 14,
    inStock: true,
    sku: "HP-M428FDW",
    createdAt: "2026-01-15",
    semanticMatchStars: {
      matchesQuery: true,
      matchesRecent: true,
      matchesOrganization: true,
    },
  },
  {
    id: "p-002",
    name: "Мышь компьютерная Logitech B100 USB чёрная",
    description:
      "Проводная оптическая мышь. Разрешение 800 dpi. Подключение USB. Длина кабеля 1.8 м.",
    price: 590,
    unit: "шт.",
    categoryId: "g-1-2",
    categoryPath: ["Электроника и оргтехника", "Компьютерные мыши"],
    supplierId: "sup-2",
    supplierName: "АО «КомпьютерСнаб»",
    imageUrl: "",
    views: 3456,
    offersCount: 28,
    inStock: true,
    sku: "LOG-B100-BLK",
    createdAt: "2026-02-01",
  },
  {
    id: "p-003",
    name: "Веб-камера Logitech C920 HD Pro",
    description:
      "Full HD 1080p, автофокус, встроенный микрофон, коррекция освещения.",
    price: 8900,
    unit: "шт.",
    categoryId: "g-1-3",
    categoryPath: ["Электроника и оргтехника", "Веб-камеры"],
    supplierId: "sup-2",
    supplierName: "АО «КомпьютерСнаб»",
    imageUrl: "",
    views: 1250,
    offersCount: 9,
    inStock: true,
    sku: "LOG-C920",
    createdAt: "2026-01-20",
  },
  {
    id: "p-004",
    name: "Гарнитура Jabra Evolve2 40 UC Stereo USB-A",
    description:
      "Профессиональная гарнитура для UC-платформ. Пассивное шумоподавление, кнопка Busy Light.",
    price: 12400,
    unit: "шт.",
    categoryId: "g-1-4",
    categoryPath: ["Электроника и оргтехника", "Гарнитуры и наушники"],
    supplierId: "sup-3",
    supplierName: "ИП Сидоров А.В.",
    imageUrl: "",
    views: 876,
    offersCount: 6,
    inStock: true,
    sku: "JAB-E240-UC",
    createdAt: "2026-02-10",
  },
  {
    id: "p-005",
    name: 'Монитор Samsung LF27T350FHI 27" IPS Full HD',
    description:
      "27 дюймов, IPS-матрица, 1920x1080, 75 Гц, HDMI, VGA, без мерцания.",
    price: 18700,
    unit: "шт.",
    categoryId: "g-1-5",
    categoryPath: ["Электроника и оргтехника", "Мониторы"],
    supplierId: "sup-1",
    supplierName: "ООО «ТехноПоставка»",
    imageUrl: "",
    views: 2340,
    offersCount: 17,
    inStock: true,
    sku: "SAM-LF27T350",
    createdAt: "2026-01-05",
  },
  {
    id: "p-006",
    name: "Средство для мытья полов Presto Clean 5л",
    description:
      "Универсальное моющее средство для всех типов напольных покрытий. Концентрат.",
    price: 780,
    unit: "шт.",
    categoryId: "g-2-1",
    categoryPath: ["Хозяйственные товары", "Моющие средства"],
    supplierId: "sup-4",
    supplierName: "ООО «Чистый мир»",
    imageUrl: "",
    views: 456,
    offersCount: 11,
    inStock: true,
    sku: "PC-FLOOR-5L",
    createdAt: "2026-03-01",
  },
  {
    id: "p-007",
    name: "Бумага офисная SvetoCopy A4 80 г/м² 500 листов",
    description:
      "Бумага для оргтехники. Формат А4, плотность 80 г/м². Белизна 146% CIE.",
    price: 420,
    unit: "пачка",
    categoryId: "g-4-1",
    categoryPath: ["Канцелярские товары", "Бумага и блокноты"],
    supplierId: "sup-5",
    supplierName: "ООО «Офис-Центр»",
    imageUrl: "",
    views: 5670,
    offersCount: 35,
    inStock: true,
    sku: "SC-A4-500",
    createdAt: "2025-12-15",
  },
  {
    id: "p-008",
    name: "Краска водно-дисперсионная интерьерная Dulux 10л",
    description:
      "Для внутренних работ. Матовое покрытие, высокая укрывистость. Белая.",
    price: 5400,
    unit: "шт.",
    categoryId: "g-3-1",
    categoryPath: ["Строительство и ремонт", "Лакокрасочные материалы"],
    supplierId: "sup-6",
    supplierName: "ООО «СтройМастер»",
    imageUrl: "",
    views: 980,
    offersCount: 8,
    inStock: true,
    sku: "DLX-INT-10L",
    createdAt: "2026-02-20",
  },
  {
    id: "p-009",
    name: "Кресло офисное Бюрократ CH-330M ткань серая",
    description:
      "Механизм качания. Регулировка высоты. Нагрузка до 100 кг. Пластиковая крестовина.",
    price: 8900,
    unit: "шт.",
    categoryId: "g-6-1",
    categoryPath: ["Мебель", "Офисные кресла"],
    supplierId: "sup-7",
    supplierName: "ООО «МебельОфис»",
    imageUrl: "",
    views: 1560,
    offersCount: 12,
    inStock: true,
    sku: "BUR-CH330M-GR",
    createdAt: "2026-01-25",
  },
  {
    id: "p-010",
    name: "Микшерный пульт Behringer X32 RACK",
    description:
      "Цифровой рэковый микшер. 40 входных каналов, 25 шин, интегрированный WiFi.",
    price: 156000,
    unit: "шт.",
    categoryId: "g-1-1",
    categoryPath: [
      "Электроника и оргтехника",
      "Многофункциональные устройства (МФУ)",
    ],
    supplierId: "sup-8",
    supplierName: "ООО «Аудио-Про»",
    imageUrl: "",
    views: 340,
    offersCount: 3,
    inStock: true,
    sku: "BEH-X32-RACK",
    createdAt: "2026-03-10",
  },
  {
    id: "p-011",
    name: "Дезинфицирующее средство Аламинол 1л",
    description:
      "Концентрат для дезинфекции поверхностей и инструментов. Бактерицидное, вирулицидное действие.",
    price: 450,
    unit: "шт.",
    categoryId: "g-2-4",
    categoryPath: ["Хозяйственные товары", "Средства дезинфекции"],
    supplierId: "sup-4",
    supplierName: "ООО «Чистый мир»",
    imageUrl: "",
    views: 2100,
    offersCount: 19,
    inStock: true,
    sku: "ALM-1L",
    createdAt: "2026-02-05",
  },
  {
    id: "p-012",
    name: "Шуруповёрт Makita DF333DWAE 12V",
    description:
      "Аккумуляторный шуруповёрт. 2 скорости, крутящий момент 30 Нм, 2 аккумулятора в комплекте.",
    price: 9800,
    unit: "шт.",
    categoryId: "g-3-3",
    categoryPath: ["Строительство и ремонт", "Электроинструменты"],
    supplierId: "sup-6",
    supplierName: "ООО «СтройМастер»",
    imageUrl: "",
    views: 1780,
    offersCount: 15,
    inStock: true,
    sku: "MAK-DF333",
    createdAt: "2026-01-30",
  },
  {
    id: "p-013",
    name: "Клавиатура Logitech K120 USB чёрная",
    description:
      "Проводная мембранная клавиатура. Тихий ход клавиш, защита от влаги.",
    price: 980,
    unit: "шт.",
    categoryId: "g-1-6",
    categoryPath: ["Электроника и оргтехника", "Клавиатуры"],
    supplierId: "sup-2",
    supplierName: "АО «КомпьютерСнаб»",
    imageUrl: "",
    views: 2890,
    offersCount: 22,
    inStock: true,
    sku: "LOG-K120-BLK",
    createdAt: "2026-02-15",
  },
  {
    id: "p-014",
    name: "Вода питьевая Архыз 19л для кулера",
    description:
      "Природная питьевая вода из горных источников. Бутыль 19 литров для кулера.",
    price: 320,
    unit: "шт.",
    categoryId: "g-5-1",
    categoryPath: ["Продукты питания", "Напитки"],
    supplierId: "sup-9",
    supplierName: "ООО «Аква-Доставка»",
    imageUrl: "",
    views: 4200,
    offersCount: 8,
    inStock: true,
    sku: "ARH-19L",
    createdAt: "2026-03-05",
  },
  {
    id: "p-015",
    name: "Стол письменный IKEA BEKANT 160x80 см белый",
    description:
      "Письменный стол с регулируемой высотой. Столешница из меламиновой плёнки, стальной каркас.",
    price: 24900,
    unit: "шт.",
    categoryId: "g-6-2",
    categoryPath: ["Мебель", "Столы"],
    supplierId: "sup-7",
    supplierName: "ООО «МебельОфис»",
    imageUrl: "",
    views: 1120,
    offersCount: 5,
    inStock: true,
    sku: "IKEA-BEKANT-W",
    createdAt: "2026-02-25",
  },
  {
    id: "p-016",
    name: "Ручка шариковая Pilot BPS-GP-F синяя",
    description:
      "Масляные чернила, мягкое письмо, резиновый грип. Толщина линии 0.32 мм.",
    price: 85,
    unit: "шт.",
    categoryId: "g-4-2",
    categoryPath: ["Канцелярские товары", "Письменные принадлежности"],
    supplierId: "sup-5",
    supplierName: "ООО «Офис-Центр»",
    imageUrl: "",
    views: 7800,
    offersCount: 42,
    inStock: true,
    sku: "PLT-BPSGP-BL",
    createdAt: "2025-11-20",
  },
];

const synonymsMap: Record<string, string[]> = {
  мфу: ["многофункциональное устройство", "принтер", "сканер"],
  мышка: ["мышь компьютерная", "мышь"],
  мышь: ["мышка", "мышь компьютерная"],
  ноутбук: ["ноут", "лэптоп", "laptop"],
  пульт: ["микшерный пульт", "пульт управления"],
  ватрушка: ["ватрушки", "выпечка", "санки-ватрушка"],
  принтер: ["мфу", "печатающее устройство"],
  монитор: ["дисплей", "экран"],
};

const correctionsMap: Record<string, string> = {
  мониор: "монитор",
  принер: "принтер",
  мышка: "мышка",
  кливиатура: "клавиатура",
  клавиатра: "клавиатура",
  гарнтура: "гарнитура",
  шуруповёт: "шуруповёрт",
  буамга: "бумага",
  кресол: "кресло",
};

const searchProducts = (
  query: string,
  filters: Partial<IProductFilters> = {},
): IProduct[] => {
  const q = query.toLowerCase().trim();
  if (!q && !filters.categoryId) return mockProducts;

  let results = mockProducts;

  if (q) {
    const expandedTerms = [q, ...(synonymsMap[q] ?? [])];
    results = results.filter((p) =>
      expandedTerms.some(
        (term) =>
          p.name.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term) ||
          p.categoryPath.some((c) => c.toLowerCase().includes(term)),
      ),
    );
  }

  if (filters.categoryId) {
    results = results.filter((p) => p.categoryId === filters.categoryId);
  }

  if (filters.priceMin != null) {
    results = results.filter((p) => p.price >= filters.priceMin!);
  }

  if (filters.priceMax != null) {
    results = results.filter((p) => p.price <= filters.priceMax!);
  }

  if (filters.inStock != null) {
    results = results.filter((p) => p.inStock === filters.inStock);
  }

  if (filters.sortBy) {
    switch (filters.sortBy) {
      case "price_asc":
        results.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        results.sort((a, b) => b.price - a.price);
        break;
      case "offers_desc":
        results.sort((a, b) => b.offersCount - a.offersCount);
        break;
      case "offers_asc":
        results.sort((a, b) => a.offersCount - b.offersCount);
        break;
      case "views":
        results.sort((a, b) => b.views - a.views);
        break;
    }
  }

  return results;
};

export const fetchProducts = async (
  filters: Partial<IProductFilters> = {},
): Promise<ISearchResult> => {
  await simulateNetworkDelay();

  const query = filters.query ?? "";
  const corrected = correctionsMap[query.toLowerCase().trim()];
  const effectiveQuery = corrected ?? query;

  const products = searchProducts(effectiveQuery, filters);

  return {
    products,
    totalCount: products.length,
    correctedQuery: corrected ? effectiveQuery : undefined,
    suggestions: [],
    appliedFilters: filters,
  };
};

export const fetchSearchSuggestions = async (
  query: string,
): Promise<ISearchSuggestion[]> => {
  await simulateNetworkDelay(200);

  const q = query.toLowerCase().trim();
  if (!q) return [];

  const suggestions: ISearchSuggestion[] = [];

  const matchingProducts = mockProducts
    .filter((p) => p.name.toLowerCase().includes(q))
    .slice(0, 3);

  matchingProducts.forEach((p) => {
    suggestions.push({
      id: `sug-prod-${p.id}`,
      text: p.name,
      type: "product",
      highlight: q,
    });
  });

  const correction = correctionsMap[q];
  if (correction) {
    suggestions.unshift({
      id: `sug-corr-${correction}`,
      text: correction,
      type: "correction",
      highlight: q,
    });
  }

  const categoryMatches = [
    "Электроника и оргтехника",
    "Хозяйственные товары",
    "Строительство и ремонт",
    "Канцелярские товары",
    "Продукты питания",
    "Мебель",
  ].filter((c) => c.toLowerCase().includes(q));

  categoryMatches.slice(0, 2).forEach((c, i) => {
    suggestions.push({
      id: `sug-cat-${i}`,
      text: c,
      type: "category",
    });
  });

  return suggestions.slice(0, 7);
};

export const fetchPopularProducts = async (): Promise<IProduct[]> => {
  await simulateNetworkDelay(500);
  return [...mockProducts].sort((a, b) => b.views - a.views).slice(0, 8);
};

export const fetchProductById = async (
  id: string,
): Promise<IProduct | null> => {
  await simulateNetworkDelay(300);
  const fromMock = mockProducts.find((p) => p.id === id);
  if (fromMock) return fromMock;

  if (id.startsWith("nm-")) {
    const nm = id.slice(3);
    return {
      id,
      name: `Товар ${nm}`,
      description:
        "Карточка по результату поиска. Детальные данные появятся после подключения каталога к API.",
      price: 0,
      unit: "шт.",
      categoryId: "semantic",
      categoryPath: ["Результаты поиска"],
      supplierId: "semantic",
      supplierName: "Каталог (мок)",
      imageUrl: "",
      views: 0,
      offersCount: 0,
      inStock: true,
      sku: `NM-${nm}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
  }

  return null;
};
