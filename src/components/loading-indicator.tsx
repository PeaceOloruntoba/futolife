export function LoadingIndicator() {
  return (
    <div className="splash-content animate-pulse" role="status" aria-label="Loading FUTO Life">
      <span className="brand-mark">F</span>
      <p>FUTO LIFE</p>
      <span className="spinner" aria-hidden="true" />
    </div>
  );
}
