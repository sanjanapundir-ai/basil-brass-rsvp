import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { dbEnabled, q } from './db';

/**
 * Host accounts. Each person signs in with their own email and password, so the audit log can say
 * who did what. The very first sign-in, using HOST_PASSWORD, creates the owner account; the owner then
 * adds the rest of the team on the Team page.
 */
const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export type Role = 'owner' | 'host';
export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  disabled: boolean;
  createdAt: number;
}
interface StoredUser extends User { passwordHash: string }

const g = globalThis as unknown as { __bbUsers?: Map<string, StoredUser>; __bbAttempts?: Map<string, number[]> };
const memUsers = (g.__bbUsers ??= new Map<string, StoredUser>());
const memAttempts = (g.__bbAttempts ??= new Map<string, number[]>());

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(pw, salt, 32);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const [kind, saltHex, hashHex] = stored.split('$');
  if (kind !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scrypt(pw, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(actual, expected);
}

function fromRow(r: Record<string, unknown>): StoredUser {
  return {
    id: String(r.id),
    email: String(r.email),
    name: String(r.name),
    role: r.role as Role,
    disabled: Boolean(r.disabled),
    createdAt: new Date(r.created_at as string).getTime(),
    passwordHash: String(r.password_hash),
  };
}
const publicUser = ({ passwordHash: _p, ...u }: StoredUser): User => u;

export async function countUsers(): Promise<number> {
  if (!dbEnabled()) return memUsers.size;
  return Number((await q<{ n: string }>('SELECT count(*) AS n FROM users'))[0].n);
}

async function findStored(email: string): Promise<StoredUser | undefined> {
  const key = email.trim().toLowerCase();
  if (!dbEnabled()) return [...memUsers.values()].find((u) => u.email === key);
  const rows = await q('SELECT * FROM users WHERE email = $1', [key]);
  return rows[0] ? fromRow(rows[0]) : undefined;
}

export async function getUser(id: string): Promise<User | undefined> {
  if (!dbEnabled()) {
    const u = memUsers.get(id);
    return u ? publicUser(u) : undefined;
  }
  const rows = await q('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] ? publicUser(fromRow(rows[0])) : undefined;
}

export async function listUsers(): Promise<User[]> {
  if (!dbEnabled()) return [...memUsers.values()].map(publicUser);
  return (await q('SELECT * FROM users ORDER BY created_at')).map((r) => publicUser(fromRow(r)));
}

export async function createUser(input: { email: string; name: string; role: Role; password: string }): Promise<User> {
  const email = input.email.trim().toLowerCase();
  if (await findStored(email)) throw new Error(`${email} already has an account.`);
  const user: StoredUser = {
    id: randomUUID().replace(/-/g, '').slice(0, 20),
    email,
    name: input.name.trim() || email.split('@')[0],
    role: input.role,
    disabled: false,
    createdAt: Date.now(),
    passwordHash: await hashPassword(input.password),
  };
  if (!dbEnabled()) memUsers.set(user.id, user);
  else {
    await q('INSERT INTO users (id, email, name, role, password_hash) VALUES ($1, $2, $3, $4, $5)', [
      user.id, user.email, user.name, user.role, user.passwordHash,
    ]);
  }
  return publicUser(user);
}

export async function setPassword(id: string, password: string): Promise<void> {
  const hash = await hashPassword(password);
  if (!dbEnabled()) {
    const u = memUsers.get(id);
    if (u) u.passwordHash = hash;
    return;
  }
  await q('UPDATE users SET password_hash = $2 WHERE id = $1', [id, hash]);
}

export async function setDisabled(id: string, disabled: boolean): Promise<void> {
  if (!dbEnabled()) {
    const u = memUsers.get(id);
    if (u) u.disabled = disabled;
    return;
  }
  await q('UPDATE users SET disabled = $2 WHERE id = $1', [id, disabled]);
}

/** Checks an email and password. Returns the user, or null. */
export async function authenticate(email: string, password: string): Promise<User | null> {
  const u = await findStored(email);
  if (!u || u.disabled) return null;
  return (await verifyPassword(password, u.passwordHash)) ? publicUser(u) : null;
}

export function generatePassword(): string {
  // 4 groups of 4 from an unambiguous alphabet: easy to read out, about 80 bits.
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(16);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
  return [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join('')).join('-');
}

// ---- Sign-in limits ----------------------------------------------------------

const WINDOW_MS = 15 * 60 * 1000;

export async function recentFailures(key: string): Promise<number> {
  const since = Date.now() - WINDOW_MS;
  if (!dbEnabled()) return (memAttempts.get(key) ?? []).filter((t) => t > since).length;
  const rows = await q<{ n: string }>('SELECT count(*) AS n FROM login_attempts WHERE key = $1 AND at > now() - interval \'15 minutes\'', [key]);
  return Number(rows[0].n);
}

export async function recordFailure(keys: string[]): Promise<void> {
  if (!dbEnabled()) {
    for (const k of keys) memAttempts.set(k, [...(memAttempts.get(k) ?? []), Date.now()].slice(-50));
    return;
  }
  for (const k of keys) await q('INSERT INTO login_attempts (key) VALUES ($1)', [k]);
  await q('DELETE FROM login_attempts WHERE at < now() - interval \'1 day\'');
}

export async function clearFailures(key: string): Promise<void> {
  if (!dbEnabled()) memAttempts.delete(key);
  else await q('DELETE FROM login_attempts WHERE key = $1', [key]);
}
