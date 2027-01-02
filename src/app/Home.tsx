import { useEffect } from 'react';
import { READ_HOME, signInUrl } from './address';
import { FullScreen } from './FullScreen';

/**
 * The public home page leads to the sign-in. It cannot sign in itself, because HI-Tier moves every sign-in to
 * another server and browsers keep pages from asking one. Only the link on the sign-in page shows the home page itself.
 */
export function Home() {
  const url = signInUrl(document);
  const stay = location.hash === new URL(READ_HOME).hash;
  useEffect(() => {
    if (!stay) location.replace(url);
  }, [stay, url]);

  if (stay) {
    return (
      <a className="button way-back" href={url}>
        Anmelden
      </a>
    );
  }
  return (
    <FullScreen label="Anmelden">
      <main className="sign-in">
        <p role="status">Anmeldung wird geöffnet …</p>
        <a href={url}>Anmeldung öffnen</a>
      </main>
    </FullScreen>
  );
}
