import type { Feature } from '../catalog/catalog';
import { pageNames } from '../catalog/pageNames';
import { signOut } from '../data/session';
import { classicUrl } from './address';

function PageLink({ page, feature, children }: { page: string; feature: Feature; children: string }) {
  const { href, external } = classicUrl(page, feature, location);
  return external ? (
    <a href={href} target="_blank" rel="noopener">
      {children} (neuer Tab)
    </a>
  ) : (
    <a href={href}>{children}</a>
  );
}

/** Links to the new view if there is one, otherwise to the classic page. */
export function FeatureLink({ feature }: { feature: Feature }) {
  if (feature.id === 'logout') {
    return (
      <a
        href={classicUrl(feature.pages[0]!, feature, location).href}
        onClick={(event) => {
          event.preventDefault();
          void signOut(document);
        }}
      >
        {feature.title}
      </a>
    );
  }
  if (feature.id === 'menus') return <a href="#/alle">{feature.title}</a>;
  return (
    <PageLink page={feature.pages[0]!} feature={feature}>
      {feature.title}
    </PageLink>
  );
}

type FeatureListProps = {
  features: Feature[];
  /** Leaves out what the app does itself */
  onlyClassic?: boolean;
};

export function FeatureList({ features, onlyClassic }: FeatureListProps) {
  const shown = onlyClassic
    ? features.filter(({ status, pages }) => status === 'classic' || (status === 'partial' && pages.length > 1))
    : features;
  return (
    <ul className="features">
      {shown.map((feature) => (
        <li key={feature.id}>
          {onlyClassic && feature.status === 'partial' ? <strong>{feature.title}</strong> : <FeatureLink feature={feature} />}
          {feature.id !== 'menus' && feature.pages.length > 1 && (
            <ul>
              {feature.pages.slice(1).map((page) => (
                <li key={page}>
                  <PageLink page={page} feature={feature}>
                    {pageNames[page] ?? page}
                  </PageLink>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
