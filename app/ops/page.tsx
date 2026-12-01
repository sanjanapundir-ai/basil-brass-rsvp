import { redirect } from 'next/navigation';

/** The old Operations URL. Its content now lives on Overview and Settings. */
export default function OpsRedirect() {
  redirect('/overview');
}
