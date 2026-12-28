import { useState } from 'react';
import { FileList } from '../ui/FileList';

const start = [
  { id: '1', name: 'Quote from Kestrel.pdf', size: '240 KB' },
  { id: '2', name: 'Drawing rev B.png', size: '1.2 MB', progress: 0.6 },
  { id: '3', name: 'Price list.xlsx', size: '18 MB', problem: 'It is larger than 10 MB.' },
];

export default function Example() {
  const [files, setFiles] = useState(start);
  return (
    <FileList
      files={files}
      onOpen={() => {}}
      onRetry={() => {}}
      onRemove={(id) => setFiles(files.filter((file) => file.id !== id))}
    />
  );
}
