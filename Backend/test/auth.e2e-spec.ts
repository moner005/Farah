import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import request = require('supertest');
import { JwtService } from '@nestjs/jwt';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

const databaseUrl = process.env.FARAH_TEST_DATABASE_URL;
const describeWithDatabase = databaseUrl ? describe : describe.skip;

describeWithDatabase('authentication and profile API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtService: JwtService;
  const createdEmails = new Set<string>();

  function uniqueEmail(): string {
    const email = `farah-test-${randomUUID()}@example.test`;
    createdEmails.add(email);
    return email;
  }

  function registrationBody(email: string) {
    return {
      email,
      password: 'correct-horse-battery-42',
      name: 'Test Customer',
      phone: '+963 944 123 456',
    };
  }

  async function register(email: string) {
    return request(app.getHttpServer())
      .post('/api/auth/register')
      .send(registrationBody(email));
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
    jwtService = app.get(JwtService);
  });

  afterAll(async () => {
    if (prisma && createdEmails.size > 0) {
      await prisma.client.account.deleteMany({
        where: { email: { in: [...createdEmails] } },
      });
    }
    await app?.close();
  });

  it('registers and logs in a customer with a canonical email and safe account output', async () => {
    const email = uniqueEmail();
    const result = await register(`  ${email.toUpperCase()}  `);

    expect(result.status).toBe(201);
    expect(result.body).toMatchObject({
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        email,
        name: 'Test Customer',
        phone: '+963 944 123 456',
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
    });
    expect(result.body.user.passwordHash).toBeUndefined();

    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: ` ${email.toUpperCase()} `, password: 'correct-horse-battery-42' });
    expect(login.status).toBe(200);
    expect(login.body.user).toEqual(result.body.user);

    const current = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(current.status).toBe(200);
    expect(current.body).toEqual(result.body.user);
    expect(current.body.passwordHash).toBeUndefined();
  });

  it('rejects a client-supplied role during registration', async () => {
    const result = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ ...registrationBody(uniqueEmail()), role: 'SITE_OWNER' });
    expect(result.status).toBe(400);
  });

  it('rejects canonical duplicates and concurrent registrations create one account', async () => {
    const existingEmail = uniqueEmail();
    expect((await register(existingEmail)).status).toBe(201);
    expect(
      (await register(` ${existingEmail.toUpperCase()} `)).status,
    ).toBe(409);

    const concurrentEmail = uniqueEmail();
    const [first, second] = await Promise.all([
      register(concurrentEmail),
      register(` ${concurrentEmail.toUpperCase()} `),
    ]);
    expect([first.status, second.status].sort()).toEqual([201, 409]);
    expect(
      await prisma.client.account.count({ where: { email: concurrentEmail } }),
    ).toBe(1);
  });

  it('rejects bad credentials and invalid bearer tokens', async () => {
    const email = uniqueEmail();
    await register(email);

    const invalidPassword = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, password: 'incorrect-password-123' });
    expect(invalidPassword.status).toBe(401);

    const invalidToken = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-valid-token');
    expect(invalidToken.status).toBe(401);

    const missingToken = await request(app.getHttpServer()).get('/api/auth/me');
    expect(missingToken.status).toBe(401);

    const secret = process.env.JWT_SECRET!;
    const invalidClaims = await Promise.all([
      jwtService.signAsync(
        {},
        {
          secret,
          algorithm: 'HS256',
          expiresIn: 3600,
          issuer: 'untrusted-issuer',
          audience: 'farah-frontend',
          subject: randomUUID(),
        },
      ),
      jwtService.signAsync(
        {},
        {
          secret,
          algorithm: 'HS256',
          expiresIn: 3600,
          issuer: 'farah-api',
          audience: 'untrusted-audience',
          subject: randomUUID(),
        },
      ),
      jwtService.signAsync(
        {},
        {
          secret,
          algorithm: 'HS256',
          expiresIn: -1,
          issuer: 'farah-api',
          audience: 'farah-frontend',
          subject: randomUUID(),
        },
      ),
      jwtService.signAsync(
        {},
        {
          secret,
          algorithm: 'HS256',
          expiresIn: 3600,
          issuer: 'farah-api',
          audience: 'farah-frontend',
        },
      ),
    ]);
    for (const token of invalidClaims) {
      const rejected = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(rejected.status).toBe(401);
    }
  });

  it('allows only non-empty name and phone profile updates', async () => {
    const registered = await register(uniqueEmail());
    const authorization = `Bearer ${registered.body.accessToken}`;

    const empty = await request(app.getHttpServer())
      .patch('/api/auth/me')
      .set('Authorization', authorization)
      .send({});
    expect(empty.status).toBe(400);

    const fieldInjection = await request(app.getHttpServer())
      .patch('/api/auth/me')
      .set('Authorization', authorization)
      .send({ name: 'Changed Name', role: 'SITE_OWNER' });
    expect(fieldInjection.status).toBe(400);

    const nullField = await request(app.getHttpServer())
      .patch('/api/auth/me')
      .set('Authorization', authorization)
      .send({ name: null });
    expect(nullField.status).toBe(400);

    const blankField = await request(app.getHttpServer())
      .patch('/api/auth/me')
      .set('Authorization', authorization)
      .send({ name: '   ' });
    expect(blankField.status).toBe(400);

    const updated = await request(app.getHttpServer())
      .patch('/api/auth/me')
      .set('Authorization', authorization)
      .send({ name: ' Updated Customer ', phone: ' +963 944 000 111 ' });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      name: 'Updated Customer',
      phone: '+963 944 000 111',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    });
    expect(updated.body.passwordHash).toBeUndefined();
  });

  it('rejects an already-issued token and login after account suspension', async () => {
    const email = uniqueEmail();
    const registered = await register(email);
    await prisma.client.account.update({
      where: { email },
      data: { status: 'SUSPENDED' },
    });

    const current = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registered.body.accessToken}`);
    expect(current.status).toBe(401);

    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, password: 'correct-horse-battery-42' });
    expect(login.status).toBe(401);
  });

  it('creates a site owner idempotently and never elevates a customer collision', async () => {
    const siteOwnerEmail = uniqueEmail();
    const environment = {
      ...process.env,
      DATABASE_URL: databaseUrl,
      SITE_OWNER_EMAIL: siteOwnerEmail,
      SITE_OWNER_PASSWORD: 'site-owner-strong-password-123',
      SITE_OWNER_NAME: 'Site Owner',
      SITE_OWNER_PHONE: '+963 944 999 111',
    };
    const script = resolve(process.cwd(), 'src/scripts/bootstrap-site-owner.ts');
    const args = ['-r', 'ts-node/register/transpile-only', script];

    const created = spawnSync(process.execPath, args, {
      cwd: process.cwd(),
      env: environment,
      encoding: 'utf8',
      timeout: 30_000,
    });
    expect(created.status).toBe(0);
    const siteOwner = await prisma.client.account.findUnique({
      where: { email: siteOwnerEmail },
    });
    expect(siteOwner?.role).toBe('SITE_OWNER');
    const siteOwnerHash = siteOwner?.passwordHash;

    const repeated = spawnSync(process.execPath, args, {
      cwd: process.cwd(),
      env: environment,
      encoding: 'utf8',
      timeout: 30_000,
    });
    expect(repeated.status).toBe(0);
    const unchangedOwner = await prisma.client.account.findUnique({
      where: { email: siteOwnerEmail },
    });
    expect(unchangedOwner?.passwordHash).toBe(siteOwnerHash);

    const customerEmail = uniqueEmail();
    await register(customerEmail);
    const collision = spawnSync(process.execPath, args, {
      cwd: process.cwd(),
      env: { ...environment, SITE_OWNER_EMAIL: customerEmail },
      encoding: 'utf8',
      timeout: 30_000,
    });
    expect(collision.status).toBe(1);
    const unchangedCustomer = await prisma.client.account.findUnique({
      where: { email: customerEmail },
    });
    expect(unchangedCustomer?.role).toBe('CUSTOMER');
  });
});
