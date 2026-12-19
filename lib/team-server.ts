import { cookies } from 'next/headers';
import { TEAM_COOKIE, teamCodeEnabled, teamToken } from './team';

/** For pages: has this browser entered the team code? (Always true when no code is set.) */
export async function browserUnlocked(): Promise<boolean> {
  const code = process.env.STUDIO_PASSCODE;
  if (!code) return true;
  return (await cookies()).get(TEAM_COOKIE)?.value === (await teamToken(code));
}

export { teamCodeEnabled };
