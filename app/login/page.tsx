import { redirect } from 'next/navigation';

/** Sign-in was removed. Old links land on the home page. */
export default function LoginRedirect() {
  redirect('/');
}
