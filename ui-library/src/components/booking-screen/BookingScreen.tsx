'use client';
import { useState, type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { BookingCard } from '../booking-card/BookingCard';
import { CheckoutSteps, type CheckoutStep } from '../checkout-steps/CheckoutSteps';
import { Button, Icon } from '../../base/Controls';
import { sayDay, type Day } from '../../base/dates';
import { format } from '../format/format';
import { ServiceCard } from '../service-card/ServiceCard';
import { SlotPicker, type Slot, type SlotPickerProps } from '../slot-picker/SlotPicker';
import { TextArea } from '../text-area/TextArea';
import { TextField } from '../text-field/TextField';
import { sayLength, sayTime } from '../../base/times';
import type { DayRoom } from '../week-strip/WeekStrip';
import './BookingScreen.css';

export type BookingService = {
  id: string;
  name: string;
  minutes: number;
  price: number;
  line?: string;
  picture?: string;
  rating?: number;
  reviews?: number;
};
export type BookingPerson = { id: string; name: string; line?: string; src?: string };
export type BookingChoice = {
  service?: string;
  /** Empty when anyone will do. */
  person?: string;
  day?: Day;
  time?: string;
  name: string;
  phone: string;
  email: string;
  note: string;
};

export type BookingScreenProps = Pick<
  SlotPickerProps,
  'today' | 'timeZone' | 'timeZones' | 'onTimeZoneChange' | 'onWaitlist' | 'problem' | 'onRetry'
> & {
  services: BookingService[];
  /** Leave it out when the person does not choose who. */
  people?: BookingPerson[];
  /** The days for the current choice. */
  days: DayRoom[];
  /** The times of the chosen day. */
  slots?: Slot[] | undefined;
  slotsLoading?: boolean;
  /** Runs on every change, so the app can load days and times. */
  onChoice?: (choice: BookingChoice) => void;
  /** Throw a `Failure` to say why it did not work, such as a time just taken. */
  onBook: (choice: BookingChoice) => void | Promise<void>;
  /** What is chosen at the start, such as from a link. */
  start?: Partial<BookingChoice>;
  currency?: string;
  /** More fields or a payment form on the last step. */
  extra?: ReactNode;
  /** One line under "Booked", such as how to change it. */
  after?: string;
};

export function BookingScreen({
  services,
  people = [],
  days,
  slots,
  slotsLoading,
  onChoice,
  onBook,
  start,
  currency = 'USD',
  extra,
  after = 'A confirmation is on its way.',
  today,
  timeZone,
  timeZones,
  onTimeZoneChange,
  onWaitlist,
  problem,
  onRetry,
}: BookingScreenProps) {
  const [choice, setChoice] = useState<BookingChoice>({
    name: '',
    phone: '',
    email: '',
    note: '',
    ...start,
  });
  const [step, setStep] = useState(0);
  const [isBooked, setBooked] = useState(false);
  const [isTried, setTried] = useState(false);
  const change = (next: Partial<BookingChoice>) => {
    const full = { ...choice, ...next };
    setChoice(full);
    onChoice?.(full);
  };
  const service = services.find(({ id }) => id === choice.service);
  const person = people.find(({ id }) => id === choice.person);
  const isTaken = slots?.some((slot) => slot.time === choice.time && slot.taken);
  const missing = {
    name: !choice.name.trim() ? 'Type your name.' : undefined,
    phone: choice.phone.replace(/\D/g, '').length < 6 ? 'Type a phone number.' : undefined,
    email: choice.email && !/^\S+@\S+\.\S+$/.test(choice.email) ? 'Check the address.' : undefined,
  };
  const day = choice.day && sayDay(choice.day, { weekday: 'short' }, today);

  const steps: CheckoutStep[] = [
    {
      id: 'service',
      title: 'Choose a service',
      reason: service ? undefined : 'Choose a service first',
      content: (
        <div className="part-booking-list">
          {services.map(({ id, ...each }) => (
            <ServiceCard
              key={id}
              {...each}
              currency={currency}
              chosen={id === choice.service}
              onPick={() => change({ service: id })}
            />
          ))}
        </div>
      ),
    },
    ...(people.length
      ? [
          {
            id: 'person',
            title: 'Who should it be?',
            content: (
              <div className="part-booking-people" role="group" aria-label="Person">
                {[{ id: '', name: 'Anyone', line: 'The most free times' }, ...people].map(
                  (each) => (
                    <button
                      key={each.id}
                      type="button"
                      aria-pressed={(choice.person ?? '') === each.id}
                      onClick={() => change({ person: each.id })}
                    >
                      {each.id ? (
                        <Avatar
                          size="large"
                          name={each.name}
                          {...('src' in each && each.src ? { src: each.src } : {})}
                        />
                      ) : (
                        <span className="part-anyone">
                          <Icon name="users" />
                        </span>
                      )}
                      <span>
                        <strong>{each.name}</strong>
                        {each.line && <span>{each.line}</span>}
                      </span>
                      {(choice.person ?? '') === each.id && <Icon name="check" />}
                    </button>
                  ),
                )}
              </div>
            ),
          },
        ]
      : []),
    {
      id: 'time',
      title: 'Pick a time',
      reason: choice.day && choice.time && !isTaken ? undefined : 'Choose a time first',
      content: (
        <SlotPicker
          days={days}
          day={choice.day}
          onDayChange={(next) => {
            const { time: _, ...rest } = choice;
            const full = { ...rest, day: next };
            setChoice(full);
            onChoice?.(full);
          }}
          slots={slots}
          loading={slotsLoading ?? false}
          value={choice.time}
          onChange={(time) => change({ time })}
          {...(today && { today })}
          {...(timeZone && { timeZone })}
          {...(timeZones && { timeZones })}
          {...(onTimeZoneChange && { onTimeZoneChange })}
          {...(onWaitlist && { onWaitlist })}
          {...(problem && { problem })}
          {...(onRetry && { onRetry })}
        />
      ),
    },
    {
      id: 'details',
      title: 'Your details',
      action: 'Book it',
      onNext: async () => {
        setTried(true);
        if (Object.values(missing).some(Boolean)) return false;
        await onBook(choice);
        setBooked(true);
      },
      content: (
        <div className="part-booking-fields">
          <TextField
            label="Name"
            autoComplete="name"
            value={choice.name}
            onChange={(name) => change({ name })}
            problem={isTried ? missing.name : undefined}
          />
          <TextField
            label="Phone"
            type="tel"
            autoComplete="tel"
            hint="Only for changes to this visit."
            value={choice.phone}
            onChange={(phone) => change({ phone })}
            problem={isTried ? missing.phone : undefined}
          />
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            optional
            value={choice.email}
            onChange={(email) => change({ email })}
            problem={isTried ? missing.email : undefined}
          />
          <TextArea
            label="Note"
            optional
            rows={2}
            value={choice.note}
            onChange={(note) => change({ note })}
          />
          {extra}
        </div>
      ),
    },
  ];

  return (
    <CheckoutSteps
      steps={steps}
      current={step}
      onStep={setStep}
      summary={[
        ...(service
          ? [{ label: 'Service', value: `${service.name}, ${sayLength(service.minutes)}` }]
          : []),
        ...(service && people.length && step > 0
          ? [{ label: 'With', value: person?.name ?? 'Anyone' }]
          : []),
        ...(day && choice.time
          ? [{ label: 'When', value: `${day}, ${sayTime(choice.time)}` }]
          : []),
      ]}
      total={service && { value: format.money(service.price, currency) }}
      done={
        isBooked &&
        service &&
        choice.day &&
        choice.time && (
          <div className="part-booked">
            <span className="part-mark">
              <Icon name="check" />
            </span>
            <h2 role="status">Booked</h2>
            <p>{after}</p>
            <BookingCard
              day={choice.day}
              {...(today && { today })}
              time={choice.time}
              minutes={service.minutes}
              title={service.name}
              facts={[format.money(service.price, currency)]}
              {...(person && { person: { name: person.name } })}
            />
            <Button
              quiet
              onClick={() => {
                const { service: _a, person: _b, day: _c, time: _d, ...rest } = choice;
                setChoice(rest);
                onChoice?.(rest);
                setBooked(false);
                setTried(false);
                setStep(0);
              }}
            >
              Book another
            </Button>
          </div>
        )
      }
    />
  );
}
