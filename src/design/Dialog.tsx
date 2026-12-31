import { type ReactNode, useId, useLayoutEffect, useRef } from 'react';

type DialogProps = { titel: string; onZu: () => void; children: ReactNode };

/** Fokusfang, Escape und Rücksprung zum Auslöser kommen vom Browser. */
export function Dialog({ titel, onZu, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  // Layout-Effekt: Der Dialog muss schließen, bevor React ihn entfernt. Sonst springt der Fokus nicht zurück.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="dialog"
      aria-labelledby={id}
      onCancel={(ereignis) => {
        ereignis.preventDefault();
        ereignis.stopPropagation();
        onZu();
      }}
    >
      <header>
        <h2 id={id}>{titel}</h2>
        <button type="button" className="knopf-text" onClick={onZu}>
          Schließen
        </button>
      </header>
      {children}
    </dialog>
  );
}
