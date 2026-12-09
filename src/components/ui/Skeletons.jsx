// Placeholders with the shape of the real content: the page does not jump when the data arrives.
// Hidden from screen readers: they hear the page's LoadingStatus instead.
const GRID_SIZE = 6;

export function ShotGridSkeleton() {
  return (
    <ul className="shot-grid" aria-hidden="true">
      {Array.from({ length: GRID_SIZE }, (_, index) => (
        <li key={index} data-testid="shot-skeleton">
          <div className="skeleton skeleton-frame" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line is-short" />
        </li>
      ))}
    </ul>
  );
}

export function ShotDetailSkeleton() {
  return (
    <div className="shot-detail" aria-hidden="true">
      <div className="skeleton skeleton-frame" />
      <div>
        <div className="skeleton skeleton-line is-short" />
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line" />
      </div>
    </div>
  );
}
