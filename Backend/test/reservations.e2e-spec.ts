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

describeWithDatabase('reservation checkout and reports API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtTokenService;
  const createdEmails = new Set<string>();
  const originalSimulation = process.env.SHAM_CASH_SIMULATION;

  function futureDate(days: number): { date: string; month: string; utc: Date } {
    const utc = new Date();
    utc.setUTCHours(0, 0, 0, 0);
    utc.setUTCDate(utc.getUTCDate() + days);
    const date = utc.toISOString().slice(0, 10);
    return { date, month: date.slice(0, 7), utc };
  }

  async function createAccount(role: 'CUSTOMER' | 'HALL_OWNER' | 'SITE_OWNER') {
    const email = `farah-reservation-${randomUUID()}@example.test`;
    createdEmails.add(email);
    const account = await prisma.client.account.create({
      data: {
        email,
        name: `Reservation ${role}`,
        phone: '+963 944 123 456',
        passwordHash: await hashPassword('reservation-test-password-123'),
        role,
      },
    });
    return { account, token: await jwt.sign(account.id) };
  }

  async function createFixture(dateTexts: string[] = []) {
    const owner = await createAccount('HALL_OWNER');
    const site = await createAccount('SITE_OWNER');
    const customer = await createAccount('CUSTOMER');
    const otherCustomer = await createAccount('CUSTOMER');
    const hall = await prisma.client.hall.create({
      data: {
        ownerId: owner.account.id,
        name: `Reservation Hall ${randomUUID().slice(0, 8)}`,
        description: 'Fixture hall for reservation tests.',
        location: 'Latakia',
        capacity: 250,
        basePrice: 1001,
        contactPhone: '+963 944 123 456',
        status: 'PUBLISHED',
        eventTimes: {
          create: [
            { time: '19:00', mealPeriod: 'DINNER' },
            { time: '18:00', mealPeriod: 'NONE' },
          ],
        },
        services: {
          create: [
            { name: 'Décor', type: 'DECOR', price: 500, active: true },
            { name: 'Dinner', type: 'DINNER', price: 101, active: true },
            { name: 'Inactive photo', type: 'PHOTOGRAPHY', price: 200, active: false },
          ],
        },
      },
      include: { services: true },
    });
    for (const dateText of dateTexts) {
      await prisma.client.hallAvailability.create({
        data: {
          hallId: hall.id,
          date: new Date(`${dateText}T00:00:00.000Z`),
          available: true,
        },
      });
    }
    return {
      owner,
      site,
      customer,
      otherCustomer,
      hall,
      decor: hall.services.find((service) => service.type === 'DECOR')!,
      dinner: hall.services.find((service) => service.type === 'DINNER')!,
    };
  }

  function selection(
    fixture: Awaited<ReturnType<typeof createFixture>>,
    eventDate: string,
    serviceIds: string[] = [],
    eventTime = '18:00',
  ) {
    return { hallId: fixture.hall.id, eventDate, eventTime, serviceIds };
  }

  async function quote(token: string, body: object) {
    return request(app.getHttpServer())
      .post('/api/reservations/quote')
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  }

  async function checkout(token: string, key: string, body: object) {
    return request(app.getHttpServer())
      .post('/api/reservations/checkout')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', key)
      .send(body);
  }

  beforeAll(async () => {
    jest.setTimeout(45_000);
    process.env.SHAM_CASH_SIMULATION = 'true';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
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
    jwt = app.get(JwtTokenService);
  });

  afterAll(async () => {
    try {
      if (prisma && createdEmails.size > 0) {
        const accounts = await prisma.client.account.findMany({
          where: { email: { in: [...createdEmails] } },
          select: { id: true, role: true },
        });
        const accountIds = accounts.map(({ id }) => id);
        const ownerIds = accounts
          .filter(({ role }) => role === 'HALL_OWNER')
          .map(({ id }) => id);
        const halls = await prisma.client.hall.findMany({
          where: { ownerId: { in: ownerIds } },
          select: { id: true },
        });
        const hallIds = halls.map(({ id }) => id);
        if (hallIds.length || accountIds.length) {
          await prisma.client.hallReservation.deleteMany({
            where: {
              OR: [
                ...(hallIds.length ? [{ hallId: { in: hallIds } }] : []),
                ...(accountIds.length ? [{ customerId: { in: accountIds } }] : []),
              ],
            },
          });
        }
        if (ownerIds.length) {
          await prisma.client.hall.deleteMany({ where: { ownerId: { in: ownerIds } } });
        }
        await prisma.client.account.deleteMany({
          where: { email: { in: [...createdEmails] } },
        });
      }
    } finally {
      if (originalSimulation === undefined) delete process.env.SHAM_CASH_SIMULATION;
      else process.env.SHAM_CASH_SIMULATION = originalSimulation;
      await app?.close();
    }
  });

  it('prices whole SYP, enforces event meal eligibility, and does not persist failed or cancelled outcomes', async () => {
    const target = futureDate(80);
    const fixture = await createFixture([target.date]);
    const selected = selection(fixture, target.date, [fixture.dinner.id, fixture.decor.id], '19:00');
    const priced = await quote(fixture.customer.token, selected);

    expect(priced.status).toBe(200);
    expect(priced.body).toMatchObject({
      basePrice: 1001,
      totalPrice: 1602,
      depositAmount: 321,
      remainingBalance: 1281,
    });
    expect(priced.body.services.map((service: { id: string }) => service.id)).toEqual(
      [fixture.decor.id, fixture.dinner.id].sort(),
    );

    const invalidMeal = await quote(
      fixture.customer.token,
      selection(fixture, target.date, [fixture.dinner.id], '18:00'),
    );
    expect(invalidMeal.status).toBe(409);
    const inactive = await quote(
      fixture.customer.token,
      selection(fixture, target.date, [fixture.hall.services[2].id], '19:00'),
    );
    expect(inactive.status).toBe(409);

    const before = await prisma.client.hallReservation.count({ where: { hallId: fixture.hall.id } });
    const paymentsBefore = await prisma.client.reservationPayment.count({
      where: { reservation: { hallId: fixture.hall.id } },
    });
    for (const outcome of ['FAILED', 'CANCELLED'] as const) {
      const response = await checkout(fixture.customer.token, `${outcome}-${randomUUID()}`, {
        ...selected,
        quoteVersion: priced.body.quoteVersion,
        outcome,
      });
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ paymentStatus: outcome, reservation: null });
    }
    expect(await prisma.client.hallReservation.count({ where: { hallId: fixture.hall.id } })).toBe(before);
    expect(await prisma.client.reservationPayment.count({
      where: { reservation: { hallId: fixture.hall.id } },
    })).toBe(paymentsBefore);
  });

  it('rejects stale quotes, replays committed idempotent success, and overlays booked dates', async () => {
    const target = futureDate(82);
    const fixture = await createFixture([target.date]);
    const selected = selection(fixture, target.date, [fixture.decor.id]);
    const oldQuote = await quote(fixture.customer.token, selected);
    expect(oldQuote.status).toBe(200);

    const repriced = await request(app.getHttpServer())
      .patch(`/api/owner/halls/${fixture.hall.id}/services/${fixture.decor.id}`)
      .set('Authorization', `Bearer ${fixture.owner.token}`)
      .send({ price: 700 });
    expect(repriced.status).toBe(200);
    const stale = await checkout(fixture.customer.token, `stale-${randomUUID()}`, {
      ...selected,
      quoteVersion: oldQuote.body.quoteVersion,
      outcome: 'SUCCEEDED',
    });
    expect(stale.status).toBe(409);

    const currentQuote = await quote(fixture.customer.token, selected);
    const key = `replay-${randomUUID()}`;
    const payload = { ...selected, quoteVersion: currentQuote.body.quoteVersion, outcome: 'SUCCEEDED' };
    const committed = await checkout(fixture.customer.token, key, payload);
    expect(committed.status).toBe(200);
    expect(committed.body.reservation).toMatchObject({
      customerName: fixture.customer.account.name,
      customerPhone: fixture.customer.account.phone,
      depositAmount: 341,
      totalPrice: 1701,
    });

    const listingChanged = await request(app.getHttpServer())
      .patch(`/api/owner/halls/${fixture.hall.id}`)
      .set('Authorization', `Bearer ${fixture.owner.token}`)
      .send({ basePrice: 3_000, status: 'DRAFT' });
    expect(listingChanged.status).toBe(200);

    process.env.SHAM_CASH_SIMULATION = 'false';
    const replay = await checkout(fixture.customer.token, key, payload);
    expect(replay.status).toBe(200);
    expect(replay.body).toEqual(committed.body);
    const conflict = await checkout(fixture.customer.token, key, {
      ...payload,
      hallId: randomUUID(),
    });
    expect(conflict.status).toBe(409);
    process.env.SHAM_CASH_SIMULATION = 'true';

    const calendar = await request(app.getHttpServer())
      .get(`/api/owner/halls/${fixture.hall.id}/availability?month=${target.month}`)
      .set('Authorization', `Bearer ${fixture.owner.token}`);
    expect(calendar.body.find((day: { date: string }) => day.date === target.date).status).toBe('BOOKED');
    for (const available of [true, false]) {
      const edit = await request(app.getHttpServer())
        .put(`/api/owner/halls/${fixture.hall.id}/availability/${target.date}`)
        .set('Authorization', `Bearer ${fixture.owner.token}`)
        .send({ available });
      expect(edit.status).toBe(409);
    }
    const bookedQuote = await quote(fixture.customer.token, selected);
    expect(bookedQuote.status).toBe(409);
  });

  it('serializes concurrent same-key checkouts and rejects competing hall/date claims', async () => {
    const target = futureDate(84);
    const contested = futureDate(86);
    const fixture = await createFixture([target.date, contested.date]);
    const selected = selection(fixture, target.date);
    const quoted = await quote(fixture.customer.token, selected);
    const payload = { ...selected, quoteVersion: quoted.body.quoteVersion, outcome: 'SUCCEEDED' };
    const key = `parallel-${randomUUID()}`;
    const duplicateResults = await Promise.all([
      checkout(fixture.customer.token, key, payload),
      checkout(fixture.customer.token, key, payload),
    ]);
    expect(duplicateResults.map((result) => result.status)).toEqual([200, 200]);
    expect(duplicateResults[0].body.reservation.id).toBe(duplicateResults[1].body.reservation.id);

    const competitionSelection = selection(fixture, contested.date);
    const [firstQuote, secondQuote] = await Promise.all([
      quote(fixture.customer.token, competitionSelection),
      quote(fixture.otherCustomer.token, competitionSelection),
    ]);
    const [firstResult, secondResult] = await Promise.all([
      checkout(fixture.customer.token, `claim-a-${randomUUID()}`, {
        ...competitionSelection,
        quoteVersion: firstQuote.body.quoteVersion,
        outcome: 'SUCCEEDED',
      }),
      checkout(fixture.otherCustomer.token, `claim-b-${randomUUID()}`, {
        ...competitionSelection,
        quoteVersion: secondQuote.body.quoteVersion,
        outcome: 'SUCCEEDED',
      }),
    ]);
    expect([firstResult.status, secondResult.status].sort()).toEqual([200, 409]);
    expect(await prisma.client.hallReservation.count({
      where: { hallId: fixture.hall.id, eventDate: new Date(`${contested.date}T00:00:00.000Z`) },
    })).toBe(1);
  });

  it('scopes customer and owner history, site filters, and reconciles local-month reports', async () => {
    const target = futureDate(88);
    const fixture = await createFixture([target.date]);
    const selected = selection(fixture, target.date, [fixture.decor.id]);
    const quoted = await quote(fixture.customer.token, selected);
    const payment = await checkout(fixture.customer.token, `report-${randomUUID()}`, {
      ...selected,
      quoteVersion: quoted.body.quoteVersion,
      outcome: 'SUCCEEDED',
    });
    expect(payment.status).toBe(200);
    const reservation = payment.body.reservation;

    const targetPaymentDate = new Date(`${target.date}T09:00:00.000Z`);
    await prisma.client.reservationPayment.update({
      where: { reservationId: reservation.id },
      data: { paidAt: targetPaymentDate },
    });
    await prisma.client.hallReservation.update({
      where: { id: reservation.id },
      data: { paidAt: targetPaymentDate },
    });

    expect((await request(app.getHttpServer())
      .get('/api/reservations')
      .set('Authorization', `Bearer ${fixture.customer.token}`)).body).toHaveLength(1);
    expect((await request(app.getHttpServer())
      .get(`/api/reservations/${reservation.id}`)
      .set('Authorization', `Bearer ${fixture.otherCustomer.token}`)).status).toBe(404);

    const ownerRows = await request(app.getHttpServer())
      .get(`/api/owner/halls/${fixture.hall.id}/reservations?month=${target.month}`)
      .set('Authorization', `Bearer ${fixture.owner.token}`);
    expect(ownerRows.status).toBe(200);
    expect(ownerRows.body.map((row: { id: string }) => row.id)).toContain(reservation.id);
    expect((await request(app.getHttpServer())
      .get(`/api/owner/halls/${fixture.hall.id}/reservations`)
      .set('Authorization', `Bearer ${fixture.site.token}`)).status).toBe(200);
    expect((await request(app.getHttpServer())
      .get(`/api/owner/halls/${fixture.hall.id}/reservations`)
      .set('Authorization', `Bearer ${fixture.otherCustomer.token}`)).status).toBe(403);

    const siteRows = await request(app.getHttpServer())
      .get(`/api/site/reservations?hallId=${fixture.hall.id}&ownerId=${fixture.owner.account.id}&month=${target.month}`)
      .set('Authorization', `Bearer ${fixture.site.token}`);
    expect(siteRows.status).toBe(200);
    expect(siteRows.body.map((row: { id: string }) => row.id)).toContain(reservation.id);
    const report = await request(app.getHttpServer())
      .get(`/api/owner/halls/${fixture.hall.id}/reports?month=${target.month}`)
      .set('Authorization', `Bearer ${fixture.owner.token}`);
    expect(report.status).toBe(200);
    expect(report.body).toEqual({
      hallId: fixture.hall.id,
      month: target.month,
      bookingCount: 1,
      depositsCollected: reservation.depositAmount,
      outstandingBalance: reservation.remainingBalance,
    });
  });
});
