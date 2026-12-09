// Message box: the text arrives as children, the Bootstrap type as a prop.
export default function Alert({ type = 'success', children }) {
  return (
    <div className={`alert alert-${type}`} role="alert">
      {children}
    </div>
  );
}
