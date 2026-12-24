import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';

let suppressClick: ((event: MouseEvent) => void) | null = null;
let suppressTimer: ReturnType<typeof setTimeout> | null = null;

const cleanupSuppress = () => {
  if (suppressClick) {
    window.removeEventListener('click', suppressClick, true);
    suppressClick = null;
  }
  if (suppressTimer) {
    clearTimeout(suppressTimer);
    suppressTimer = null;
  }
};

const suppressNextClick = () => {
  cleanupSuppress();
  suppressClick = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    cleanupSuppress();
  };
  suppressTimer = setTimeout(cleanupSuppress, 700);
  window.addEventListener('click', suppressClick, true);
};

export const pressHandlers = (onPress: () => void, disabled = false) => ({
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
    if (disabled) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    suppressNextClick();
    onPress();
  },
  onClick: (event: ReactMouseEvent<HTMLElement>) => {
    if (disabled) return;
    if (event.detail === 0) onPress();
  },
});
