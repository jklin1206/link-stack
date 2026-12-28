import { PipelineChart } from '../ui/PipelineChart';

export default function Example() {
  return (
    <div style={{ width: '100%', maxWidth: 640 }}>
      <PipelineChart
        label="Open by stage"
        stages={[
          { id: 'lead', name: 'Lead', amount: 58000, count: 7 },
          { id: 'quoted', name: 'Quoted', amount: 84200, count: 5 },
          { id: 'agreed', name: 'Agreed', amount: 41500, count: 2 },
          { id: 'booked', name: 'Booked', amount: 12650, count: 1 },
        ]}
        onOpen={() => {}}
      />
    </div>
  );
}
