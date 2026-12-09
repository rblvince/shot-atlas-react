// Shown while the data is on its way.
export default function Loader() {
  return (
    <div className="d-flex justify-content-center py-5">
      <div className="spinner-border text-warning" role="status">
        <span className="visually-hidden">Caricamento…</span>
      </div>
    </div>
  );
}
