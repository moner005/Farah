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

describeWithDatabase('hall-owner applications and site administration API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtTokenService: JwtTokenService;
  const createdEmails = new Set<string>();

  function uniqueEmail(): string {
    const email = `farah-admin-${randomUUID()}@example.test`;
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
        passwordHash: await hashPassword('admin-test-password-123'),
        role,
      },
    });
    return {
      account,
      token: await jwtTokenService.sign(account.id),
    };
  }

  async function submitApplication(token: string, hallName = 'Orchid Hall') {
    return request(app.getHttpServer())
      .post('/api/hall-owner/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        hallName,
        location: 'Latakia',
        contactPhone: '+963 944 555 111',
      });
  }

  async function review(
    token: string,
    id: string,
    body: { decision: 'APPROVED' | 'REJECTED'; reason?: string },
  ) {
    return request(app.getHttpServer())
      .patch(`/api/site/applications/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  }

  beforeAll(async () => {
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
    if (prisma && createdEmails.size > 0) {
      await prisma.client.account.deleteMany({
        where: { email: { in: [...createdEmails] } },
      });
    }
    await app?.close();
  });

  it('restricts application routes by role and returns the current application', async () => {
    const customer = await createAccount('CUSTOMER');
    const hallOwner = await createAccount('HALL_OWNER');
    const siteOwner = await createAccount('SITE_OWNER');

    expect((await submitApplication(customer.token)).status).toBe(201);
    expect((await submitApplication(hallOwner.token)).status).toBe(403);
    expect(
      (
        await request(app.getHttpServer())
          .post('/api/hall-owner/applications')
          .send({ hallName: 'Private Hall', location: 'Latakia', contactPhone: '+963 944 555 222' })
      ).status,
    ).toBe(401);

    const ownApplication = await request(app.getHttpServer())
      .get('/api/hall-owner/applications/me')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(ownApplication.status).toBe(200);
    expect(ownApplication.body.application).toMatchObject({
      accountId: customer.account.id,
      hallName: 'Orchid Hall',
      location: 'Latakia',
      status: 'PENDING',
      reason: null,
      reviewedAt: null,
    });

    const ownerApplication = await request(app.getHttpServer())
      .get('/api/hall-owner/applications/me')
      .set('Authorization', `Bearer ${hallOwner.token}`);
    expect(ownerApplication.body).toEqual({ application: null });

    const forbiddenList = await request(app.getHttpServer())
      .get('/api/site/applications')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(forbiddenList.status).toBe(403);

    const pendingList = await request(app.getHttpServer())
      .get('/api/site/applications?status=PENDING')
      .set('Authorization', `Bearer ${siteOwner.token}`);
    expect(pendingList.status).toBe(200);
    expect(pendingList.body.some((application: { id: string }) => application.id === ownApplication.body.application.id)).toBe(true);
  });

  it('rejects duplicate applications and records rejections without promoting the customer', async () => {
    const customer = await createAccount('CUSTOMER');
    const siteOwner = await createAccount('SITE_OWNER');
    const created = await submitApplication(customer.token);
    expect(created.status).toBe(201);
    expect((await submitApplication(customer.token)).status).toBe(409);

    expect(
      (await review(siteOwner.token, created.body.id, { decision: 'REJECTED' })).status,
    ).toBe(400);
    expect(
      (
        await review(siteOwner.token, created.body.id, {
          decision: 'REJECTED',
          reason: '   ',
        })
      ).status,
    ).toBe(400);

    const rejection = await review(siteOwner.token, created.body.id, {
      decision: 'REJECTED',
      reason: '  Please provide the venue registration.  ',
    });
    expect(rejection.status).toBe(200);
    expect(rejection.body).toMatchObject({
      status: 'REJECTED',
      reason: 'Please provide the venue registration.',
    });
    expect(
      (
        await review(siteOwner.token, created.body.id, {
          decision: 'REJECTED',
          reason: 'Please provide the venue registration.',
        })
      ).body,
    ).toEqual(rejection.body);
    expect(
      (
        await review(siteOwner.token, created.body.id, {
          decision: 'REJECTED',
          reason: 'A different reason',
        })
      ).status,
    ).toBe(409);
    expect(
      (await review(siteOwner.token, created.body.id, { decision: 'APPROVED' })).status,
    ).toBe(409);

    const account = await prisma.client.account.findUnique({
      where: { id: customer.account.id },
    });
    expect(account?.role).toBe('CUSTOMER');
  });

  it('approves an application atomically and reloads the promoted role for the current token', async () => {
    const customer = await createAccount('CUSTOMER');
    const siteOwner = await createAccount('SITE_OWNER');
    const created = await submitApplication(customer.token, 'Cedar Hall');

    const approval = await review(siteOwner.token, created.body.id, {
      decision: 'APPROVED',
    });
    expect(approval.status).toBe(200);
    expect(approval.body).toMatchObject({ status: 'APPROVED', reason: null });

    const currentAccount = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(currentAccount.status).toBe(200);
    expect(currentAccount.body.role).toBe('HALL_OWNER');

    const currentApplication = await request(app.getHttpServer())
      .get('/api/hall-owner/applications/me')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(currentApplication.body.application.status).toBe('APPROVED');

    expect(
      (
        await review(siteOwner.token, created.body.id, { decision: 'APPROVED' })
      ).body,
    ).toEqual(approval.body);
    expect(
      (await review(siteOwner.token, created.body.id, {
        decision: 'REJECTED',
        reason: 'Conflicting outcome',
      })).status,
    ).toBe(409);
  });

  it('serializes competing review decisions and commits promotion only for approval', async () => {
    const customer = await createAccount('CUSTOMER');
    const siteOwner = await createAccount('SITE_OWNER');
    const created = await submitApplication(customer.token, 'Willow Hall');

    const [approval, rejection] = await Promise.all([
      review(siteOwner.token, created.body.id, { decision: 'APPROVED' }),
      review(siteOwner.token, created.body.id, {
        decision: 'REJECTED',
        reason: 'Documents are missing.',
      }),
    ]);
    expect([approval.status, rejection.status].sort()).toEqual([200, 409]);

    const saved = await prisma.client.hallOwnerApplication.findUnique({
      where: { id: created.body.id },
    });
    const applicant = await prisma.client.account.findUnique({
      where: { id: customer.account.id },
    });
    if (saved?.status === 'APPROVED') {
      expect(applicant?.role).toBe('HALL_OWNER');
      expect(saved.reason).toBeNull();
    } else {
      expect(saved?.status).toBe('REJECTED');
      expect(applicant?.role).toBe('CUSTOMER');
      expect(saved?.reason).toBe('Documents are missing.');
    }
  });

  it('filters safe account records and protects status changes and role fields', async () => {
    const customer = await createAccount('CUSTOMER');
    const siteOwner = await createAccount('SITE_OWNER');

    const forbiddenList = await request(app.getHttpServer())
      .get('/api/site/accounts')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(forbiddenList.status).toBe(403);

    const accounts = await request(app.getHttpServer())
      .get('/api/site/accounts?role=CUSTOMER&status=ACTIVE')
      .set('Authorization', `Bearer ${siteOwner.token}`);
    expect(accounts.status).toBe(200);
    expect(accounts.body.some((account: { id: string }) => account.id === customer.account.id)).toBe(true);
    expect(accounts.body.every((account: Record<string, unknown>) => !('passwordHash' in account))).toBe(true);

    expect(
      (
        await request(app.getHttpServer())
          .patch(`/api/site/accounts/${customer.account.id}`)
          .set('Authorization', `Bearer ${siteOwner.token}`)
          .send({ role: 'SITE_OWNER' })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app.getHttpServer())
          .patch(`/api/site/accounts/${siteOwner.account.id.toUpperCase()}`)
          .set('Authorization', `Bearer ${siteOwner.token}`)
          .send({ status: 'SUSPENDED' })
      ).status,
    ).toBe(400);

    const updated = await request(app.getHttpServer())
      .patch(`/api/site/accounts/${customer.account.id}`)
      .set('Authorization', `Bearer ${siteOwner.token}`)
      .send({ name: 'Customer Updated', phone: '+963 944 888 111' });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      id: customer.account.id,
      name: 'Customer Updated',
      phone: '+963 944 888 111',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    });
    expect(updated.body.passwordHash).toBeUndefined();

    const suspended = await request(app.getHttpServer())
      .patch(`/api/site/accounts/${customer.account.id}`)
      .set('Authorization', `Bearer ${siteOwner.token}`)
      .send({ status: 'SUSPENDED' });
    expect(suspended.body.status).toBe('SUSPENDED');

    const oldToken = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(oldToken.status).toBe(401);
  });
});
