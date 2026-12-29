import {
  createElement,
  useEffect,
  useRef,
  type ComponentType,
  type ReactNode,
} from 'react';
import { useArgs } from 'storybook/preview-api';
import { waitFor } from 'storybook/test';

export function controlled<Props extends object>(
  Component: ComponentType<Props>,
  fields: Partial<Record<keyof Props, keyof Props>>,
) {
  return function ControlledStory(args: Props) {
    const [, update] = useArgs<Props>();
    const callbacks = Object.fromEntries(
      Object.entries(fields).map(([callback, field]) => [
        callback,
        (value: unknown) => {
          const original = args[callback as keyof Props];
          if (typeof original === 'function') original(value);
          update({ [field as keyof Props]: value } as Partial<Props>);
        },
      ]),
    );
    return createElement(Component, { ...args, ...callbacks });
  };
}

export function dialog<Props extends object>(Component: ComponentType<Props>) {
  return function DialogStory(args: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => {
      const element = ref.current;
      element?.showModal();
      return () => element?.close();
    }, []);
    return (
      <>
        <button
          className="trip-secondary"
          onClick={() => ref.current?.showModal()}
        >
          Open dialog
        </button>
        <Component {...args} dialog={ref} />
      </>
    );
  };
}

export function clickElement(selector: string, text?: string) {
  return async ({
    canvasElement,
    step,
  }: {
    canvasElement: HTMLElement;
    step: (label: string, run: () => Promise<void>) => void | Promise<void>;
  }) => {
    await step(text ?? `Open ${selector}`, async () => {
      const target = await waitFor(
        () => {
          const element = Array.from(
            canvasElement.ownerDocument.querySelectorAll<HTMLElement>(selector),
          ).find(
            (candidate) =>
              !candidate.matches(':disabled') &&
              candidate.getClientRects().length > 0 &&
              (!text ||
                candidate.textContent
                  ?.toLowerCase()
                  .includes(text.toLowerCase())),
          );
          if (!element)
            throw new Error(`No matching story control for ${selector}`);
          return element;
        },
        { timeout: 4000 },
      );
      target.click();
    });
  };
}

export function FormFrame({ children }: { children: ReactNode }) {
  return (
    <form className="trip-form" onSubmit={(event) => event.preventDefault()}>
      {children}
    </form>
  );
}

export type FixtureArgs<C> = (C extends ComponentType<infer Props>
  ? Props
  : never) & { apiData?: Record<string, unknown> };
