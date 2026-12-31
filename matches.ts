/** HI-Tier spreads sign-ins across these servers. */
const HOSTS = ['www', 'www1', 'www2', 'www3', 'www4'];

/** Only the reporting program and its test system, so the public pages stay untouched. */
const PATHS = ['HitCom', 'HitTest'];

export const matches = HOSTS.flatMap((host) => PATHS.map((path) => `https://${host}.hi-tier.de/${path}/*`));
