import { ASPECTS } from '../../lib/mirino.js';

// The format switch: the masks of the whole screen crop the still live.
export default function AspectSwitch({ value, onChange }) {
  return (
    <div className="mirino-aspect" role="group" aria-label="Formato del quadro" aria-keyshortcuts="F" data-no-swipe>
      <span className="mirino-aspect-label" aria-hidden="true">Formato <kbd>F</kbd></span>
      {ASPECTS.map((item) => (
        <button key={item.value} type="button" aria-pressed={item.value === value} onClick={() => onChange(item.value)}>
          {item.label}
        </button>
      ))}
    </div>
  );
}
