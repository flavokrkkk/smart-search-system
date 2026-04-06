import {
  useState,
  useRef,
  useEffect,
  useCallback,
  memo,
  type ReactNode,
} from "react";
import {
  Search,
  X,
  Clock,
  ArrowUpRight,
  SpellCheck,
  FolderOpen,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/shared/lib/mergeClass";
import {
  fetchSearchSuggestions,
  type ISearchSuggestion,
} from "@/entities/product";
import { getSearchHistory, type ISearchHistoryItem } from "@/entities/searchHistory";

interface SearchBarProps {
  onSearch: (query: string) => void;
  initialQuery?: string;
  className?: string;
  size?: "default" | "large";
  autoFocus?: boolean;
}

const dropdownMotion = {
  initial: { opacity: 0, y: -10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
};

const findButtonSpring = {
  type: "spring" as const,
  stiffness: 400,
  damping: 24,
};

export const SearchBar = memo(function SearchBar({
  onSearch,
  initialQuery = "",
  className,
  size = "default",
  autoFocus = false,
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<ISearchSuggestion[]>([]);
  const [history, setHistory] = useState<ISearchHistoryItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadSuggestions = useCallback(async (value: string) => {
    if (value.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const result = await fetchSearchSuggestions(value);
    setSuggestions(result);
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    setActiveIndex(-1);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => loadSuggestions(value), 150);

    if (!isOpen) setIsOpen(true);
  };

  const handleFocus = () => {
    setIsOpen(true);
    setHistory(getSearchHistory());
    if (query.trim().length >= 2) {
      loadSuggestions(query);
    }
  };

  const submitSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setIsOpen(false);
    onSearch(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const items = getAllItems();

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((prev) => (prev < items.length - 1 ? prev + 1 : 0));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : items.length - 1));
        break;
      case "Enter":
        e.preventDefault();
        if (activeIndex >= 0 && activeIndex < items.length) {
          submitSearch(items[activeIndex]);
        } else {
          submitSearch(query);
        }
        break;
      case "Escape":
        setIsOpen(false);
        inputRef.current?.blur();
        break;
    }
  };

  const getAllItems = (): string[] => {
    const items: string[] = [];
    if (query.trim().length < 2) {
      items.push(...history.map((h) => h.query));
    }
    items.push(...suggestions.map((s) => s.text));
    return items;
  };

  const isLarge = size === "large";

  const showDropdown =
    isOpen &&
    (suggestions.length > 0 ||
      (query.trim().length < 2 && history.length > 0));

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <div
        className={cn(
          "flex items-center gap-3 rounded-full border border-black/5 bg-white",
          "shadow-[0_6px_28px_rgba(38,75,130,0.1),0_2px_8px_rgba(26,26,26,0.04)]",
          "dark:border-white/10 dark:bg-card dark:shadow-[0_8px_32px_rgba(0,0,0,0.35)]",
          isLarge ? "py-2.5 pl-6 pr-2" : "py-2 pl-5 pr-1.5",
        )}
      >
        <Search
          className={cn(
            "shrink-0 text-brand-main",
            isLarge ? "h-6 w-6" : "h-5 w-5",
          )}
          strokeWidth={2}
          aria-hidden
        />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder="Поиск товаров, работ и услуг..."
          autoFocus={autoFocus}
          className={cn(
            "min-w-0 flex-1 bg-transparent font-sans text-brand-ink outline-none placeholder:text-brand-muted",
            "dark:text-foreground dark:placeholder:text-muted-foreground/70",
            isLarge ? "text-base" : "text-[15px]",
          )}
          aria-label="Поиск по каталогу"
          aria-expanded={showDropdown}
          aria-haspopup="listbox"
          role="combobox"
        />

        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSuggestions([]);
              inputRef.current?.focus();
            }}
            className="shrink-0 rounded-full p-1.5 text-brand-slate transition-colors hover:bg-brand-pale hover:text-brand-ink dark:hover:bg-muted dark:hover:text-foreground"
            aria-label="Очистить поиск"
          >
            <X className={cn(isLarge ? "h-4 w-4" : "h-3.5 w-3.5")} strokeWidth={2} />
          </button>
        ) : null}

        <motion.button
          type="button"
          onClick={() => submitSearch(query)}
          aria-label="Найти"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          transition={findButtonSpring}
          className={cn(
            "shrink-0 rounded-full bg-brand-main font-semibold text-white",
            "shadow-[0_4px_18px_rgba(38,75,130,0.35)]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-main/50 focus-visible:ring-offset-2",
            isLarge ? "px-7 py-3 text-sm" : "px-5 py-2.5 text-sm",
          )}
        >
          Найти
        </motion.button>
      </div>

      <AnimatePresence mode="wait">
        {showDropdown ? (
          <motion.div
            key="dropdown"
            role="listbox"
            {...dropdownMotion}
            className={cn(
              "absolute left-0 right-0 z-50 mt-2.5 rounded-[30px] border border-black/5 bg-white",
              "p-3 shadow-[0_12px_40px_rgba(26,26,26,0.08),0_4px_16px_rgba(38,75,130,0.06)]",
              "dark:border-white/10 dark:bg-card dark:shadow-[0_16px_48px_rgba(0,0,0,0.45)]",
            )}
          >
            {query.trim().length < 2 && history.length > 0 ? (
              <>
                <p className="mb-2 px-2 pt-1 text-[11px] font-semibold uppercase tracking-wide text-brand-muted dark:text-muted-foreground">
                  Недавние запросы
                </p>
                {history.slice(0, 5).map((item, i) => (
                  <SuggestionItem
                    key={item.id}
                    icon={<Clock className="h-[18px] w-[18px]" strokeWidth={2} />}
                    text={item.query}
                    secondary={`${item.resultsCount} результатов`}
                    isActive={activeIndex === i}
                    onClick={() => submitSearch(item.query)}
                  />
                ))}
              </>
            ) : null}

            {suggestions.map((s, i) => {
              const offset = query.trim().length < 2 ? history.length : 0;
              const icon =
                s.type === "correction" ? (
                  <SpellCheck className="h-[18px] w-[18px]" strokeWidth={2} />
                ) : s.type === "category" ? (
                  <FolderOpen className="h-[18px] w-[18px]" strokeWidth={2} />
                ) : (
                  <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={2} />
                );

              const prefix =
                s.type === "correction" ? "Возможно, вы имели в виду: " : "";

              return (
                <SuggestionItem
                  key={s.id}
                  icon={icon}
                  text={s.text}
                  prefix={prefix}
                  isActive={activeIndex === i + offset}
                  onClick={() => submitSearch(s.text)}
                />
              );
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
});

interface SuggestionItemProps {
  icon: ReactNode;
  text: string;
  prefix?: string;
  secondary?: string;
  isActive: boolean;
  onClick: () => void;
}

function SuggestionItem({
  icon,
  text,
  prefix,
  secondary,
  isActive,
  onClick,
}: SuggestionItemProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      role="option"
      aria-selected={isActive}
      initial={false}
      whileTap={{ scale: 0.995 }}
      transition={{ type: "spring", stiffness: 500, damping: 35 }}
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left",
        "transition-colors duration-200 ease-out",
        "hover:bg-brand-pale dark:hover:bg-white/5",
        isActive
          ? "bg-brand-line/60 dark:bg-white/10"
          : "bg-transparent",
      )}
    >
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-pale text-brand-slate",
          "dark:bg-muted dark:text-muted-foreground",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-brand-ink dark:text-foreground">
        {prefix ? (
          <span className="font-normal text-brand-muted dark:text-muted-foreground">
            {prefix}
          </span>
        ) : null}
        {text}
      </span>
      {secondary ? (
        <span className="shrink-0 text-xs text-brand-muted dark:text-muted-foreground">
          {secondary}
        </span>
      ) : null}
    </motion.button>
  );
}
