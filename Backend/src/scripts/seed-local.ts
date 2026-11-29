import 'dotenv/config';
import { Prisma } from '../generated/prisma/client';
import { hashPassword } from '../auth/password';
import { PrismaService } from '../database/prisma.service';

type SeedTransaction = Prisma.TransactionClient;

interface FixtureAccount {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: 'CUSTOMER' | 'HALL_OWNER';
}

interface FixtureHall {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  location: string;
  capacity: number;
  basePrice: number;
  contactPhone: string;
  eventTimes: Array<{
    id: string;
    time: string;
    mealPeriod: 'NONE' | 'LUNCH' | 'DINNER';
  }>;
  services: Array<{
    id: string;
    name: string;
    type: 'PHOTOGRAPHY' | 'DECOR' | 'LUNCH' | 'DINNER' | 'OTHER';
    price: number;
  }>;
}

const ownerOneId = '10000000-0000-4000-8000-000000000001';
const ownerTwoId = '10000000-0000-4000-8000-000000000002';
const customerId = '10000000-0000-4000-8000-000000000003';
const applicantId = '10000000-0000-4000-8000-000000000004';

const fixtureAccounts: FixtureAccount[] = [
  {
    id: ownerOneId,
    email: 'hall-owner-one@farah.local',
    name: 'مالك القاعة الأولى',
    phone: '+963 944 100 001',
    role: 'HALL_OWNER',
  },
  {
    id: ownerTwoId,
    email: 'hall-owner-two@farah.local',
    name: 'مالك القاعة الثانية',
    phone: '+963 944 100 002',
    role: 'HALL_OWNER',
  },
  {
    id: customerId,
    email: 'customer@farah.local',
    name: 'زبون فرح',
    phone: '+963 944 100 003',
    role: 'CUSTOMER',
  },
  {
    id: applicantId,
    email: 'hall-applicant@farah.local',
    name: 'مقدم طلب قاعة',
    phone: '+963 944 100 004',
    role: 'CUSTOMER',
  },
];

const halls: FixtureHall[] = [
  {
    id: '20000000-0000-4000-8000-000000000001',
    ownerId: ownerOneId,
    name: 'قاعة الياسمين',
    description: 'قاعة أفراح واسعة في اللاذقية مع خدمات طعام وتصوير وديكور.',
    location: 'اللاذقية، الكورنيش الغربي',
    capacity: 350,
    basePrice: 25000000,
    contactPhone: '+963 944 200 001',
    eventTimes: [
      { id: '21000000-0000-4000-8000-000000000001', time: '13:00', mealPeriod: 'LUNCH' },
      { id: '21000000-0000-4000-8000-000000000002', time: '19:00', mealPeriod: 'DINNER' },
    ],
    services: [
      { id: '22000000-0000-4000-8000-000000000001', name: 'تصوير فوتوغرافي', type: 'PHOTOGRAPHY', price: 2500000 },
      { id: '22000000-0000-4000-8000-000000000002', name: 'ديكور وردي', type: 'DECOR', price: 3000000 },
      { id: '22000000-0000-4000-8000-000000000003', name: 'وجبة غداء', type: 'LUNCH', price: 4500000 },
      { id: '22000000-0000-4000-8000-000000000004', name: 'وجبة عشاء', type: 'DINNER', price: 6000000 },
    ],
  },
  {
    id: '20000000-0000-4000-8000-000000000002',
    ownerId: ownerOneId,
    name: 'قاعة البحر',
    description: 'قاعة أنيقة قريبة من البحر ومناسبة للاحتفالات العائلية.',
    location: 'اللاذقية، المشروع السابع',
    capacity: 220,
    basePrice: 18000000,
    contactPhone: '+963 944 200 001',
    eventTimes: [
      { id: '21000000-0000-4000-8000-000000000003', time: '18:00', mealPeriod: 'NONE' },
      { id: '21000000-0000-4000-8000-000000000004', time: '20:00', mealPeriod: 'DINNER' },
    ],
    services: [
      { id: '22000000-0000-4000-8000-000000000005', name: 'تصوير فوتوغرافي', type: 'PHOTOGRAPHY', price: 1800000 },
      { id: '22000000-0000-4000-8000-000000000006', name: 'تنسيق الزهور', type: 'DECOR', price: 2200000 },
      { id: '22000000-0000-4000-8000-000000000007', name: 'وجبة عشاء', type: 'DINNER', price: 5200000 },
    ],
  },
  {
    id: '20000000-0000-4000-8000-000000000003',
    ownerId: ownerTwoId,
    name: 'قاعة الندى',
    description: 'قاعة عائلية مريحة مع خيارات غداء وعشاء وخدمات إضافية.',
    location: 'اللاذقية، شارع الجمهورية',
    capacity: 280,
    basePrice: 21000000,
    contactPhone: '+963 944 200 002',
    eventTimes: [
      { id: '21000000-0000-4000-8000-000000000005', time: '12:30', mealPeriod: 'LUNCH' },
      { id: '21000000-0000-4000-8000-000000000006', time: '19:30', mealPeriod: 'DINNER' },
    ],
    services: [
      { id: '22000000-0000-4000-8000-000000000008', name: 'تصوير المناسبة', type: 'PHOTOGRAPHY', price: 2300000 },
      { id: '22000000-0000-4000-8000-000000000009', name: 'ديكور مخصص', type: 'DECOR', price: 2800000 },
      { id: '22000000-0000-4000-8000-000000000010', name: 'وجبة غداء', type: 'LUNCH', price: 4000000 },
      { id: '22000000-0000-4000-8000-000000000011', name: 'وجبة عشاء', type: 'DINNER', price: 5500000 },
    ],
  },
];

