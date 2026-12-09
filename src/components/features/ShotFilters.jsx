import { useSearchParams } from 'react-router-dom';
import { EQUIPMENT, withFilter } from '../../lib/shots.js';

// Family and equipment filters. The URL is the only source of truth:
// a filtered catalogue can be bookmarked, shared and reached with the back button.
export default function ShotFilters({ families }) {
  const [searchParams, setSearchParams] = useSearchParams();

  function handleChange(e) {
    const { name, value } = e.target;
    setSearchParams(withFilter(searchParams, name, value));
  }

  return (
    <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
      <div>
        <label htmlFor="family" className="form-label slate-label">Famiglia</label>
        <select id="family" name="family" className="form-select" value={searchParams.get('family') ?? ''} onChange={handleChange}>
          <option value="">Tutte</option>
          {families.map((family) => (
            <option key={family.id} value={family.id}>{family.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="equipment" className="form-label slate-label">Attrezzatura</label>
        <select id="equipment" name="equipment" className="form-select" value={searchParams.get('equipment') ?? ''} onChange={handleChange}>
          <option value="">Tutte</option>
          {EQUIPMENT.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
      </div>
    </form>
  );
}
