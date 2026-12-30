'use client';
import { AuthFrame, type AuthFrameProps } from '../../base/AuthFrame';
import { SignInForm, type SignInFormProps } from '../sign-in-form/SignInForm';

export type SignInScreenProps = SignInFormProps & AuthFrameProps;

export function SignInScreen({ brand, side, help, ...form }: SignInScreenProps) {
  return (
    <AuthFrame brand={brand} side={side} help={help}>
      <SignInForm {...form} />
    </AuthFrame>
  );
}