class SeedError extends Error {}

function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.length === 0) {
    throw new SeedError(`${name} must be configured.`);
  }
  return value;
}

function validateLocalDatabase(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new SeedError('Local fixtures cannot be seeded in production.');
  }

  const expectedPort = Number(process.env.FARAH_DB_PORT ?? '5433');
  if (!Number.isInteger(expectedPort) || expectedPort < 1 || expectedPort > 65535) {
    throw new SeedError('FARAH_DB_PORT must be a valid TCP port.');
  }

  const databaseUrl = required('DATABASE_URL');
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new SeedError('DATABASE_URL must point to the local Farah PostgreSQL database.');
  }
  const localHosts = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);
  const host = parsed.hostname.toLowerCase();
  if (
    !['postgres:', 'postgresql:'].includes(parsed.protocol) ||
    !localHosts.has(host) ||
    decodeURIComponent(parsed.username) !== 'farah' ||
    parsed.port !== String(expectedPort) ||
    parsed.pathname.replace(/^\//, '') !== 'farah' ||
    parsed.hash !== '' ||
    databaseUrl.includes('#')
  ) {
    throw new SeedError(
      'DATABASE_URL must use local PostgreSQL, the configured FARAH_DB_PORT, and database farah.',
    );
  }
  const queryOptions = [...parsed.searchParams.entries()];
  if (
    queryOptions.length > 1 ||
    queryOptions.some(([key, value]) => key !== 'schema' || value !== 'public')
  ) {
    throw new SeedError('DATABASE_URL contains unsupported options for local fixture seeding.');
  }

  const password = required('FARAH_FIXTURE_PASSWORD');
  if (password.length < 12 || password.length > 128) {
    throw new SeedError('FARAH_FIXTURE_PASSWORD must contain 12 to 128 characters.');
  }
}

function localFutureDates(): Date[] {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Damascus',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const base = new Date(0);
  base.setUTCHours(0, 0, 0, 0);
  base.setUTCFullYear(Number(values.year), Number(values.month) - 1, Number(values.day));
  return [1, 3, 7, 14, 21, 28].map((offset) => {
    const date = new Date(base);
    date.setUTCDate(date.getUTCDate() + offset);
    return date;
  });
}

function collision(message: string): never {
  throw new SeedError(`Local fixture identity collision: ${message}`);
}

