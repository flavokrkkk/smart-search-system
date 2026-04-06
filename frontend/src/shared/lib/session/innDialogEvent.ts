export const OPEN_INN_DIALOG_EVENT = "tender-open-inn-dialog";

export function requestOpenInnDialog(): void {
  window.dispatchEvent(new Event(OPEN_INN_DIALOG_EVENT));
}
