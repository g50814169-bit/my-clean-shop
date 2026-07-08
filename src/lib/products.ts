export const CATEGORIES = [
  { id: "dresses", label: "Платья" },
  { id: "tops", label: "Верх" },
  { id: "bottoms", label: "Низ" },
  { id: "outerwear", label: "Верхняя одежда" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const categoryLabel = (id: string): string =>
  CATEGORIES.find((c) => c.id === id)?.label ?? id;

export interface Product {
  id: string;
  name: string;
  price: number;
  size: string | null;
  category: string;
  image_url: string | null;
  sort_order: number;
  created_at: string;
}

export const WHATSAPP_NUMBER = "77711757735";

export function whatsappLink(name: string, price: number): string {
  const priceStr = `${price.toLocaleString("ru-RU")} ₸`;
  const text = `Здравствуйте! Хочу заказать: ${name}, цена ${priceStr}`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function formatPrice(price: number): string {
  return `${price.toLocaleString("ru-RU")} ₸`;
}
