const INN_KEY = "tender_user_inn";
const JWT_KEY = "tender_auth_jwt";

export const getStoredInn = (): string | null => {
  try {
    const v = localStorage.getItem(INN_KEY);
    return v?.trim() ? v.trim() : null;
  } catch {
    return null;
  }
};

export const setStoredInn = (inn: string): void => {
  localStorage.setItem(INN_KEY, inn.trim());
};

export const getStoredJwt = (): string | null => {
  try {
    const v = localStorage.getItem(JWT_KEY);
    return v?.trim() ? v.trim() : null;
  } catch {
    return null;
  }
};

export const setStoredJwt = (token: string): void => {
  localStorage.setItem(JWT_KEY, token.trim());
};

/** Простая проверка ИНН РФ: 10 или 12 цифр. */
export const isValidInnFormat = (inn: string): boolean => /^\d{10}$|^\d{12}$/.test(inn.trim());
