'use client';
import { useContext } from 'react';
import { Button } from '../../base/Controls';
import { InFrame } from '../../base/frame';
import './ProblemScreen.css';

export type ProblemScreenProps = {
  /** What happened, in plain words, such as "Order not found". */
  title: string;
  /** Why it can be, and what still works. */
  line: string;
  /** The best way on. */
  action: { label: string; onPress: () => void };
  other?: { label: string; onPress: () => void };
  /** For the people who help, such as "Error 7F2A". */
  code?: string;
};

export function ProblemScreen({ title, line, action, other, code }: ProblemScreenProps) {
  // A page on its own is the main of the site. In a frame, the frame has it already.
  const Box = useContext(InFrame) ? 'div' : 'main';
  return (
    <Box className="part-box part-problem-screen">
      <h1>{title}</h1>
      <p>{line}</p>
      <div>
        {other && (
          <Button quiet onClick={other.onPress}>
            {other.label}
          </Button>
        )}
        <Button onClick={action.onPress}>{action.label}</Button>
      </div>
      {code && <p>{code}</p>}
    </Box>
  );
}
