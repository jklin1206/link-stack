import { PlaceMap } from './PlaceMap';

export default function Example() {
  return (
    <PlaceMap
      label="Where the shipments are"
      places={[
        { id: 'chi', name: 'Chicago', lat: 41.88, lng: -87.63, note: '12 shipments' },
        { id: 'rot', name: 'Rotterdam', lat: 51.92, lng: 4.48, note: '7 shipments' },
        { id: 'sha', name: 'Shanghai', lat: 31.23, lng: 121.47, note: '4 shipments' },
        { id: 'sao', name: 'São Paulo', lat: -23.55, lng: -46.63, note: '2 shipments' },
      ]}
    />
  );
}

export function CloseTogether() {
  return (
    <PlaceMap
      label="Warehouses"
      places={[
        { id: 'chi', name: 'Chicago', lat: 41.88, lng: -87.63 },
        { id: 'det', name: 'Detroit', lat: 42.33, lng: -83.05 },
        { id: 'rot', name: 'Rotterdam', lat: 51.92, lng: 4.48 },
        { id: 'ant', name: 'Antwerp', lat: 51.22, lng: 4.4 },
        { id: 'ham', name: 'Hamburg', lat: 53.55, lng: 9.99 },
        { id: 'sin', name: 'Singapore', lat: 1.35, lng: 103.82 },
      ]}
    />
  );
}
