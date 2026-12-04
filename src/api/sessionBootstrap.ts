import type { User } from '../types';

export type SessionBootstrapResult =
  | { status: 'authenticated'; user: User }
  | { status: 'unauthenticated' }
  | { status: 'unavailable'; error: unknown };

export async function bootstrapSession(
  fetchSession: () => Promise<User | null>,
  wait: (milliseconds: number) => Promise<void> = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
): Promise<SessionBootstrapResult> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const user = await fetchSession();
      return user
        ? { status: 'authenticated', user }
        : { status: 'unauthenticated' };
    } catch (error) {
      if (attempt === 2) {
        return { status: 'unavailable', error };
      }
      await wait(attempt === 0 ? 300 : 900);
    }
  }
  return { status: 'unavailable', error: new Error('Session bootstrap exhausted.') };
}
