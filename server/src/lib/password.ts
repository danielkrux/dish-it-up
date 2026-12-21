const BCRYPT_PREFIX = /^\$2[aby]\$/;

/** Hash a new password using Argon2id. */
export async function hashPassword(password: string): Promise<string> {
  return Bun.password.hash(password, { algorithm: "argon2id" });
}

/** Verify both migrated Supabase bcrypt hashes and new Argon2id hashes. */
export async function verifyPassword({
  hash,
  password,
}: {
  hash: string;
  password: string;
}): Promise<boolean> {
  if (BCRYPT_PREFIX.test(hash)) {
    return Bun.password.verify(password, hash, "bcrypt");
  }
  return Bun.password.verify(password, hash);
}
