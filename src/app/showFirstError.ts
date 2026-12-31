const CONTROLS = 'input, select, button';

/** Brings the first mistake into view and puts the cursor there, once React has drawn the messages. */
export function showFirstError(form: HTMLFormElement) {
  setTimeout(() => {
    if (!form.isConnected) return;
    for (const element of form.querySelectorAll<HTMLElement>('[aria-invalid="true"], p.error')) {
      // Messages of choices follow the choice they belong to.
      const before = element.previousElementSibling;
      const target = element.matches(CONTROLS)
        ? element
        : before?.matches(CONTROLS)
          ? (before as HTMLElement)
          : before?.querySelector<HTMLElement>(CONTROLS);
      if (!target) continue;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
      return;
    }
  });
}
