import { Link } from 'react-router-dom';
import { equipmentLabel } from '../../lib/shots.js';
import ShotFrame from './ShotFrame.jsx';

// One shot in the catalogue grid: the whole card is a link to the detail.
// The family colour arrives as a CSS variable and tints the edge and the badge.
export default function ShotCard({ shot }) {
  return (
    <Link to={`/shots/${shot.id}`} className="shot-card" style={{ '--family': shot.family.color }}>
      <ShotFrame frame={shot.frame} name={shot.name} isDecorative />
      <div className="shot-card-body">
        <p className="slate-label family-tag">{shot.family.name}</p>
        <h2 className="shot-card-title">{shot.name}</h2>
        <p className="shot-card-emotion">{shot.emotion}</p>
        <p className="slate-label equipment-tag">{equipmentLabel(shot.equipment)}</p>
      </div>
    </Link>
  );
}
