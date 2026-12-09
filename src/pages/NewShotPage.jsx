import ShotForm from '../components/features/ShotForm.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function NewShotPage() {
  useDocumentTitle('Nuova inquadratura');
  return (
    <section className="form-page">
      <p className="slate-label">Nuova scheda</p>
      <h1>Aggiungi un’inquadratura</h1>
      <ShotForm />
    </section>
  );
}
