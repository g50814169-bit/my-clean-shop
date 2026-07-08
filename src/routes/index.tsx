import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, MessageCircle, Package, Ruler, ShoppingBag, Instagram, Phone, MapPin } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, categoryLabel, formatPrice, whatsappLink, type Product } from "@/lib/products";
import heroImg from "@/assets/hero.jpg";
import aboutImg from "@/assets/about.jpg";

export const Route = createFileRoute("/")({
  component: Landing,
});

function useReveal() {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("reveal-in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 },
    );
    el.querySelectorAll<HTMLElement>("[data-reveal]").forEach((n) => {
      n.classList.add("reveal");
      io.observe(n);
    });
    return () => io.disconnect();
  }, []);
  return ref;
}

function Landing() {
  const rootRef = useReveal();
  const [activeCat, setActiveCat] = useState<string>("all");

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Product[];
    },
  });

  const filtered = useMemo(
    () => (activeCat === "all" ? products : products.filter((p) => p.category === activeCat)),
    [products, activeCat],
  );

  return (
    <main ref={rootRef as React.RefObject<HTMLElement>} className="min-h-screen bg-background text-foreground">
      {/* NAV */}
      <header className="fixed top-0 left-0 right-0 z-40 backdrop-blur-md bg-background/70 border-b border-border/40">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
          <a href="#top" className="font-display text-xl md:text-2xl font-semibold tracking-tight">
            Женская <span className="italic text-rose-deep">одежда</span>
          </a>
          <nav className="hidden md:flex gap-8 text-sm text-muted-foreground">
            <a href="#catalog" className="hover:text-foreground transition-colors">Каталог</a>
            <a href="#about" className="hover:text-foreground transition-colors">О нас</a>
            <a href="#contacts" className="hover:text-foreground transition-colors">Контакты</a>
          </nav>
          <Link
            to="/admin"
            className="text-xs text-muted-foreground/70 hover:text-foreground transition-colors"
          >
            Админ
          </Link>
        </div>
      </header>

      {/* HERO */}
      <section id="top" className="relative min-h-[100svh] flex items-center overflow-hidden pt-16">
        <div className="absolute inset-0">
          <img
            src={heroImg}
            alt="Женская одежда — весенняя коллекция"
            className="w-full h-full object-cover"
            width={1600}
            height={1800}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/85 via-background/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-5 md:px-8 py-20 md:py-32 w-full">
          <div className="max-w-2xl">
            <div data-reveal className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose/40 backdrop-blur-sm text-xs uppercase tracking-[0.2em] text-foreground/80 mb-8">
              <Sparkles className="w-3.5 h-3.5" />
              Новая коллекция
            </div>
            <h1
              data-reveal
              className="font-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-semibold leading-[0.95] tracking-tight"
            >
              Одежда, в которой
              <span className="block italic text-rose-deep">хочется жить.</span>
            </h1>
            <p data-reveal className="mt-6 text-lg md:text-xl text-muted-foreground max-w-lg leading-relaxed">
              Тщательно отобранные образы для каждого дня — от нежных платьев до тёплой верхней одежды.
              Быстрый заказ в WhatsApp, без корзин и лишних шагов.
            </p>
            <div data-reveal className="mt-10 flex flex-wrap gap-4">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-foreground text-background font-medium shadow-soft hover:shadow-lift hover:-translate-y-0.5 transition-all"
              >
                <ShoppingBag className="w-4 h-4" />
                Смотреть каталог
              </a>
              <a
                href="#about"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full border border-foreground/20 hover:border-foreground/60 transition-colors"
              >
                О бренде
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-20 md:py-28">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-10">
          {[
            { icon: Sparkles, title: "Новинки каждую неделю", text: "Свежие поступления регулярно" },
            { icon: MessageCircle, title: "Быстрый заказ", text: "Один клик — и мы в WhatsApp" },
            { icon: Package, title: "Всегда в наличии", text: "Отправляем в день заказа" },
            { icon: Ruler, title: "Актуальные размеры", text: "От XS до XXL" },
          ].map((f, i) => (
            <div key={i} data-reveal className="group">
              <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center mb-5 group-hover:bg-rose transition-colors">
                <f.icon className="w-6 h-6 text-accent-foreground" />
              </div>
              <h3 className="font-display text-xl md:text-2xl mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CATALOG */}
      <section id="catalog" className="max-w-7xl mx-auto px-5 md:px-8 py-16 md:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div data-reveal>
            <div className="text-xs uppercase tracking-[0.25em] text-rose-deep mb-3">Каталог</div>
            <h2 className="font-display text-4xl md:text-6xl leading-tight">
              Выберите свой <span className="italic">образ</span>
            </h2>
          </div>
        </div>

        <div data-reveal className="flex flex-wrap gap-2 md:gap-3 mb-12">
          <CatChip active={activeCat === "all"} onClick={() => setActiveCat("all")}>Все</CatChip>
          {CATEGORIES.map((c) => (
            <CatChip key={c.id} active={activeCat === c.id} onClick={() => setActiveCat(c.id)}>
              {c.label}
            </CatChip>
          ))}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-8">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] bg-muted animate-pulse rounded-2xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-border rounded-3xl bg-muted/40">
            <ShoppingBag className="w-10 h-10 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">
              {products.length === 0
                ? "Скоро здесь появятся товары. Загляните позже."
                : "В этой категории пока нет товаров."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-8">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* ABOUT */}
      <section id="about" className="bg-rose/30 py-20 md:py-32">
        <div className="max-w-7xl mx-auto px-5 md:px-8 grid md:grid-cols-2 gap-12 md:gap-20 items-center">
          <div data-reveal className="relative">
            <img
              src={aboutImg}
              alt="Наш бренд"
              loading="lazy"
              width={1400}
              height={1200}
              className="rounded-3xl w-full h-auto object-cover shadow-lift"
            />
            <div className="absolute -bottom-6 -right-6 hidden md:block bg-background rounded-2xl p-6 shadow-soft max-w-[220px]">
              <div className="font-display text-3xl text-rose-deep">5+ лет</div>
              <div className="text-xs text-muted-foreground mt-1">Радуем клиенток каждый сезон</div>
            </div>
          </div>
          <div data-reveal>
            <div className="text-xs uppercase tracking-[0.25em] text-rose-deep mb-3">О нас</div>
            <h2 className="font-display text-4xl md:text-6xl leading-tight mb-6">
              Мы любим одежду так же, <span className="italic">как и вы</span>
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-4 text-lg">
              Мы — небольшой бренд, который тщательно выбирает каждую вещь. Никакого масс-маркета:
              только модели, которые нам самим хочется носить.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              Помогаем подобрать размер, отвечаем в мессенджерах, отправляем в день заказа.
              Пишите — мы всегда на связи.
            </p>
          </div>
        </div>
      </section>

      {/* CONTACTS */}
      <section id="contacts" className="max-w-7xl mx-auto px-5 md:px-8 py-20 md:py-28">
        <div className="text-center mb-14" data-reveal>
          <div className="text-xs uppercase tracking-[0.25em] text-rose-deep mb-3">Контакты</div>
          <h2 className="font-display text-4xl md:text-6xl leading-tight">
            Напишите нам <span className="italic">прямо сейчас</span>
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5 md:gap-6 max-w-4xl mx-auto">
          <a
            href="https://wa.me/77711757735"
            target="_blank"
            rel="noopener noreferrer"
            data-reveal
            className="group p-8 rounded-3xl bg-card border border-border hover:border-whatsapp hover:shadow-soft transition-all"
          >
            <MessageCircle className="w-7 h-7 text-whatsapp mb-4" />
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">WhatsApp</div>
            <div className="font-display text-xl">+7 771 175 7735</div>
          </a>
          <a
            href="tel:+77711757735"
            data-reveal
            className="group p-8 rounded-3xl bg-card border border-border hover:border-rose-deep hover:shadow-soft transition-all"
          >
            <Phone className="w-7 h-7 text-rose-deep mb-4" />
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Телефон</div>
            <div className="font-display text-xl">+7 771 175 7735</div>
          </a>
          <div
            data-reveal
            className="p-8 rounded-3xl bg-card border border-border"
          >
            <MapPin className="w-7 h-7 text-rose-deep mb-4" />
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Режим</div>
            <div className="font-display text-xl">Ежедневно 10:00–22:00</div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-10 text-center text-sm text-muted-foreground">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Instagram className="w-4 h-4" />
          <span>© {new Date().getFullYear()} Женская одежда</span>
        </div>
      </footer>
    </main>
  );
}

function CatChip({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "px-5 py-2.5 rounded-full text-sm transition-all border " +
        (active
          ? "bg-foreground text-background border-foreground shadow-soft"
          : "bg-transparent text-foreground border-border hover:border-foreground/60")
      }
    >
      {children}
    </button>
  );
}

function ProductCard({ product }: { product: Product }) {
  return (
    <article
      data-reveal
      className="group card-hover flex flex-col"
    >
      <a
        href={whatsappLink(product.name, product.price)}
        target="_blank"
        rel="noopener noreferrer"
        className="relative block overflow-hidden rounded-2xl bg-muted aspect-[3/4]"
      >
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <ShoppingBag className="w-10 h-10" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      </a>

      <div className="pt-4 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg md:text-xl leading-snug">{product.name}</h3>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="uppercase tracking-widest">{categoryLabel(product.category)}</span>
          {product.size && (
            <>
              <span>·</span>
              <span>Размер {product.size}</span>
            </>
          )}
        </div>
        <div className="mt-1 font-display text-2xl md:text-3xl text-rose-deep">
          {formatPrice(product.price)}
        </div>
        <a
          href={whatsappLink(product.name, product.price)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-whatsapp text-whatsapp-foreground text-sm font-medium hover:opacity-90 hover:-translate-y-0.5 transition-all shadow-soft"
        >
          <MessageCircle className="w-4 h-4" />
          Заказать в WhatsApp
        </a>
      </div>
    </article>
  );
}
