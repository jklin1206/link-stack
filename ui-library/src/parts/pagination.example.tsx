import { useState } from 'react';
import { Pagination } from '../ui/Pagination';

export default function Example() {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(50);
  return (
    <Pagination
      page={page}
      total={2148}
      pageSize={size}
      onChange={setPage}
      sizes={[25, 50, 100]}
      onSize={(next) => {
        setSize(next);
        setPage(1);
      }}
    />
  );
}
