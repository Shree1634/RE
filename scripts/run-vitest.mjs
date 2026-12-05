import { spawnSync } from 'node:child_process';
import path from 'node:path';

const vitestBin = path.resolve('node_modules', 'vitest', 'vitest.mjs');
const args = process.argv.slice(2);

const result = spawnSync(process.execPath, [vitestBin, ...args], {
  stdio: 'inherit',
  env: {
    ...process.env,
    // Skip Vitest's parent-directory package probe (which throws EPERM on sandboxed Windows parent dirs);
    // jsdom is declared directly in package.json devDependencies.
    VITEST_SKIP_INSTALL_CHECKS: process.env.VITEST_SKIP_INSTALL_CHECKS ?? '1',
  },
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
