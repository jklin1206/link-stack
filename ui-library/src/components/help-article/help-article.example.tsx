import { HelpArticle } from './HelpArticle';
import { PublicFrame } from '../public-frame/PublicFrame';

export default function Example() {
  return (
    <PublicFrame
      brand={{ name: 'Fieldwise' }}
      places={[
        { id: 'ideas', label: 'Ideas' },
        { id: 'help', label: 'Help' },
      ]}
      current="help"
      onOpen={() => {}}
      accent="#0b6e4f"
    >
      <HelpArticle
        title="Set up a repeating visit"
        line="Book a check once, and the next one is booked when this one is done."
        updated="2026-12-09"
        path={[
          { label: 'Help center', onPress: () => {} },
          { label: 'Scheduling', onPress: () => {} },
        ]}
        related={[
          { id: 'zone', title: 'Times across time zones' },
          { id: 'invoice', title: 'Send an invoice from a finished visit' },
        ]}
        onOpen={() => {}}
        onRate={() => new Promise((done) => setTimeout(done, 200))}
        onContact={() => {}}
      >
        <p>
          A repeating visit suits work that comes back on a rhythm, such as a boiler check every
          year or a filter change every quarter. You set it on one visit.
        </p>
        <h2>Make a visit repeat</h2>
        <ol>
          <li>Open the visit and press Repeat.</li>
          <li>Pick how often: weekly, monthly, quarterly or yearly.</li>
          <li>Choose whether the same technician comes each time.</li>
          <li>Press Save. The next date shows under the visit.</li>
        </ol>
        <h2>Move one visit only</h2>
        <p>
          Drag the visit to another day and choose “This visit”. The ones after it keep their dates.
        </p>
        <h3>When the customer is closed</h3>
        <p>
          A visit that falls on a closed day moves to the next working day, and the office gets a
          note.
        </p>
        <h2>Stop a repeating visit</h2>
        <p>
          Open any visit in the row and press Stop repeating. Finished visits and their reports
          stay.
        </p>
        <h2>What the customer gets</h2>
        <p>
          The customer gets one message a week before each visit, with the time and the name of the
          technician. They can ask for another day from that message.
        </p>
      </HelpArticle>
    </PublicFrame>
  );
}
