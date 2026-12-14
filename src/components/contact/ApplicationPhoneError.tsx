import { APPLICATION_PHONE_ERROR } from '../../../supabase/functions/_shared/applicationPhone';

export function ApplicationPhoneError({ id }: { id: string }) {
  return <p id={id} role="alert" className="mt-1 text-sm text-red-300">
    {APPLICATION_PHONE_ERROR}
  </p>;
}
