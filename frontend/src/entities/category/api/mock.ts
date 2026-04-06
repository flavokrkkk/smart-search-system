import type { ICategory, ICategoryTree } from "../model/types";
import { simulateNetworkDelay } from "@/shared/lib/simulateDelay";

const goodsCategories: ICategory[] = [
  {
    id: "g-1",
    name: "Электроника и оргтехника",
    parentId: null,
    type: "goods",
    icon: "Monitor",
    productCount: 1240,
    children: [
      { id: "g-1-1", name: "Многофункциональные устройства (МФУ)", parentId: "g-1", type: "goods", productCount: 186 },
      { id: "g-1-2", name: "Компьютерные мыши", parentId: "g-1", type: "goods", productCount: 312 },
      { id: "g-1-3", name: "Веб-камеры", parentId: "g-1", type: "goods", productCount: 94 },
      { id: "g-1-4", name: "Гарнитуры и наушники", parentId: "g-1", type: "goods", productCount: 178 },
      { id: "g-1-5", name: "Мониторы", parentId: "g-1", type: "goods", productCount: 256 },
      { id: "g-1-6", name: "Клавиатуры", parentId: "g-1", type: "goods", productCount: 214 },
    ],
  },
  {
    id: "g-2",
    name: "Хозяйственные товары",
    parentId: null,
    type: "goods",
    icon: "Sparkles",
    productCount: 890,
    children: [
      { id: "g-2-1", name: "Моющие средства", parentId: "g-2", type: "goods", productCount: 234 },
      { id: "g-2-2", name: "Бумажная продукция", parentId: "g-2", type: "goods", productCount: 156 },
      { id: "g-2-3", name: "Инвентарь для уборки", parentId: "g-2", type: "goods", productCount: 312 },
      { id: "g-2-4", name: "Средства дезинфекции", parentId: "g-2", type: "goods", productCount: 188 },
    ],
  },
  {
    id: "g-3",
    name: "Строительство и ремонт",
    parentId: null,
    type: "goods",
    icon: "Hammer",
    productCount: 2100,
    children: [
      { id: "g-3-1", name: "Лакокрасочные материалы", parentId: "g-3", type: "goods", productCount: 456 },
      { id: "g-3-2", name: "Крепёжные изделия", parentId: "g-3", type: "goods", productCount: 678 },
      { id: "g-3-3", name: "Электроинструменты", parentId: "g-3", type: "goods", productCount: 345 },
      { id: "g-3-4", name: "Сантехника", parentId: "g-3", type: "goods", productCount: 621 },
    ],
  },
  {
    id: "g-4",
    name: "Канцелярские товары",
    parentId: null,
    type: "goods",
    icon: "PenTool",
    productCount: 1560,
    children: [
      { id: "g-4-1", name: "Бумага и блокноты", parentId: "g-4", type: "goods", productCount: 420 },
      { id: "g-4-2", name: "Письменные принадлежности", parentId: "g-4", type: "goods", productCount: 380 },
      { id: "g-4-3", name: "Папки и скоросшиватели", parentId: "g-4", type: "goods", productCount: 290 },
      { id: "g-4-4", name: "Степлеры и дыроколы", parentId: "g-4", type: "goods", productCount: 470 },
    ],
  },
  {
    id: "g-5",
    name: "Продукты питания",
    parentId: null,
    type: "goods",
    icon: "Apple",
    productCount: 780,
    children: [
      { id: "g-5-1", name: "Напитки", parentId: "g-5", type: "goods", productCount: 210 },
      { id: "g-5-2", name: "Выпечка и кондитерские изделия", parentId: "g-5", type: "goods", productCount: 180 },
      { id: "g-5-3", name: "Молочная продукция", parentId: "g-5", type: "goods", productCount: 150 },
      { id: "g-5-4", name: "Мясная продукция", parentId: "g-5", type: "goods", productCount: 240 },
    ],
  },
  {
    id: "g-6",
    name: "Мебель",
    parentId: null,
    type: "goods",
    icon: "Armchair",
    productCount: 650,
    children: [
      { id: "g-6-1", name: "Офисные кресла", parentId: "g-6", type: "goods", productCount: 180 },
      { id: "g-6-2", name: "Столы", parentId: "g-6", type: "goods", productCount: 220 },
      { id: "g-6-3", name: "Шкафы и стеллажи", parentId: "g-6", type: "goods", productCount: 250 },
    ],
  },
];

