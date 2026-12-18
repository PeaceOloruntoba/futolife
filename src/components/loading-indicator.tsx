export function LoadingIndicator() {
  return (
    <div className="loading-indicator animate-pulse" role="status" aria-label="Loading FUTO Life">
      <picture><source media="(max-width: 640px)" srcSet="/images/logo.webp" /><img src="/images/logo.webp" alt="FUTO Life" /></picture>
      <span className="spinner" aria-hidden="true" />
    </div>
  );
}
