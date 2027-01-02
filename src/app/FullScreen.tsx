import { type ReactNode, type RefObject, useLayoutEffect, useRef } from 'react';
import icon from '../design/icon.svg?inline';
import icon16 from '../design/icon-16.png?inline';
import icon32 from '../design/icon-32.png?inline';
import icon48 from '../design/icon-48.png?inline';
import touchIcon from '../design/touch-icon.png?inline';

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

/**
 * A modal dialog makes the original page inert, but phones still scroll it behind the app. Hiding it leaves nothing to
 * scroll. An own style element does this, so no element of the page changes. Printing still shows the original.
 */
function useHiddenOriginal() {
  useLayoutEffect(() => {
    const { scrollX, scrollY } = window;
    const style = document.createElement('style');
    style.textContent = '@media screen { html { overflow: hidden !important; } body { display: none !important; } }';
    document.head.append(style);
    return () => {
      style.remove();
      scrollTo(scrollX, scrollY);
    };
  }, []);
}

const png = (size: number, href: string) => ({ type: 'image/png', sizes: `${size}x${size}`, href });

/** Current browsers take the drawing, older ones and Safari the picture of the right size, phones the large one. */
const ICONS = [
  { rel: 'icon', ...png(16, icon16) },
  { rel: 'icon', ...png(32, icon32) },
  { rel: 'icon', ...png(48, icon48) },
  { rel: 'icon', type: 'image/svg+xml', sizes: 'any', href: icon },
  { rel: 'apple-touch-icon', ...png(180, touchIcon) },
];

/** Own icon for the tab and the home screen of phones, while the app covers the page */
function useIcons() {
  useLayoutEffect(() => {
    const links = ICONS.map((attributes) => {
      const link = document.createElement('link');
      for (const [name, value] of Object.entries(attributes)) link.setAttribute(name, value);
      return link;
    });
    document.head.append(...links);
    return () => links.forEach((link) => link.remove());
  }, []);
}

/** Smaller differences come from the bars of the browser. */
const SMALLEST_KEYBOARD = 150;

/** iPhones move the app behind the keyboard instead of making it smaller. Padding keeps it within the visible part. */
function useVisiblePart(dialog: RefObject<HTMLDialogElement | null>) {
  useLayoutEffect(() => {
    const visible = window.visualViewport;
    const element = dialog.current;
    if (!visible || !element) return;
    const update = () => {
      const hidden = element.getBoundingClientRect().height - visible.height;
      const keyboard = visible.scale < 1.05 && hidden > SMALLEST_KEYBOARD;
      const zoom = element.currentCSSZoom ?? 1;
      const top = Math.min(Math.max(visible.offsetTop, 0), hidden);
      element.toggleAttribute('data-keyboard', keyboard);
      element.style.paddingTop = keyboard ? `${top / zoom}px` : '';
      element.style.paddingBottom = keyboard ? `${(hidden - top) / zoom}px` : '';
    };
    update();
    visible.addEventListener('resize', update);
    visible.addEventListener('scroll', update);
    return () => {
      visible.removeEventListener('resize', update);
      visible.removeEventListener('scroll', update);
    };
  }, [dialog]);
}

/** Covers the original page. A modal dialog makes it inert without touching its HTML. */
export function FullScreen({ label, children }: { label: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  usePhoneWidth();
  useHiddenOriginal();
  useIcons();

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  useVisiblePart(dialog);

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
