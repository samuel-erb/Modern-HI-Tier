import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

/** Internal names keep the former project name, so stored settings survive. */
export const HOST_ID = 'hi-tier-neu';

/**
 * Mounts the app in its own shadow DOM next to the original page.
 * Existing elements of the page stay unchanged.
 */
export function mount(app: ReactNode, doc: Document = document): ShadowRoot {
  const existing = doc.getElementById(HOST_ID)?.shadowRoot;
  if (existing) return existing;

  const host = doc.createElement('div');
  host.id = HOST_ID;
  const shadow = host.attachShadow({ mode: 'open' });
  const container = doc.createElement('div');
  shadow.append(container);
  doc.documentElement.append(host);
  createRoot(container).render(app);
  return shadow;
}