async function ensureAccount(
  tx: SeedTransaction,
  fixture: FixtureAccount,
  password: string,
): Promise<void> {
  const byId = await tx.account.findUnique({ where: { id: fixture.id } });
  const byEmail = await tx.account.findFirst({
    where: { email: { equals: fixture.email, mode: 'insensitive' } },
  });
  if (byId || byEmail) {
    if (byId?.id !== fixture.id || byId.email.toLowerCase() !== fixture.email.toLowerCase()) {
      collision(fixture.email);
    }
    if (byEmail?.id !== fixture.id) collision(fixture.email);
    return;
  }

  await tx.account.create({
    data: {
      id: fixture.id,
      email: fixture.email,
      name: fixture.name,
      phone: fixture.phone,
      role: fixture.role,
      status: 'ACTIVE',
      passwordHash: await hashPassword(password),
    },
  });
}

async function ensureHall(tx: SeedTransaction, fixture: FixtureHall): Promise<void> {
  const existing = await tx.hall.findUnique({ where: { id: fixture.id } });
  const isNewHall = !existing;
  if (existing) {
    if (existing.ownerId !== fixture.ownerId) collision(fixture.id);
  } else {
    await tx.hall.create({
      data: {
        id: fixture.id,
        ownerId: fixture.ownerId,
        name: fixture.name,
        description: fixture.description,
        location: fixture.location,
        capacity: fixture.capacity,
        basePrice: fixture.basePrice,
        contactPhone: fixture.contactPhone,
        status: 'PUBLISHED',
      },
    });
  }

  if (isNewHall) {
    for (const eventTime of fixture.eventTimes) {
      const byId = await tx.hallEventTime.findUnique({ where: { id: eventTime.id } });
      if (byId) {
        if (byId.hallId !== fixture.id) collision(eventTime.id);
        continue;
      }
      await tx.hallEventTime.create({
        data: { ...eventTime, hallId: fixture.id },
      });
    }

    for (const service of fixture.services) {
      const existingService = await tx.hallService.findUnique({ where: { id: service.id } });
      if (existingService) {
        if (existingService.hallId !== fixture.id) collision(service.id);
        continue;
      }
      await tx.hallService.create({ data: { ...service, hallId: fixture.id } });
    }
  }

  await tx.hallAvailability.createMany({
    data: localFutureDates().map((date) => ({ hallId: fixture.id, date, available: true })),
    skipDuplicates: true,
  });
}

async function ensurePendingApplication(tx: SeedTransaction): Promise<void> {
  const applicationId = '30000000-0000-4000-8000-000000000001';
  const byId = await tx.hallOwnerApplication.findUnique({ where: { id: applicationId } });
  if (byId) {
    if (byId.applicantId !== applicantId) collision(applicationId);
    return;
  }
  const byApplicant = await tx.hallOwnerApplication.findUnique({
    where: { applicantId },
  });
  if (byApplicant) return;
  await tx.hallOwnerApplication.create({
    data: {
      id: applicationId,
      applicantId,
      hallName: 'قاعة الأمل',
      location: 'اللاذقية، شارع بغداد',
      contactPhone: '+963 944 300 001',
      status: 'PENDING',
    },
  });
}

async function main(): Promise<void> {
  validateLocalDatabase();
  const password = required('FARAH_FIXTURE_PASSWORD');
  const database = new PrismaService();
  try {
    await database.client.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(920221)`;
        for (const account of fixtureAccounts) {
          await ensureAccount(tx, account, password);
        }
        for (const hall of halls) {
          await ensureHall(tx, hall);
        }
        await ensurePendingApplication(tx);
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
    console.log('Local Farah fixture seed completed. Existing rows were preserved.');
    console.log(`Fixture accounts: ${fixtureAccounts.map(({ email }) => email).join(', ')}`);
  } finally {
    await database.onModuleDestroy();
  }
}

main().catch((error: unknown) => {
  console.error(
    error instanceof SeedError ? error.message : 'Local fixture seeding failed.',
  );
  process.exitCode = 1;
});
