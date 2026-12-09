export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');

export interface PasswordHasherPort {
  hash(plain: string): Promise<string>;
  verify(plain: string, stored: string): Promise<boolean>;
  needsRehash(stored: string): boolean;
}
