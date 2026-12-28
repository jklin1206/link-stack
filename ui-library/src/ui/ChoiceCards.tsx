'use client';
import { RadioGroup, type RadioGroupProps } from './RadioGroup';

export type ChoiceCardsProps = Omit<RadioGroupProps, 'cards'>;

export function ChoiceCards(props: ChoiceCardsProps) {
  return <RadioGroup {...props} cards />;
}
