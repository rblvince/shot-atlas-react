import { useParams } from 'react-router-dom';
import ShotForm from '../components/features/ShotForm.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function EditShotPage() {
  useDocumentTitle('Modifica');
  const { id } = useParams();
  return (
    <section className="form-page">
      <p className="slate-label">Modifica scheda</p>
      <h1>Modifica l’inquadratura</h1>
      <ShotForm updateId={id} />
    </section>
  );
}
