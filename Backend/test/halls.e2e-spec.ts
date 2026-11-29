import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request = require('supertest');
import { AppModule } from '../src/app.module';
import { JwtTokenService } from '../src/auth/jwt-token.service';
import { hashPassword } from '../src/auth/password';
import { PrismaService } from '../src/database/prisma.service';

const databaseUrl = process.env.FARAH_TEST_DATABASE_URL;
const describeWithDatabase = databaseUrl ? describe : describe.skip;

describeWithDatabase('hall directory and owner management API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtTokenService: JwtTokenService;
  const createdEmails = new Set<string>();

  function uniqueEmail(): string {
    const email = `farah-hall-${randomUUID()}@example.test`;
    createdEmails.add(email);
    return email;
  }

  async function createAccount(role: 'CUSTOMER' | 'HALL_OWNER' | 'SITE_OWNER') {
    const email = uniqueEmail();
    const account = await prisma.client.account.create({
      data: {
        email,
        name: `Test ${role}`,
        phone: '+963 944 123 456',
        passwordHash: await hashPassword('hall-owner-test-password-123'),
        role,
      },
    });
    return { account, token: await jwtTokenService.sign(account.id) };
  }

  function hallBody(name: string, eventTimes?: Array<{ time: string; mealPeriod: string }>) {
    return {
      name,
      description: 'A spacious wedding hall near the coast.',
      location: 'Latakia',
      capacity: 300,
      basePrice: 25_000_000,
      contactPhone: '+963 944 777 222',
      ...(eventTimes !== undefined ? { eventTimes } : {}),
    };
  }

  function monthAfterDays(days: number): { date: string; month: string } {
    const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    return { date, month: date.slice(0, 7) };
  }

  function dateBeforeDays(days: number): string {
    return new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
  }

  beforeAll(async () => {
    jest.setTimeout(30_000);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);
    jwtTokenService = app.get(JwtTokenService);
  });

  afterAll(async () => {
    try {
      if (prisma && createdEmails.size > 0) {
        const fixtureAccounts = await prisma.client.account.findMany({
          where: { email: { in: [...createdEmails] } },
          select: { id: true },
        });
        const ownerIds = fixtureAccounts.map(({ id }) => id);
        if (ownerIds.length > 0) {
          await prisma.client.hall.deleteMany({
            where: { ownerId: { in: ownerIds } },
          });
        }
        await prisma.client.account.deleteMany({
          where: { email: { in: [...createdEmails] } },
        });
      }
    } finally {
      await app?.close();
    }
  });

  it('keeps new halls in draft and requires at least one event time to publish', async () => {
    const owner = await createAccount('HALL_OWNER');
    const directPublish = await request(app.getHttpServer())
      .post('/api/owner/halls')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ ...hallBody('Never Published'), status: 'PUBLISHED' });
    expect(directPublish.status).toBe(400);

    const draft = await request(app.getHttpServer())
      .post('/api/owner/halls')
      .set('Authorization', `Bearer ${owner.token}`)
      .send(hallBody('North Garden'));

    expect(draft.status).toBe(201);
    expect(draft.body).toMatchObject({
      ownerId: owner.account.id,
      status: 'DRAFT',
      eventTimes: [],
      services: [],
    });
    expect(
      (
        await request(app.getHttpServer()).get(`/api/halls/${draft.body.id}`)
      ).status,
    ).toBe(404);

    const publishWithoutTimes = await request(app.getHttpServer())
      .patch(`/api/owner/halls/${draft.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ status: 'PUBLISHED' });
    expect(publishWithoutTimes.status).toBe(400);

    const overLimitPrice = await request(app.getHttpServer())
      .patch(`/api/owner/halls/${draft.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ basePrice: 100_000_001 });
    expect(overLimitPrice.status).toBe(400);

    const invalidPhotoScheme = await request(app.getHttpServer())
      .patch(`/api/owner/halls/${draft.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ photoUrls: ['ftp://example.com/hall.jpg'] });
    expect(invalidPhotoScheme.status).toBe(400);
  });

  it('scopes hall management and lets the site owner view any hall without reassigning it', async () => {
    const owner = await createAccount('HALL_OWNER');
    const otherOwner = await createAccount('HALL_OWNER');
    const siteOwner = await createAccount('SITE_OWNER');
    const customer = await createAccount('CUSTOMER');
    const created = await request(app.getHttpServer())
      .post('/api/owner/halls')
      .set('Authorization', `Bearer ${owner.token}`)
      .send(
        hallBody('Cedar Ballroom', [
          { time: '17:00', mealPeriod: 'LUNCH' },
        ]),
      );
    expect(created.status).toBe(201);

    const otherHallList = await request(app.getHttpServer())
      .get('/api/owner/halls')
      .set('Authorization', `Bearer ${otherOwner.token}`);
    expect(otherHallList.body).toEqual([]);

    const siteHallList = await request(app.getHttpServer())
      .get('/api/owner/halls')
      .set('Authorization', `Bearer ${siteOwner.token}`);
    expect(siteHallList.body.some((hall: { id: string }) => hall.id === created.body.id)).toBe(true);

    const customerHallList = await request(app.getHttpServer())
      .get('/api/owner/halls')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(customerHallList.status).toBe(403);

    const outOfScope = await request(app.getHttpServer())
      .get(`/api/owner/halls/${created.body.id}`)
      .set('Authorization', `Bearer ${otherOwner.token}`);
    expect(outOfScope.status).toBe(404);

    const siteHall = await request(app.getHttpServer())
      .get(`/api/owner/halls/${created.body.id}`)
      .set('Authorization', `Bearer ${siteOwner.token}`);
    expect(siteHall.status).toBe(200);
    expect(siteHall.body.ownerId).toBe(owner.account.id);

    const editedBySite = await request(app.getHttpServer())
      .patch(`/api/owner/halls/${created.body.id}`)
      .set('Authorization', `Bearer ${siteOwner.token}`)
      .send({ description: 'Updated by the site owner.' });
    expect(editedBySite.status).toBe(200);
    expect(editedBySite.body.ownerId).toBe(owner.account.id);
    expect(editedBySite.body.description).toBe('Updated by the site owner.');

    const changedOwner = await request(app.getHttpServer())
      .patch(`/api/owner/halls/${created.body.id}`)
      .set('Authorization', `Bearer ${siteOwner.token}`)
      .send({ ownerId: siteOwner.account.id });
    expect(changedOwner.status).toBe(400);
  });

  it('publishes event times and filters inactive services from the public hall', async () => {
    const owner = await createAccount('HALL_OWNER');
    const created = await request(app.getHttpServer())
      .post('/api/owner/halls')
      .set('Authorization', `Bearer ${owner.token}`)
      .send(hallBody('Coastal Rose Hall', [{ time: '18:30', mealPeriod: 'DINNER' }]));
    expect(created.status).toBe(201);

    const published = await request(app.getHttpServer())
      .patch(`/api/owner/halls/${created.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        status: 'PUBLISHED',
        eventTimes: [
          { time: '19:00', mealPeriod: 'DINNER' },
          { time: '12:00', mealPeriod: 'LUNCH' },
        ],
      });
    expect(published.status).toBe(200);
    expect(published.body.eventTimes).toEqual([
      { time: '12:00', mealPeriod: 'LUNCH' },
      { time: '19:00', mealPeriod: 'DINNER' },
    ]);

    const photography = await request(app.getHttpServer())
      .post(`/api/owner/halls/${created.body.id}/services`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Photography', type: 'PHOTOGRAPHY', price: 2_500_000 });
    expect(photography.status).toBe(201);
    expect(photography.body.active).toBe(true);

    const decor = await request(app.getHttpServer())
      .post(`/api/owner/halls/${created.body.id}/services`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        name: 'Décor',
        type: 'DECOR',
        price: 4_000_000,
        active: false,
      });
    expect(decor.status).toBe(201);

    const managed = await request(app.getHttpServer())
      .get(`/api/owner/halls/${created.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(managed.body.services).toHaveLength(2);

    const directory = await request(app.getHttpServer())
      .get('/api/halls?q=coastal rose');
    expect(directory.status).toBe(200);
    expect(directory.body).toHaveLength(1);
    expect(directory.body[0].ownerId).toBeUndefined();
    expect(directory.body[0].services).toEqual([
      expect.objectContaining({ id: photography.body.id, active: true }),
    ]);

    const publicHall = await request(app.getHttpServer())
      .get(`/api/halls/${created.body.id}`);
    expect(publicHall.status).toBe(200);
    expect(publicHall.body.eventTimes).toEqual(published.body.eventTimes);

    const activated = await request(app.getHttpServer())
      .patch(`/api/owner/halls/${created.body.id}/services/${decor.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ price: 0, active: true });
    expect(activated.status).toBe(200);
    expect(activated.body.price).toBe(0);

    const updatedPublicHall = await request(app.getHttpServer())
      .get(`/api/halls/${created.body.id}`);
    expect(updatedPublicHall.body.services).toHaveLength(2);
  });

  it('keeps whole-day dates closed until explicitly opened and rejects invalid or past dates', async () => {
    const owner = await createAccount('HALL_OWNER');
    const created = await request(app.getHttpServer())
      .post('/api/owner/halls')
      .set('Authorization', `Bearer ${owner.token}`)
      .send(hallBody('Availability Hall', [{ time: '17:30', mealPeriod: 'DINNER' }]));
    expect(created.status).toBe(201);
    await request(app.getHttpServer())
      .patch(`/api/owner/halls/${created.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ status: 'PUBLISHED' })
      .expect(200);

    const target = monthAfterDays(60);
    const defaultCalendar = await request(app.getHttpServer())
      .get(`/api/owner/halls/${created.body.id}/availability?month=${target.month}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(defaultCalendar.status).toBe(200);
    expect(defaultCalendar.body.find((day: { date: string }) => day.date === target.date).status).toBe('BLOCKED');

    const opened = await request(app.getHttpServer())
      .put(`/api/owner/halls/${created.body.id}/availability/${target.date}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ available: true });
    expect(opened.status).toBe(200);
    expect(opened.body).toEqual({ date: target.date, status: 'AVAILABLE' });

    const publicCalendar = await request(app.getHttpServer())
      .get(`/api/halls/${created.body.id}/availability?month=${target.month}`);
    expect(publicCalendar.body.find((day: { date: string }) => day.date === target.date).status).toBe('AVAILABLE');

    const blocked = await request(app.getHttpServer())
      .put(`/api/owner/halls/${created.body.id}/availability/${target.date}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ available: false });
    expect(blocked.body.status).toBe('BLOCKED');

    const invalidDate = await request(app.getHttpServer())
      .put(`/api/owner/halls/${created.body.id}/availability/2027-02-29`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ available: true });
    expect(invalidDate.status).toBe(400);

    const invalidMonth = await request(app.getHttpServer())
      .get(`/api/owner/halls/${created.body.id}/availability?month=0000-01`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(invalidMonth.status).toBe(400);

    const pastDate = await request(app.getHttpServer())
      .put(`/api/owner/halls/${created.body.id}/availability/${dateBeforeDays(2)}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ available: true });
    expect(pastDate.status).toBe(400);
  });
});
