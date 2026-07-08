import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import Papa from "papaparse";
import imageCompression from "browser-image-compression";
import { Edit3, Trash2, LogOut, Upload, Plus, KeyRound, X } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import {
  adminStatus,
  adminLogin,
  adminLogout,
  adminChangePassword,
  upsertProduct,
  deleteProduct,
  bulkImportProducts,
} from "@/lib/admin.functions";
import { CATEGORIES, categoryLabel, formatPrice, type Product } from "@/lib/products";

export const Route = createFileRoute("/admin")({
  ssr: false,
  component: AdminPage,
});

function AdminPage() {
  const statusFn = useServerFn(adminStatus);
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin-status"],
    queryFn: () => statusFn(),
    staleTime: 0,
  });

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Загрузка…</div>;
  }
  if (!data?.unlocked) return <LoginScreen onLoggedIn={() => refetch()} />;
  return <Dashboard onLogout={() => refetch()} />;
}

function LoginScreen({ onLoggedIn }: { onLoggedIn: () => void }) {
  const loginFn = useServerFn(adminLogin);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(false);
    const res = await loginFn({ data: { password: pw } });
    setBusy(false);
    if (res.ok) onLoggedIn();
    else setErr(true);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-rose/20 px-5">
      <form
        onSubmit={submit}
        className="w-full max-w-sm bg-card border border-border rounded-3xl p-8 shadow-soft"
      >
        <div className="text-center mb-8">
          <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-rose flex items-center justify-center">
            <KeyRound className="w-5 h-5 text-rose-deep" />
          </div>
          <h1 className="font-display text-2xl">Админ-панель</h1>
          <p className="text-sm text-muted-foreground mt-1">Введите пароль для входа</p>
        </div>
        <input
          type="password"
          autoFocus
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="Пароль"
          className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:border-rose-deep focus:outline-none transition-colors"
        />
        {err && <p className="text-sm text-destructive mt-3">Неверный пароль</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-5 w-full py-3 rounded-xl bg-foreground text-background font-medium disabled:opacity-60"
        >
          {busy ? "Проверка…" : "Войти"}
        </button>
        <Link to="/" className="block text-center text-xs text-muted-foreground mt-5 hover:text-foreground">
          ← На сайт
        </Link>
      </form>
    </div>
  );
}

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const qc = useQueryClient();
  const logoutFn = useServerFn(adminLogout);
  const upsertFn = useServerFn(upsertProduct);
  const deleteFn = useServerFn(deleteProduct);
  const bulkFn = useServerFn(bulkImportProducts);
  const changePwFn = useServerFn(adminChangePassword);

  const { data: products = [], refetch } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Product[];
    },
  });

  const [editing, setEditing] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const deleteMut = useMutation({
    mutationFn: async (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-products"] }),
  });

  async function handleCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportMsg("Читаю файл…");
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (res) => {
        const rows = res.data
          .map((r) => {
            const priceRaw = String(r.price ?? r["цена"] ?? "0").replace(/[^\d.,-]/g, "").replace(",", ".");
            const price = Number(priceRaw);
            const catRaw = String(r.category ?? r["категория"] ?? "").trim().toLowerCase();
            const cat =
              CATEGORIES.find((c) => c.id === catRaw || c.label.toLowerCase() === catRaw)?.id ??
              "dresses";
            return {
              name: String(r.name ?? r["название"] ?? "").trim(),
              price: isNaN(price) ? 0 : price,
              size: String(r.size ?? r["размер"] ?? "").trim() || null,
              category: cat,
              image_url: String(r.image_url ?? r["фото"] ?? "").trim() || null,
            };
          })
          .filter((r) => r.name);
        if (rows.length === 0) {
          setImportMsg("В файле не найдено товаров");
          return;
        }
        try {
          const result = await bulkFn({ data: { rows } });
          setImportMsg(`Загружено товаров: ${result.inserted}`);
          qc.invalidateQueries({ queryKey: ["admin-products"] });
        } catch (err: any) {
          setImportMsg("Ошибка: " + (err?.message ?? "не удалось загрузить"));
        }
      },
      error: (err) => setImportMsg("Ошибка чтения: " + err.message),
    });
    e.target.value = "";
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="bg-background border-b border-border sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="font-display text-xl">
              Женская одежда
            </Link>
            <span className="text-xs uppercase tracking-widest text-rose-deep">админ</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowPw(true)}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-muted transition-colors"
            >
              <KeyRound className="w-4 h-4" /> Пароль
            </button>
            <button
              onClick={async () => {
                await logoutFn();
                onLogout();
              }}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-muted transition-colors"
            >
              <LogOut className="w-4 h-4" /> Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 md:px-8 py-8 md:py-12">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="font-display text-3xl md:text-4xl">Товары</h1>
            <p className="text-sm text-muted-foreground mt-1">Всего: {products.length}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => csvInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-border bg-background hover:bg-muted text-sm"
            >
              <Upload className="w-4 h-4" /> Импорт CSV
            </button>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCsv}
            />
            <button
              onClick={() => {
                setEditing(null);
                setShowForm(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-foreground text-background text-sm"
            >
              <Plus className="w-4 h-4" /> Добавить товар
            </button>
          </div>
        </div>

        {importMsg && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-rose/40 text-sm">{importMsg}</div>
        )}

        <div className="bg-background border border-border rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3">Фото</th>
                  <th className="text-left px-4 py-3">Название</th>
                  <th className="text-left px-4 py-3">Цена</th>
                  <th className="text-left px-4 py-3">Размер</th>
                  <th className="text-left px-4 py-3">Категория</th>
                  <th className="text-right px-4 py-3">Действия</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-16 text-muted-foreground">
                      Пока нет товаров. Нажмите «Добавить товар».
                    </td>
                  </tr>
                )}
                {products.map((p) => (
                  <tr key={p.id} className="border-t border-border">
                    <td className="px-4 py-3">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="w-14 h-14 object-cover rounded-lg" />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-muted" />
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium">{p.name}</td>
                    <td className="px-4 py-3">{formatPrice(p.price)}</td>
                    <td className="px-4 py-3">{p.size || "—"}</td>
                    <td className="px-4 py-3">{categoryLabel(p.category)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => {
                            setEditing(p);
                            setShowForm(true);
                          }}
                          className="p-2 rounded-lg hover:bg-muted transition-colors"
                          aria-label="Редактировать"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Удалить «${p.name}»?`)) deleteMut.mutate(p.id);
                          }}
                          className="p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
                          aria-label="Удалить"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <details className="mt-8 text-sm text-muted-foreground">
          <summary className="cursor-pointer hover:text-foreground">Формат CSV для импорта</summary>
          <div className="mt-3 p-4 bg-background border border-border rounded-xl">
            <p className="mb-2">Заголовки колонок (в любом порядке):</p>
            <code className="block bg-muted px-3 py-2 rounded text-xs">
              name,price,size,category,image_url
            </code>
            <p className="mt-3">Категории: <code>dresses</code>, <code>tops</code>, <code>bottoms</code>, <code>outerwear</code>.
              Можно также писать по-русски: платья, верх, низ, верхняя одежда.</p>
            <p className="mt-1">image_url — прямая ссылка на фото (опционально).</p>
          </div>
        </details>
      </main>

      {showForm && (
        <ProductForm
          product={editing}
          onClose={() => setShowForm(false)}
          onSave={async (payload) => {
            await upsertFn({ data: { id: editing?.id ?? null, product: payload } });
            setShowForm(false);
            refetch();
          }}
        />
      )}

      {showPw && (
        <PasswordModal
          onClose={() => setShowPw(false)}
          onSubmit={async (cur, next) => {
            const res = await changePwFn({ data: { currentPassword: cur, newPassword: next } });
            return res;
          }}
        />
      )}
    </div>
  );
}

interface FormPayload {
  name: string;
  price: number;
  size: string | null;
  category: string;
  image_url: string | null;
}

function ProductForm({
  product,
  onClose,
  onSave,
}: {
  product: Product | null;
  onClose: () => void;
  onSave: (p: FormPayload) => Promise<void>;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(String(product?.price ?? ""));
  const [size, setSize] = useState(product?.size ?? "");
  const [category, setCategory] = useState(product?.category ?? "dresses");
  const [imageUrl, setImageUrl] = useState<string | null>(product?.image_url ?? null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.4,
        maxWidthOrHeight: 1200,
        useWebWorker: true,
        fileType: "image/jpeg",
      });
      const reader = new FileReader();
      reader.onload = () => {
        setImageUrl(reader.result as string);
        setUploading(false);
      };
      reader.readAsDataURL(compressed);
    } catch (err) {
      setUploading(false);
      alert("Не удалось обработать фото");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave({
        name: name.trim(),
        price: Number(price) || 0,
        size: size.trim() || null,
        category,
        image_url: imageUrl,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <form
        onSubmit={submit}
        className="bg-background w-full max-w-lg rounded-3xl border border-border shadow-lift p-6 md:p-8 my-8"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl">{product ? "Редактировать" : "Новый товар"}</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-muted">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-foreground">Фото</label>
            <div className="mt-2 flex items-center gap-4">
              {imageUrl ? (
                <img src={imageUrl} alt="" className="w-24 h-24 object-cover rounded-xl" />
              ) : (
                <div className="w-24 h-24 rounded-xl bg-muted border border-dashed border-border" />
              )}
              <div className="flex flex-col gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border cursor-pointer hover:bg-muted text-sm">
                  <Upload className="w-4 h-4" />
                  {uploading ? "Обработка…" : "Загрузить"}
                  <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl(null)}
                    className="text-xs text-destructive hover:underline text-left"
                  >
                    Удалить фото
                  </button>
                )}
              </div>
            </div>
          </div>

          <Field label="Название">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-border bg-background focus:border-rose-deep focus:outline-none"
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Цена (₸)">
              <input
                required
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-border bg-background focus:border-rose-deep focus:outline-none"
              />
            </Field>
            <Field label="Размер">
              <input
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="S, M, L…"
                className="w-full px-4 py-2.5 rounded-lg border border-border bg-background focus:border-rose-deep focus:outline-none"
              />
            </Field>
          </div>

          <Field label="Категория">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-border bg-background focus:border-rose-deep focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="mt-8 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-border hover:bg-muted"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={busy || uploading}
            className="flex-1 py-3 rounded-xl bg-foreground text-background font-medium disabled:opacity-60"
          >
            {busy ? "Сохранение…" : "Сохранить"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

function PasswordModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (cur: string, next: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (next.length < 6) {
      setMsg("Новый пароль минимум 6 символов");
      return;
    }
    if (next !== confirm) {
      setMsg("Пароли не совпадают");
      return;
    }
    setBusy(true);
    const res = await onSubmit(cur, next);
    setBusy(false);
    if (res.ok) {
      setOk(true);
      setMsg("Пароль обновлён");
      setCur(""); setNext(""); setConfirm("");
    } else setMsg(res.error ?? "Ошибка");
  }

  return (
    <div className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-background w-full max-w-sm rounded-3xl border border-border shadow-lift p-6 md:p-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl">Смена пароля</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-muted">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-3">
          <input
            type="password"
            required
            placeholder="Текущий пароль"
            value={cur}
            onChange={(e) => setCur(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-border bg-background focus:border-rose-deep focus:outline-none"
          />
          <input
            type="password"
            required
            placeholder="Новый пароль"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-border bg-background focus:border-rose-deep focus:outline-none"
          />
          <input
            type="password"
            required
            placeholder="Повторите новый пароль"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-border bg-background focus:border-rose-deep focus:outline-none"
          />
        </div>
        {msg && (
          <p className={"mt-3 text-sm " + (ok ? "text-whatsapp" : "text-destructive")}>{msg}</p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="mt-5 w-full py-3 rounded-xl bg-foreground text-background font-medium disabled:opacity-60"
        >
          {busy ? "Сохранение…" : "Сменить пароль"}
        </button>
      </form>
    </div>
  );
}
