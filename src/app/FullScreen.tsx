import { type ReactNode, useLayoutEffect, useRef } from 'react';

/** Covers the original page. A modal dialog makes it inert without touching its HTML. */
export function FullScreen({ label, children }: { label: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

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
