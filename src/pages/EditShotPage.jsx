import { useParams } from 'react-router-dom';
import ShotForm from '../components/features/ShotForm.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function EditShotPage() {
  useDocumentTitle('Modifica');
  const { id } = useParams();
  return (
    <section className="form-page camera-menu">
      <p className="slate-label form-crumb">Menu <span aria-hidden="true">▸</span> Scheda <span aria-hidden="true">▸</span> <b>Modifica</b></p>
      <h1>Modifica l’inquadratura</h1>
      <ShotForm updateId={id} />
    </section>
  );
}
