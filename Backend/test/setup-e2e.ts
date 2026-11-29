if (process.env.FARAH_TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.FARAH_TEST_DATABASE_URL;
}

process.env.JWT_SECRET =
  process.env.FARAH_TEST_JWT_SECRET ??
  'farah-integration-test-secret-only-never-use-in-deployment';
