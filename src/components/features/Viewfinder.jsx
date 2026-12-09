import { useRef, useState } from 'react';
import ShotFrame from './ShotFrame.jsx';

// The three formats a director checks first: cinema scope, TV/YouTube, phone vertical.
const ASPECTS = [
  { value: '2.39', label: '2.39:1', ratio: 2.39 },
  { value: '1.78', label: '16:9', ratio: 16 / 9 },
  { value: '0.56', label: '9:16', ratio: 9 / 16 },
];
const DEFAULT_ASPECT = '1.78';

// The detail's still seen through a camera viewfinder: the masks show how the same
// shot reads in another format, the yellow AF square follows the pointer.
// The AF position is written straight to CSS variables: moving the pointer re-renders nothing.
export default function Viewfinder({ frame, name, credit }) {
  const [aspect, setAspect] = useState(DEFAULT_ASPECT);
  const screenRef = useRef(null);
  const { ratio } = ASPECTS.find((item) => item.value === aspect);

  function moveFocus(e) {
    const box = e.currentTarget.getBoundingClientRect();
    screenRef.current?.style.setProperty('--af-x', `${((e.clientX - box.left) / box.width) * 100}%`);
    screenRef.current?.style.setProperty('--af-y', `${((e.clientY - box.top) / box.height) * 100}%`);
  }

  return (
    <figure className="viewfinder" data-aspect={aspect} style={{ '--ar': ratio }}>
      <div ref={screenRef} className="vf-screen" onPointerMove={moveFocus}>
        <ShotFrame frame={frame} name={name} />
        <div className="vf-gate" aria-hidden="true">
          <span className="vf-corner is-tl" />
          <span className="vf-corner is-tr" />
          <span className="vf-corner is-bl" />
          <span className="vf-corner is-br" />
        </div>
        <span className="vf-af" aria-hidden="true" />
        <p className="vf-osd" aria-hidden="true">
          <span className="vf-rec">REC</span>
          <span>4K · 24p · ISO 400</span>
        </p>
      </div>
      <div className="vf-bar">
        <div className="vf-aspects" role="group" aria-label="Formato del quadro">
          {ASPECTS.map((item) => (
            <button key={item.value} type="button" className="vf-aspect" aria-pressed={item.value === aspect} onClick={() => setAspect(item.value)}>
              {item.label}
            </button>
          ))}
        </div>
        {credit && <figcaption className="vf-credit">Foto: {credit}</figcaption>}
      </div>
    </figure>
  );
}
