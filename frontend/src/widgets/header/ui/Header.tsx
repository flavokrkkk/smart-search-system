import { memo, useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Building2, ChevronRight, Menu } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { SearchBar } from "@/features/search";
import { cn } from "@/shared/lib/mergeClass";
import { Sheet, SheetContent, SheetTrigger } from "@/shared/ui/sheet";
import { getStoredInn } from "@/shared/lib/session/userSession";
import { requestOpenInnDialog } from "@/shared/lib/session/innDialogEvent";

interface HeaderProps {
  className?: string;
}

const navLinks = [
  { path: "/dashboard", label: "Главная" },
  { path: "/catalog", label: "Каталог" },
] as const;

const loginBtnClass =
  "inline-flex min-h-[44px] min-w-[7.5rem] items-center justify-center rounded-full bg-brand-red px-8 text-sm font-bold tracking-tight text-white shadow-sm transition-[filter] hover:brightness-95 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/50 focus-visible:ring-offset-2";

const loginMotion = {
  type: "spring" as const,
  stiffness: 420,
  damping: 28,
};

function formatInnShort(inn: string): string {
  const t = inn.trim();
  if (t.length >= 8) return `${t.slice(0, 4)} · ${t.slice(-4)}`;
  return t;
}

function useHeaderInn(): string | null {
  const [inn, setInn] = useState<string | null>(() => getStoredInn());

  useEffect(() => {
    const sync = () => setInn(getStoredInn());
    window.addEventListener("tender-inn-changed", sync);
    const onStorage = (e: StorageEvent) => {
      if (e.key === "tender_user_inn") sync();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("tender-inn-changed", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return inn;
}

export const Header = memo(function Header({ className }: HeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const storedInn = useHeaderInn();
  const [mobileOpen, setMobileOpen] = useState(false);

  const openInnModal = useCallback(() => {
    requestOpenInnDialog();
    setMobileOpen(false);
  }, []);

  const handleSearch = (query: string) => {
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const isHomePage =
    location.pathname === "/dashboard" || location.pathname === "/";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b border-border backdrop-blur-xl",
        className,
      )}
    >
      <div className="mx-auto flex min-h-18 max-w-7xl items-center gap-5 px-4 py-4 sm:min-h-19 sm:gap-6 sm:px-6 sm:py-5">
        <nav
          className="hidden shrink-0 items-center gap-1 md:flex"
          aria-label="Основное меню"
        >
          {navLinks.map((link) => {
            const isActive = location.pathname.startsWith(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={cn(
                  "rounded-full px-4 py-2.5 text-[15px] font-semibold tracking-tight transition-colors duration-200",
                  isActive
                    ? "text-brand-red"
                    : "text-brand-slate hover:text-brand-red dark:text-muted-foreground dark:hover:text-brand-red",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {!isHomePage ? (
          <div className="min-w-0 flex-1 max-w-xl lg:max-w-2xl">
            <SearchBar onSearch={handleSearch} size="default" />
          </div>
        ) : (
          <div className="flex-1" aria-hidden />
        )}

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden md:block">
            {storedInn ? (
              <motion.button
                type="button"
                onClick={openInnModal}
                title={`ИНН ${storedInn}`}
                transition={loginMotion}
                className={cn(
                  "inline-flex cursor-pointer max-w-[min(100%,14rem)] min-h-[44px] items-center gap-2.5 rounded-full border border-brand-line/90",
                  "bg-white/90 px-4 py-2 pr-3 text-left shadow-sm backdrop-blur-sm",
                  "transition-[box-shadow,background-color] hover:border-brand-red/25 hover:bg-white hover:shadow-md",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/35 focus-visible:ring-offset-2",
                  "dark:border-white/10 dark:bg-card/90 dark:hover:bg-card",
                )}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-pale text-brand-main dark:bg-muted dark:text-foreground">
                  <Building2 className="h-4 w-4" strokeWidth={2} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-muted dark:text-muted-foreground">
                    ИНН
                  </span>
                  <span className="block truncate font-mono text-sm font-bold tabular-nums text-brand-ink dark:text-foreground">
                    {formatInnShort(storedInn)}
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-brand-muted opacity-70 dark:text-muted-foreground"
                  strokeWidth={2}
                  aria-hidden
                />
              </motion.button>
            ) : (
              <motion.button
                type="button"
                onClick={openInnModal}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                transition={loginMotion}
                className={loginBtnClass}
              >
                Войти
              </motion.button>
            )}
          </div>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 rounded-2xl text-brand-slate hover:bg-muted dark:text-muted-foreground dark:hover:bg-muted md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Меню</span>
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-[min(100%,20rem)] border-border"
            >
              <nav
                className="mt-10 flex flex-col gap-1"
                aria-label="Мобильное меню"
              >
                {navLinks.map((link) => {
                  const isActive = location.pathname.startsWith(link.path);
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      className={cn(
                        "rounded-2xl px-4 py-3.5 text-[15px] font-semibold transition-colors duration-200",
                        isActive
                          ? "bg-muted text-brand-red"
                          : "text-brand-slate hover:bg-muted hover:text-brand-red dark:text-muted-foreground dark:hover:bg-muted/80 dark:hover:text-brand-red",
                      )}
                    >
                      {link.label}
                    </Link>
                  );
                })}
                {storedInn ? (
                  <button
                    type="button"
                    onClick={openInnModal}
                    title={`ИНН ${storedInn}`}
                    className={cn(
                      "mt-6 flex w-full items-center gap-3 rounded-2xl border border-border bg-muted/40 px-4 py-3.5 text-left transition-colors hover:bg-muted",
                    )}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-background text-brand-main shadow-sm">
                      <Building2
                        className="h-5 w-5"
                        strokeWidth={2}
                        aria-hidden
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        ИНН организации
                      </span>
                      <span className="block truncate font-mono text-[15px] font-semibold tabular-nums">
                        {formatInnShort(storedInn)}
                      </span>
                    </span>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                  </button>
                ) : (
                  <motion.div
                    className="mt-6 px-1"
                    whileTap={{ scale: 0.98 }}
                    transition={loginMotion}
                  >
                    <button
                      type="button"
                      onClick={openInnModal}
                      className={cn(loginBtnClass, "w-full")}
                    >
                      Войти
                    </button>
                  </motion.div>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
});
