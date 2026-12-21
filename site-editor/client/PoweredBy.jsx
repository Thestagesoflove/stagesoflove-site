// The small "Powered by" credit. It appears in three places (public footer,
// editor toolbar, login page), each switchable in the site's config.
// `data-powered-by` lets the render-identity test set it aside.

export default function PoweredBy({ config, className = '', style }) {
  const p = config.poweredBy;
  if (!p) return null;
  return (
    <span data-powered-by className={className} style={style}>
      Powered by{' '}
      <a href={p.url} target="_blank" rel="noopener" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '2px' }}>
        {p.name}
      </a>
    </span>
  );
}
