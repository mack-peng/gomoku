export const TOAST_EVENT = 'cute-gomoku:toast';

export const emitToast = (message: string) => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: message }));
};
