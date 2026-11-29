import 'dotenv/config';
import { isEmail } from 'class-validator';
import { PrismaService } from '../database/prisma.service';
import { hashPassword, normalizeEmail } from '../auth/password';

function requiredEnvironmentValue(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} must be configured.`);
  }
  return value;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}

async function main(): Promise<void> {
  const email = normalizeEmail(requiredEnvironmentValue('SITE_OWNER_EMAIL'));
  const password = process.env.SITE_OWNER_PASSWORD ?? '';
  const name = requiredEnvironmentValue('SITE_OWNER_NAME');
  const phone = requiredEnvironmentValue('SITE_OWNER_PHONE');

  if (!isEmail(email) || email.length > 254) {
    throw new Error('SITE_OWNER_EMAIL must be a valid email address.');
  }
  if (password.length < 12 || password.length > 128) {
    throw new Error('SITE_OWNER_PASSWORD must contain 12 to 128 characters.');
  }
  if (name.length > 100) {
    throw new Error('SITE_OWNER_NAME must contain at most 100 characters.');
  }
  if (phone.length < 5 || phone.length > 30) {
    throw new Error('SITE_OWNER_PHONE must contain 5 to 30 characters.');
  }

  const prismaService = new PrismaService();
  try {
    const client = prismaService.client;
    const existing = await client.account.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    });

    if (existing) {
      if (existing.role === 'SITE_OWNER') {
        console.log('The site-owner account already exists. No changes were made.');
        return;
      }
      throw new Error(
        'This email belongs to a non-site-owner account. No changes were made.',
      );
    }

    const passwordHash = await hashPassword(password);
    try {
      await client.account.create({
        data: {
          email,
          passwordHash,
          name,
          phone,
          role: 'SITE_OWNER',
        },
      });
      console.log('The site-owner account was created.');
    } catch (error) {
      if (!isUniqueConstraintError(error)) {
        throw error;
      }

      const racedAccount = await client.account.findFirst({
        where: { email: { equals: email, mode: 'insensitive' } },
      });
      if (racedAccount?.role === 'SITE_OWNER') {
        console.log('The site-owner account already exists. No changes were made.');
        return;
      }
      throw new Error(
        'This email belongs to a non-site-owner account. No changes were made.',
      );
    }
  } finally {
    await prismaService.onModuleDestroy();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Site-owner bootstrap failed.');
  process.exitCode = 1;
});
