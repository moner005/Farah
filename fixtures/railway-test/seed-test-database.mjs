import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./', import.meta.url));
const backend = resolve(process.env.FARAH_BACKEND_DIR ?? 'Backend');
const require = createRequire(join(backend, 'package.json'));
const { Client } = require('pg');
const { hashPassword } = require('./dist/auth/password.js');
const url = new URL(process.env.DATABASE_URL);
const db = decodeURIComponent(url.pathname.slice(1));
if (process.env.FARAH_STAGE_CONFIRM !== db || !/(?:test|stage|preview|qa)/i.test(db)) {
  throw Error('Use a dedicated test database with its exact name in FARAH_STAGE_CONFIRM.');
}
const assetBase = new URL(process.env.FARAH_ASSET_URL);
if (!['http:', 'https:'].includes(assetBase.protocol) || assetBase.username || assetBase.password || assetBase.search || assetBase.hash || !assetBase.pathname.endsWith('/')) {
  throw Error('Use a clean asset origin ending in /.');
}
if (assetBase.protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(assetBase.hostname)) {
  throw Error('Hosted test assets require HTTPS.');
}
const data=JSON.parse(await readFile(join(root,'venues.json'),'utf8'));
const client=new Client({connectionString:url.href});
const passwordFile = resolve(process.env.FARAH_TEST_LOGIN_FILE ?? join(root,'.env.mock-logins'));
const accounts=[
 ['SITE_OWNER','site-admin@example.test','مدير الموقع للاختبار'],
 ['HALL_OWNER','hall-owner@example.test','صاحب القاعات للاختبار'],
 ['CUSTOMER','customer@example.test','عميل للاختبار'],
];
const passwords=Object.fromEntries(await Promise.all(accounts.map(async ([role])=>{
 const password='Farah-'+randomBytes(16).toString('base64url');
 return [role,{password,hash:await hashPassword(password)}];
})));
await client.connect();
try {
 await client.query('BEGIN');
 await client.query('SELECT pg_advisory_xact_lock(196024653)');
 const existing=await client.query('SELECT (SELECT count(*) FROM accounts)::int AS accounts, (SELECT count(*) FROM halls)::int AS halls');
 if (existing.rows[0].accounts || existing.rows[0].halls) throw Error('The test database must be empty after migrations.');
 let ownerId;
 for(const [role,email,name] of accounts){
  const { rows:[row] }=await client.query('INSERT INTO accounts (email,name,phone,password_hash,role) VALUES ($1,$2,$3,$4,$5) RETURNING id',[email,name,'+963 944 000 000',passwords[role].hash,role]);
  if(role==='HALL_OWNER') ownerId=row.id;
 }
 for(const venue of data.venues){
  const b=venue.booking;
  const { rows:[hall] }=await client.query('INSERT INTO halls (owner_id,name,description,location,capacity,base_price,contact_phone,photo_urls,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id',[ownerId,venue.name,b.description,b.location,venue.capacity,b.basePriceSyp,'+963 944 000 000',[new URL(venue.photoPath,assetBase).href],'PUBLISHED']);
  for(const slot of b.eventTimes) await client.query('INSERT INTO hall_event_times (hall_id,time,meal_period) VALUES ($1,$2,$3)',[hall.id,slot.time,slot.mealPeriod]);
  for(const s of b.services) await client.query('INSERT INTO hall_services (hall_id,name,type,price) VALUES ($1,$2,$3,$4)',[hall.id,s.name,s.type,s.price]);
  for(const date of b.openDates) await client.query('INSERT INTO hall_availability (hall_id,date,available) VALUES ($1,$2,true)',[hall.id,date]);
 }
 await writeFile(passwordFile,accounts.flatMap(([role,email])=>[role+'_EMAIL='+email,role+'_PASSWORD='+passwords[role].password]).join('\n')+'\n',{flag:'wx',mode:0o600});
 await client.query('COMMIT');
 console.log('Created 3 test accounts, 10 halls, 20 start times, 50 services and 80 open dates.');
} catch (error) {
 await client.query('ROLLBACK');
 throw error;
} finally { await client.end(); }
