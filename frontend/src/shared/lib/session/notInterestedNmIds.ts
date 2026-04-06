export const NOT_INTERESTED_NM_IDS_STORAGE_KEY = "tender_not_interested_nm_ids";

export const NOT_INTERESTED_NM_IDS_CHANGED_EVENT = "tender-not-interested-nm-ids-changed";

export function getNotInterestedNmIds(): number[] {
  try {
    const raw = localStorage.getItem(NOT_INTERESTED_NM_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is number => typeof x === "number" && Number.isFinite(x));
  } catch {
    return [];
  }
}

/** Строка для заголовка `Not-Interested` в формате JSON-массива (`"[]"` или `"[1,2,3]"`). */
export function formatNotInterestedHeader(ids: number[]): string {
  return JSON.stringify(ids);
}

export function getNotInterestedNmIdsHeader(): string {
  return formatNotInterestedHeader(getNotInterestedNmIds());
}

export function addNotInterestedNmId(nmId: number): void {
  if (!Number.isFinite(nmId)) return;
  const cur = getNotInterestedNmIds();
  if (cur.includes(nmId)) return;
  cur.push(nmId);
  localStorage.setItem(NOT_INTERESTED_NM_IDS_STORAGE_KEY, JSON.stringify(cur));
  window.dispatchEvent(new CustomEvent(NOT_INTERESTED_NM_IDS_CHANGED_EVENT));
}

/** Стабильная часть queryKey (отсортированные id через запятую). */
export function getNotInterestedNmIdsQueryKeyPart(): string {
  return [...getNotInterestedNmIds()].sort((a, b) => a - b).join(",");
}
