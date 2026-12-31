import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

export const HOST_ID = 'hi-tier-neu';

/**
 * Hängt die App in einen eigenen Shadow-DOM-Bereich neben die Originalseite.
 * Die vorhandenen Elemente der Seite bleiben unverändert.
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
