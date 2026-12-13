// Some services import `config.ts`, which requires these variables. The tests do not use them.
const DUMMY_ENV = {
   DB_HOST: 'unused',
   DB_USERNAME: 'unused',
   DB_PASSWORD: 'unused',
   DB_DATABASE: 'unused',
   DISCSONGS_URL: 'http://localhost',
   DISCSONGS_TOKEN: 'unused',
};

Object.entries(DUMMY_ENV).forEach(([key, value]) => {
   process.env[key] = process.env[key] ?? value;
});
