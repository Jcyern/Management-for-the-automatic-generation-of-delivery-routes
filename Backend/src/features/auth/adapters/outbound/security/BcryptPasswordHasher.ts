import { Injectable } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import type { PasswordHasherPort } from '../../../application/ports/PasswordHasherPort.js';

const BCRYPT_ROUNDS = 12;
const BCRYPT_PREFIX = /^\$2[aby]\$/;

@Injectable()
export class BcryptPasswordHasher implements PasswordHasherPort {
  hash(plain: string): Promise<string> {
    return hash(plain, BCRYPT_ROUNDS);
  }

  verify(plain: string, stored: string): Promise<boolean> {
    if (BCRYPT_PREFIX.test(stored)) {
      return compare(plain, stored);
    }

    return Promise.resolve(plain === stored);
  }

  needsRehash(stored: string): boolean {
    return !BCRYPT_PREFIX.test(stored);
  }
}
