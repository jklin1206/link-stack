import { Lens } from './Lens';

const lines = [
  ['Hex bolt M8 x 40, zinc', '640.00'],
  ['Flat washer M8, stainless', '385.00'],
  ['Threaded rod M10, 1 m', '256.25'],
  ['Freight, 2 pallets', '118.00'],
  ['Total', '1,399.25'],
];

export default function Example() {
  return (
    <Lens label="Invoice 20418">
      <svg viewBox="0 0 384 224" width="100%" role="img" aria-label="Invoice 20418, $1,399.25">
        <rect x="0.5" y="0.5" width="383" height="223" rx="8" fill="#fff" stroke="#d2d2da" />
        <g fill="#1c1c1f" fontSize="9">
          <text x="24" y="38" fontSize="14" fontWeight="600">
            Invoice 20418
          </text>
          <text x="360" y="38" fontSize="14" fontWeight="600" textAnchor="end">
            Harbor Tooling
          </text>
          {lines.map(([what, price], at) => (
            <g key={what} transform={`translate(0 ${68 + at * 30})`}>
              <text x="24">{what}</text>
              <text x="360" textAnchor="end">
                {price}
              </text>
              <path d="M24 10.5H360" stroke="#d2d2da" />
            </g>
          ))}
        </g>
      </svg>
    </Lens>
  );
}
