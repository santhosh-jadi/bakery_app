import app from './app.js';
import { env, isDemoMode, isSupabaseConfigured } from './config/env.js';

const server = app.listen(env.port, () => {
  console.log(`\n🧁 SHIVAM BAKERY API running on http://localhost:${env.port}`);
  console.log(
    `   Database mode: ${
      isSupabaseConfigured
        ? 'Supabase PostgreSQL (Live)'
        : isDemoMode
          ? 'DEMO_MODE (Local JSON persistence at server/data/demo-db.json)'
          : 'UNCONFIGURED — please add Supabase env vars'
    }`
  );
  console.log(`   Health check:  http://localhost:${env.port}/api/v1/health\n`);
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}. Closing SHIVAM BAKERY API gracefully...`);
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
