import { useState, useEffect, useCallback } from "react";
import { X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { cn } from "@/shared/lib/mergeClass";
import {
  getStoredInn,
  setStoredInn,
  isValidInnFormat,
} from "@/shared/lib/session/userSession";
import { OPEN_INN_DIALOG_EVENT } from "@/shared/lib/session/innDialogEvent";

/** Модальное окно: ИНН обязателен для запросов /basic_query. */
export const InnGateDialog = () => {
  const [open, setOpen] = useState(false);
  const [inn, setInn] = useState("");
  const [innError, setInnError] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const syncGateRequired = useCallback(() => {
    if (!getStoredInn()) {
      setIsEditMode(false);
      setConsent(false);
      setInn("");
      setInnError(null);
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    syncGateRequired();
    const onStorage = (e: StorageEvent) => {
      if (e.key !== "tender_user_inn") return;
      if (!getStoredInn()) setOpen(true);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [syncGateRequired]);

  useEffect(() => {
    const onOpenRequest = () => {
      const stored = getStoredInn();
      setIsEditMode(Boolean(stored));
      setInn(stored ?? "");
      setConsent(Boolean(stored));
      setInnError(null);
      setOpen(true);
    };
    window.addEventListener(OPEN_INN_DIALOG_EVENT, onOpenRequest);
    return () => window.removeEventListener(OPEN_INN_DIALOG_EVENT, onOpenRequest);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) return;
    const trimmed = inn.trim();
    if (!isValidInnFormat(trimmed)) {
      setInnError("Введите корректный ИНН: 10 или 12 цифр");
      return;
    }
    setInnError(null);
    setStoredInn(trimmed);
    setOpen(false);
    window.dispatchEvent(new Event("tender-inn-changed"));
  };

  const inputClass =
    "h-14 min-h-[56px] rounded-[18px] border-0 bg-[#F5F7FA] px-6 text-base font-medium text-[#0C1221] shadow-none placeholder:font-medium placeholder:text-[#A0B0C4] focus-visible:border-0 focus-visible:ring-2 focus-visible:ring-[#0C1221]/15 focus-visible:ring-offset-0 md:text-base aria-invalid:ring-2 aria-invalid:ring-red-500/30";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !getStoredInn()) return;
        setOpen(next);
      }}
    >
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-black/40 backdrop-blur-sm"
        onPointerDownOutside={(ev) => {
          if (!getStoredInn()) ev.preventDefault();
        }}
        onEscapeKeyDown={(ev) => {
          if (!getStoredInn()) ev.preventDefault();
        }}
        className="max-w-[480px] gap-0 rounded-[44px] border-0 bg-white p-0 shadow-none sm:max-w-[480px]"
      >
        <form
          onSubmit={handleSubmit}
          className="relative px-10 pt-12 pb-11 sm:px-11 sm:pt-14 sm:pb-12"
        >
          <DialogClose
            type="button"
            className="absolute top-6 right-8 rounded-sm text-[#9EADB9] opacity-100 transition-opacity hover:text-[#7A8CA0] focus-visible:ring-2 focus-visible:ring-[#0C1221]/20 focus-visible:outline-none disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 sm:top-7 sm:right-9"
          >
            <X className="size-5" strokeWidth={1.5} aria-hidden />
            <span className="sr-only">Закрыть</span>
          </DialogClose>

          <DialogHeader className="space-y-0 text-center sm:text-center">
            <DialogTitle className="text-[28px] leading-[1.2] font-bold tracking-tight text-[#0C1221] sm:text-[30px]">
              {isEditMode ? "Изменить ИНН" : "Добро пожаловать!"}
            </DialogTitle>
            <DialogDescription className="mt-2.5 text-base leading-normal font-normal text-[#7A8CA0]">
              {isEditMode
                ? "Обновите идентификатор организации для поиска"
                : "Укажите данные для входа в систему"}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-10">
            <Input
              id="inn-gate-inn"
              inputMode="numeric"
              autoComplete="off"
              placeholder="ИНН организации"
              value={inn}
              onChange={(ev) => {
                setInn(ev.target.value);
                setInnError(null);
              }}
              aria-invalid={Boolean(innError)}
              className={inputClass}
            />
            {innError ? (
              <p className="mt-2 px-1 text-sm text-red-600" role="alert">
                {innError}
              </p>
            ) : null}
          </div>

          <div className="mt-7 flex gap-3.5 sm:mt-8">
            <button
              type="button"
              role="switch"
              aria-checked={consent}
              aria-label="Согласие с условиями оферты и обработкой данных"
              onClick={() => setConsent((v) => !v)}
              className={cn(
                "relative mt-0.5 inline-flex h-8 w-[52px] shrink-0 cursor-pointer rounded-full p-0.5 transition-colors",
                "focus-visible:ring-2 focus-visible:ring-[#0C1221]/20 focus-visible:outline-none",
                consent ? "bg-[#0C1221]" : "bg-[#E2E8F0]"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none block size-7 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out",
                  consent ? "translate-x-5" : "translate-x-0"
                )}
              />
            </button>
            <button
              type="button"
              className="cursor-pointer border-0 bg-transparent p-0 text-left"
              onClick={() => setConsent((v) => !v)}
            >
              <span className="text-[13px] leading-[1.45] text-[#7A8CA0] sm:text-[14px]">
                С условиями{" "}
                <span className="font-semibold text-[#0C1221]">публичной оферты</span>{" "}
                ознакомлен. Даю{" "}
                <span className="font-semibold text-[#0C1221]">согласие</span> на обработку
                персональных данных.
              </span>
            </button>
          </div>

          <button
            type="submit"
            disabled={!consent}
            className={cn(
              "mt-9 flex h-14 w-full min-h-[56px] items-center justify-center rounded-[20px] text-base font-bold transition-colors sm:mt-10",
              "focus-visible:ring-2 focus-visible:ring-[#0C1221]/25 focus-visible:outline-none",
              consent
                ? "cursor-pointer bg-[#0C1221] text-white hover:bg-[#151d2e]"
                : "cursor-not-allowed bg-[#F1F4F9] text-[#9EADB9]"
            )}
          >
            Сохранить и продолжить
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
