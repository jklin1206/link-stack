'use client';
import { useState } from 'react';
import { Button, Status } from '../../base/Controls';
import { FileDrop } from '../file-drop/FileDrop';
import {
  ImportMapping,
  missingFields,
  type ImportMappingProps,
} from '../import-mapping/ImportMapping';
import { Notice } from '../notice/Notice';
import { Stepper } from '../stepper/Stepper';
import { Table, type TableColumn } from '../table/Table';
import { useTasks } from '../../base/useTasks';
import './ImportFile.css';

export { readCsv } from './readCsv';

type Line = { id: string; cells: Record<string, string>; problem?: string };

export type ImportFileProps = {
  /** What comes in, such as "price list". */
  what: string;
  accept: string[];
  fields: ImportMappingProps['fields'];
  /** Reads the file, such as with `readCsv`, and guesses a field for each column. Throw `Failure` when it cannot. */
  onRead: (file: File) => Promise<{
    columns: ImportMappingProps['columns'];
    mapping: Record<string, string>;
    lines: Record<string, string>[];
  }>;
  /** Says what is wrong with a line, by field. */
  check?: (cells: Record<string, string>) => string | undefined;
  onImport: (lines: Record<string, string>[]) => void | Promise<void>;
  /** Where the lines are now. */
  onDone: () => void;
};

const steps = ['File', 'Columns', 'Check', 'Done'];

export function ImportFile({
  what,
  accept,
  fields,
  onRead,
  check,
  onImport,
  onDone,
}: ImportFileProps) {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<Awaited<ReturnType<typeof onRead>>>();
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const { isBusy, failure, run } = useTasks({ forgets: true });

  const lines = (file?.lines ?? []).map((line, at): Line => {
    const cells = Object.fromEntries(
      Object.entries(mapping).flatMap(([column, field]) =>
        field ? [[field, line[column] ?? '']] : [],
      ),
    );
    const empty = fields.find((field) => field.required && !cells[field.value]);
    const problem = empty ? `${empty.label} is missing` : check?.(cells);
    return { id: String(at + 1), cells, ...(problem && { problem }) };
  });
  const good = lines.filter((line) => !line.problem);
  const bad = lines.filter((line) => line.problem);
  const columns: TableColumn<Line>[] = [
    { id: 'line', name: 'Line', cell: (line) => line.id },
    ...fields
      .filter((field) => Object.values(mapping).includes(field.value))
      .map((field) => ({
        id: field.value,
        name: field.label,
        cell: (line: Line) => line.cells[field.value] || '–',
      })),
    {
      id: 'problem',
      name: 'Problem',
      cell: (line) => line.problem && <span className="part-problem">{line.problem}</span>,
    },
  ];

  return (
    <div className="part-box part-import-file">
      <Stepper
        steps={steps}
        current={step}
        {...(step < 3 && !isBusy('import') && { onOpen: setStep })}
      />
      {step === 0 && (
        <FileDrop
          label={`Drop the ${what} here`}
          hint={accept.join(' or ')}
          accept={accept}
          onFiles={async ([chosen]) => {
            if (!chosen) return;
            const read = await onRead(chosen);
            setFile(read);
            setMapping(read.mapping);
            setStep(1);
          }}
        />
      )}
      {step === 1 && file && (
        <ImportMapping
          columns={file.columns}
          fields={fields}
          mapping={mapping}
          onChange={setMapping}
          guessed={Object.keys(file.mapping).filter((name) => file.mapping[name] === mapping[name])}
        />
      )}
      {step === 2 && (
        <>
          {bad.length > 0 && (
            <Notice tone="you" title={`${bad.length} of ${lines.length} lines have a problem.`}>
              They are left out. Fix them in the file to bring them in later.
            </Notice>
          )}
          <Table
            label="Lines"
            columns={bad.length ? columns : columns.slice(0, -1)}
            rows={[...bad, ...good].slice(0, 8)}
            idOf={(line) => line.id}
            nameOf={(line) => `Line ${line.id}`}
          />
        </>
      )}
      {step === 3 && (
        <Notice
          tone="ok"
          title={good.length === 1 ? '1 line is in.' : `${good.length} lines are in.`}
          action={{ label: 'Open them', onPress: onDone }}
        />
      )}
      {(step === 1 || step === 2) && (
        <div className="part-foot">
          <Status problem={failure('import')}>
            {step === 2 && lines.length > 8 && `The first 8 of ${lines.length} lines`}
          </Status>
          <Button quiet disabled={isBusy('import')} onClick={() => setStep(step - 1)}>
            Back
          </Button>
          {step === 1 ? (
            <Button
              disabled={missingFields({ fields, mapping }).length > 0}
              onClick={() => setStep(2)}
            >
              Check the lines
            </Button>
          ) : (
            <Button
              once
              disabled={!good.length}
              busy={isBusy('import')}
              onClick={() =>
                run(
                  'import',
                  () => onImport(good.map((line) => line.cells)),
                  () => setStep(3),
                )
              }
            >
              {`Import ${good.length} ${good.length === 1 ? 'line' : 'lines'}`}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
