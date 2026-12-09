// An error the user can do something about: the message, plus a button that asks again.
export default function RetryAlert({ onRetry, children }) {
  return (
    <div className="alert alert-danger retry-alert" role="alert">
      <span>{children}</span>
      <button type="button" className="btn btn-sm btn-outline-light" onClick={onRetry}>Riprova</button>
    </div>
  );
}
