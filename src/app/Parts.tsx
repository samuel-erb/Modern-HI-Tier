import { type ComponentType, useRef, useSyncExternalStore } from 'react';

interface Part {
  hash: string;
  text: string;
  View: ComponentType;
}

/** Splits an area. A part loads when it is first opened and then keeps its choices and its list. */
export function Parts({ label, parts }: { label: string; parts: readonly Part[] }) {
  const current = useSyncExternalStore(
    (notify) => {
      addEventListener('hashchange', notify);
      return () => removeEventListener('hashchange', notify);
    },
    () => parts.find(({ hash }) => hash === location.hash)?.hash ?? parts[0]!.hash,
  );
  const opened = useRef(new Set<string>());
  opened.current.add(current);
  return (
    <section className="settings">
      <div role="navigation" className="parts" aria-label={label}>
        {parts.map(({ hash, text }) => (
          <a key={hash} href={hash} aria-current={hash === current ? 'page' : undefined}>
            {text}
          </a>
        ))}
      </div>
      {parts
        .filter(({ hash }) => opened.current.has(hash))
        .map(({ hash, View }) => (
          <div key={hash} className="settings" hidden={hash !== current}>
            <View />
          </div>
        ))}
    </section>
  );
}