const worksCategories: ICategory[] = [
  {
    id: "w-1",
    name: "Строительные работы",
    parentId: null,
    type: "works",
    icon: "HardHat",
    productCount: 540,
    children: [
      { id: "w-1-1", name: "Капитальный ремонт", parentId: "w-1", type: "works", productCount: 180 },
      { id: "w-1-2", name: "Отделочные работы", parentId: "w-1", type: "works", productCount: 230 },
      { id: "w-1-3", name: "Электромонтажные работы", parentId: "w-1", type: "works", productCount: 130 },
    ],
  },
  {
    id: "w-2",
    name: "Разработка и IT",
    parentId: null,
    type: "works",
    icon: "Code",
    productCount: 320,
    children: [
      { id: "w-2-1", name: "Разработка ПО", parentId: "w-2", type: "works", productCount: 150 },
      { id: "w-2-2", name: "Разработка проектной документации", parentId: "w-2", type: "works", productCount: 170 },
    ],
  },
  {
    id: "w-3",
    name: "Производство",
    parentId: null,
    type: "works",
    icon: "Factory",
    productCount: 280,
    children: [
      { id: "w-3-1", name: "Изготовление наградной продукции", parentId: "w-3", type: "works", productCount: 120 },
      { id: "w-3-2", name: "Полиграфия и печать", parentId: "w-3", type: "works", productCount: 160 },
    ],
  },
];

const servicesCategories: ICategory[] = [
  {
    id: "s-1",
    name: "Образование",
    parentId: null,
    type: "services",
    icon: "GraduationCap",
    productCount: 410,
    children: [
      { id: "s-1-1", name: "Профессиональное обучение", parentId: "s-1", type: "services", productCount: 200 },
      { id: "s-1-2", name: "Повышение квалификации", parentId: "s-1", type: "services", productCount: 210 },
    ],
  },
  {
    id: "s-2",
    name: "Медицинские услуги",
    parentId: null,
    type: "services",
    icon: "Heart",
    productCount: 360,
    children: [
      { id: "s-2-1", name: "Скорая помощь", parentId: "s-2", type: "services", productCount: 120 },
      { id: "s-2-2", name: "Диагностика", parentId: "s-2", type: "services", productCount: 240 },
    ],
  },
  {
    id: "s-3",
    name: "Транспортные услуги",
    parentId: null,
    type: "services",
    icon: "Truck",
    productCount: 290,
    children: [
      { id: "s-3-1", name: "Грузоперевозки", parentId: "s-3", type: "services", productCount: 150 },
      { id: "s-3-2", name: "Пассажирские перевозки", parentId: "s-3", type: "services", productCount: 140 },
    ],
  },
];

export const mockCategoryTree: ICategoryTree = {
  goods: goodsCategories,
  works: worksCategories,
  services: servicesCategories,
};

export const getAllCategories = (): ICategory[] => {
  const flatten = (cats: ICategory[]): ICategory[] =>
    cats.flatMap((c) => [c, ...(c.children ? flatten(c.children) : [])]);

  return [
    ...flatten(goodsCategories),
    ...flatten(worksCategories),
    ...flatten(servicesCategories),
  ];
};

export const fetchCategoryTree = async (): Promise<ICategoryTree> => {
  await simulateNetworkDelay(400);
  return mockCategoryTree;
};

export const fetchCategoriesByType = async (type: "goods" | "works" | "services"): Promise<ICategory[]> => {
  await simulateNetworkDelay(300);
  return mockCategoryTree[type];
};
