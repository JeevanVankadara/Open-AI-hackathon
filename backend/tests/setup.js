const { execFile, spawn } = require('child_process');
const { mkdtemp, rm } = require('fs/promises');
const { tmpdir } = require('os');
const path = require('path');
const { promisify } = require('util');
const { DATABASE_URI, DATABASE_PORT, SERVER_SETTINGS } = require('./config');

const BACKEND_FOLDER = path.join(__dirname, '..');
const PRISMA_CLI = path.join(path.dirname(require.resolve('prisma/package.json')), 'dist', 'prisma.js');

let database;
let databaseFolder;
let server;

// Starts a temporary PostgreSQL server and the backend, so the tests never touch the real database.
const globalSetup = async () => {
  try {
    await startDatabase();
    await startServer();
  } catch (error) {
    await globalTeardown();
    throw error;
  }
};

const globalTeardown = async () => {
  server?.kill();
  await database?.stop();
  if (databaseFolder) {
    await rm(databaseFolder, { recursive: true, force: true, maxRetries: 5 });
  }
};

async function startDatabase() {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  databaseFolder = await mkdtemp(path.join(tmpdir(), 'tomato-live-'));
  database = new EmbeddedPostgres({
    databaseDir: databaseFolder,
    user: 'postgres',
    password: 'test',
    port: DATABASE_PORT,
    persistent: true,
    autoRehydrateSymlinks: true,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => {},
  });
  await database.initialise();
  await database.start();
  await promisify(execFile)(process.execPath, [PRISMA_CLI, 'db', 'init', '--db', DATABASE_URI, '--yes'], {
    cwd: BACKEND_FOLDER,
    env: { ...process.env, CI: 'true' },
  });
}

function startServer() {
  server = spawn(process.execPath, ['server.js'], {
    cwd: BACKEND_FOLDER,
    env: { ...process.env, ...SERVER_SETTINGS },
    stdio: ['ignore', 'pipe', 'inherit'],
  });

  return new Promise((resolve, reject) => {
    server.stdout.on('data', (text) => String(text).includes('running') && resolve());
    server.on('exit', () => reject(new Error('The test server stopped.')));
  });
}

module.exports = { globalSetup, globalTeardown };
