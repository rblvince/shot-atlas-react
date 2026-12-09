// A live region that stays in the page and only changes its text: screen readers announce
// changes to a region that already exists, not one inserted together with its message.
export default function LoadingStatus({ isLoading, children }) {
  return <p className="visually-hidden" role="status">{isLoading ? children : ''}</p>;
}
