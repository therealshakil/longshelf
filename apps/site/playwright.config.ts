import { createServer } from 'node:net';
import { defineConfig } from '@playwright/test';

/** A free port for this run, so tests can never reuse a stale server. */
const freePort = () =>
	new Promise<number>((done, fail) => {
		const server = createServer();
		server.once('error', fail);
		server.listen(0, '127.0.0.1', () => {
			const { port } = server.address() as { port: number };
			server.close(() => done(port));
		});
	});

// Playwright loads this file again in each worker, which must use the same port.
process.env.SITE_E2E_PORT ??= String(await freePort());
const port = Number(process.env.SITE_E2E_PORT);

export default defineConfig({
	testDir: 'tests',
	fullyParallel: true,
	outputDir: 'test-results/playwright',
	expect: { timeout: 10_000 },
	webServer: {
		command: `node scripts/build.ts && wrangler dev --port ${port} --ip 127.0.0.1`,
		port,
		reuseExistingServer: false,
		timeout: 120_000
	},
	use: { baseURL: `http://127.0.0.1:${port}` }
});
