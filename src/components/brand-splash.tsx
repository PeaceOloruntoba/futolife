export function BrandSplash({ loading = false }: { loading?: boolean }) {
  return (
    <div className="brand-splash" role="status" aria-label="FUTO Life is loading">
      <div className={loading ? "splash-logo animate-pulse" : "splash-logo"}>
        <img className="light-logo" src="/images/logo.webp" alt="" />
        <img className="dark-logo" src="/images/logo-dark.webp" alt="" />
      </div>
      <p className="splash-tagline">Explore. Connect. Study.</p>
      {loading && <span className="splash-spinner" aria-hidden="true" />}
      <p className="splash-edition">Owerri, Nigeria&nbsp; / &nbsp;Campus Edition</p>
    </div>
  );
}
