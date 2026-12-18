// Copies the app's files and publishes them at gimme-app.pages.dev, always on the account pinned in wrangler.jsonc.
import { cpSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const account = /"account_id":\s*"([0-9a-f]{32})"/.exec(readFileSync('wrangler.jsonc', 'utf8'))[1];
rmSync('pages/dist', { recursive: true, force: true }); cpSync('public', 'pages/dist', { recursive: true });
writeFileSync('pages/dist/_worker.js', 'export default { fetch: (req, env) => env.APP.fetch(req) };\n');
writeFileSync('pages/dist/_routes.json', JSON.stringify({ version: 1, include: ['/api/*', '/c/*'], exclude: [] }));
execSync('npx wrangler pages deploy --branch main --commit-dirty=true --commit-message "Gimme"', { cwd: 'pages', stdio: 'inherit', env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: account } });
