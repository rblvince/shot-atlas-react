// The mode dial of the camera: one stop per family of shots, each in its own colour.
export default function FamilyDial({ families, activeId, onSelect }) {
  return (
    <nav className="mirino-dial" aria-label="Famiglie di inquadrature" data-no-swipe>
      <ol>
        {families.map((family, index) => (
          <li key={family.id} style={{ '--family': family.color }}>
            <button type="button" className="mirino-dial-stop" aria-pressed={family.id === activeId} aria-keyshortcuts={index < 9 ? String(index + 1) : undefined} onClick={() => onSelect(family.id)}>
              <span className="mirino-dial-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              {family.name}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
