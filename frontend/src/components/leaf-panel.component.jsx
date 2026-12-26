import { useId } from 'react';

const VEIN_POSITIONS = { middle: '50%', low: '92%' };

// A banana leaf background. Leave out the vein when text covers the middle of the panel.
const LeafPanel = ({ vein, className = '', children }) => {
  const id = useId();
  const veinY = VEIN_POSITIONS[vein] ?? '50%';

  return (
    <div className={`relative overflow-hidden bg-leaf ${className}`}>
      <svg aria-hidden="true" className="absolute inset-0 size-full">
        <defs>
          <LeafLines id={`${id}-top`} angle={28} />
          <LeafLines id={`${id}-bottom`} angle={-28} />
        </defs>
        <rect width="100%" height={veinY} fill={`url(#${id}-top)`} />
        <rect y={veinY} width="100%" height="100%" fill={`url(#${id}-bottom)`} />
        {vein && <line x2="100%" y1={veinY} y2={veinY} className="stroke-vein" strokeWidth="6" />}
      </svg>
      <div className="relative h-full">{children}</div>
    </div>
  );
};

function LeafLines({ id, angle }) {
  return (
    <pattern id={id} width="13" height="13" patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
      <path d="M1 0V13" className="stroke-leaf-line" strokeWidth="2" />
    </pattern>
  );
}

export default LeafPanel;
