import { describe, expect, it, vi } from 'vitest';
import type { MouseEvent, PointerEvent, SyntheticEvent } from 'react';
import { modalDismissProps } from './modal-dismiss';

const dialog = {
  close: vi.fn(),
  getBoundingClientRect: () => ({
    left: 100,
    right: 500,
    top: 100,
    bottom: 500,
  }),
};
const click = (x: number, y: number, target: object = dialog) =>
  ({
    currentTarget: dialog,
    target,
    clientX: x,
    clientY: y,
    button: 0,
  }) as unknown as PointerEvent<HTMLDialogElement> &
    MouseEvent<HTMLDialogElement>;

describe('modal dismissal', () => {
  it('dismisses on a backdrop click', () => {
    const close = vi.fn();
    dialog.close = close;
    const handlers = modalDismissProps();
    handlers.onPointerDown(click(50, 200));
    handlers.onClick(click(50, 200));
    expect(close).toHaveBeenCalledOnce();
  });
  it('keeps clicks on content and empty modal padding inside the modal', () => {
    const close = vi.fn();
    dialog.close = close;
    const handlers = modalDismissProps();
    for (const event of [click(200, 200, {}), click(110, 110)]) {
      handlers.onPointerDown(event);
      handlers.onClick(event);
    }
    expect(close).not.toHaveBeenCalled();
  });
  it('does not dismiss when a drag starts inside and ends outside', () => {
    const close = vi.fn();
    dialog.close = close;
    const handlers = modalDismissProps();
    handlers.onPointerDown(click(200, 200, {}));
    handlers.onClick(click(50, 200));
    expect(close).not.toHaveBeenCalled();
  });
  it('blocks backdrop and Escape dismissal while an operation is in progress', () => {
    const close = vi.fn();
    dialog.close = close;
    const handlers = modalDismissProps(true);
    handlers.onPointerDown(click(50, 200));
    handlers.onClick(click(50, 200));
    const preventDefault = vi.fn();
    handlers.onCancel({
      preventDefault,
      target: dialog,
      currentTarget: dialog,
    } as unknown as SyntheticEvent<HTMLDialogElement>);
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(close).not.toHaveBeenCalled();
  });
  it('dismisses on Escape through the same controlled close action', () => {
    const close = vi.fn();
    dialog.close = close;
    const preventDefault = vi.fn();
    modalDismissProps().onCancel({
      preventDefault,
      target: dialog,
      currentTarget: dialog,
    } as unknown as SyntheticEvent<HTMLDialogElement>);
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
  });
});
