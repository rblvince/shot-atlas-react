import ShotForm from '../components/features/ShotForm.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function NewShotPage() {
  useDocumentTitle('Nuova inquadratura');
  return (
    <section className="form-page camera-menu">
      <p className="slate-label form-crumb">Menu <span aria-hidden="true">▸</span> Scheda <span aria-hidden="true">▸</span> <b>Nuova</b></p>
      <h1>Aggiungi un’inquadratura</h1>
      <ShotForm />
    </section>
  );
}
