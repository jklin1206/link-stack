import { ImportFile, readCsv } from '../ui/ImportFile';

const guess = (name: string) =>
  /desc|item|name/i.test(name) ? 'item' : /net|price/i.test(name) ? 'price' : '';

export default function Example() {
  return (
    <ImportFile
      what="price list"
      accept={['.csv']}
      fields={[
        { value: 'item', label: 'Item', required: true },
        { value: 'price', label: 'Price', required: true },
        { value: 'revision', label: 'Revision' },
      ]}
      onRead={async (file) => {
        const { columns, lines } = readCsv(await file.text());
        const mapping = Object.fromEntries(columns.map(({ name }) => [name, guess(name)]));
        return { columns, lines, mapping };
      }}
      check={(cells) => (Number(cells.price) > 0 ? undefined : 'The price is not a number')}
      onImport={() => new Promise((done) => setTimeout(done, 600))}
      onDone={() => {}}
    />
  );
}
