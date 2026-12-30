import { useLayoutEffect, useRef, useState } from 'react';
import { PartsProvider } from '../../base/PartsProvider';
import { ThemeButton } from './ThemeButton';

export default function Example() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const place = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (place.current!.closest('[data-part-theme]')?.matches('[data-part-theme="dark"]'))
      setTheme('dark');
  }, []);
  return (
    <div ref={place}>
      <PartsProvider theme={theme}>
        <div
          className="part-panel"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 20px',
          }}
        >
          Appearance
          <ThemeButton theme={theme} onChange={setTheme} />
        </div>
      </PartsProvider>
    </div>
  );
}
