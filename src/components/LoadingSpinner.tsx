export function LoadingSpinner({ label = 'Loading scores…' }: { label?: string }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <div className="spinner-ring" aria-hidden="true" />
      <p className="loading-label">{label}</p>
    </div>
  );
}
