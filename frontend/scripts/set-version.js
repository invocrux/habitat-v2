/**
 * set-version.js
 *
 * Runs as a prebuild step (before `ng build`).
 * Reads VERCEL_GIT_COMMIT_SHA and writes the short hash (7 chars)
 * into src/environments/environment.ts so Angular can bundle it.
 *
 * In local development (no env var), falls back to 'local'.
 */

const fs = require('fs');
const path = require('path');

const sha = process.env.VERCEL_GIT_COMMIT_SHA || '';
const version = sha ? sha.slice(0, 7) : 'local';

const envPath = path.resolve(__dirname, '../src/environments/environment.ts');
let content = fs.readFileSync(envPath, 'utf8');

// Replace the appVersion value — works regardless of surrounding whitespace
content = content.replace(
  /appVersion:\s*['"][^'"]*['"]/,
  `appVersion: '${version}'`
);

fs.writeFileSync(envPath, content, 'utf8');

console.log(`[set-version] appVersion set to: ${version}`);
