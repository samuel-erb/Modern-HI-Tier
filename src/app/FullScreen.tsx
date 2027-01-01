import { type ReactNode, useLayoutEffect, useRef } from 'react';

/**
 * HI-Tier does not tell phones to use their own width, so they pretend to be 980 px wide.
 * Only applies while the app covers the page, the classic view keeps the width it was made for.
 */
function usePhoneWidth() {
  useLayoutEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1';
    document.head.append(meta);
    return () => {
      // Phones keep the last width if the element just disappears.
      meta.content = 'width=980';
      meta.remove();
    };
  }, []);
}

/** Covers the original page. A modal dialog makes it inert without touching its HTML. */
export function FullScreen({ label, children }: { label: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  usePhoneWidth();

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="shell"
      aria-label={label}
      // Escape must not close the app, not even when pressed repeatedly. Dialogs inside may still close.
      onKeyDown={(event) => {
        const inside = (event.target as Element).closest('dialog') === event.currentTarget;
        if (event.key === 'Escape' && inside) event.preventDefault();
      }}
      onCancel={(event) => event.preventDefault()}
    >
      {children}
    </dialog>
  );
}
