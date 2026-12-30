import { TwoFactorScreen } from './TwoFactorScreen';
import { Failure } from '../../base/useTasks';

const codes = ['7KD2-QM41', 'P90X-4TBN', 'M3LC-8VQE', 'R6HY-2KDA', 'W1ZF-5NJP', 'T8GB-0CXS'];
/** A stand-in. The app gives the real picture from the secret. */
const picture = (
  <svg viewBox="0 0 21 21" role="img" aria-label="Code to scan" shapeRendering="crispEdges">
    {Array.from({ length: 441 }, (_, at) => {
      const [x, y] = [at % 21, Math.floor(at / 21)];
      const corner = (x < 7 || x > 13) && y < 7 ? true : x < 7 && y > 13;
      const inCorner = corner && (x % 14 === 0 || x % 14 === 6 || y % 14 === 0 || y % 14 === 6);
      const dot = corner && x % 14 >= 2 && x % 14 <= 4 && y % 14 >= 2 && y % 14 <= 4;
      const noise = !corner && (x * 7 + y * 13 + x * y) % 5 < 2;
      return inCorner || dot || noise ? <rect key={at} x={x} y={y} width="1" height="1" /> : null;
    })}
  </svg>
);

export default function Example() {
  return (
    <TwoFactorScreen
      step="set-up"
      brand="Meridian Billing"
      picture={picture}
      secret="EXAM PLE2 NOTR EAL7"
      onVerify={async (code) => {
        await new Promise((done) => setTimeout(done, 400));
        if (code === '000000') throw new Failure('That code is wrong. Wait for the next one.');
        return codes;
      }}
      onDone={() => {}}
    />
  );
}

export function AtSignIn() {
  return (
    <TwoFactorScreen
      step="sign-in"
      brand="Meridian Billing"
      onVerify={() => {
        throw new Failure('That code is wrong.');
      }}
      onCancel={() => {}}
    />
  );
}
