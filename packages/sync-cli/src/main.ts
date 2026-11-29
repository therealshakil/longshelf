#!/usr/bin/env node
/**
 * longshelf: mirror a Calibre library to a Longshelf deployment (spec 003), to one of several
 * named targets (spec 008, specs/008-public-showcase/contracts/cli.md).
 *   longshelf library [--target <name>] [--dry-run] [--yes] [--library <path>]
 *   longshelf config set [--target <name>] <url|client-id|client-secret|library> <value>
 *   longshelf config show [--target <name>]
 *   longshelf targets
 */
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import {
	CONFIG_KEYS,
	configPath,
	DEFAULT_TARGET,
	loadConfig,
	mask,
	readTargets,
	writeConfigValue
} from './config.ts';
import { HashCache } from './hash-cache.ts';
import { runLibrary } from './library.ts';
import { EXIT, report, RunError } from './report.ts';
import { MirrorClient } from './upload.ts';

const USAGE = `Usage:
  longshelf library [--target <name>] [--dry-run] [--yes] [--library <path>]
  longshelf config set [--target <name>] <url|client-id|client-secret|library> <value>
  longshelf config show [--target <name>]
  longshelf targets

The target defaults to "${DEFAULT_TARGET}".`;

async function confirm(question: string) {
	if (!process.stdin.isTTY) return false;
	const rl = createInterface({ input: process.stdin, output: process.stdout });
	try {
		return /^y(es)?$/i.test((await rl.question(question)).trim());
	} finally {
		rl.close();
	}
}

async function library(args: string[]) {
	const { values } = parseArgs({
		args,
		options: {
			target: { type: 'string', default: DEFAULT_TARGET },
			'dry-run': { type: 'boolean' },
			yes: { type: 'boolean' },
			library: { type: 'string' }
		}
	});
	const target = values.target;
	const config = loadConfig({ library: values.library }, process.env, undefined, target);
	const setFlag = target === DEFAULT_TARGET ? '' : ` --target ${target}`;
	if (!config.url || !config.clientId || !config.clientSecret)
		throw new RunError(
			EXIT.notConfigured,
			`Target "${target}" is not configured. Run: longshelf config set${setFlag} url <https://…>, then client-id and client-secret.`
		);
	// Spec 008 FR-003: a target names its library; never Calibre's last-opened one.
	if (!config.library)
		throw new RunError(
			EXIT.notConfigured,
			`Target "${target}" has no library. Set one with: longshelf config set${setFlag} library <folder>`
		);
	const client = new MirrorClient({
		url: config.url,
		clientId: config.clientId,
		clientSecret: config.clientSecret
	});
	let run: Promise<string | null> | null = null;
	process.once('SIGINT', async () => {
		// The plan request may still be in flight: wait for its run id (a second Ctrl-C quits at
		// once), or the server takes the upload lock after we have gone and holds it for hours.
		const timeout = new Promise<null>((r) => setTimeout(() => r(null), 15_000).unref());
		const runId = run && (await Promise.race([run, timeout]));
		if (runId) await client.abort(runId).catch(() => {});
		console.error('\nStopped. Nothing half-done is shown in the mirror; run again to finish.');
		process.exit(130);
	});
	const summary = await runLibrary(
		{
			library: config.library,
			client,
			cache: new HashCache(),
			dryRun: values['dry-run'],
			yes: values.yes,
			confirm,
			log: (line) => process.stderr.isTTY && process.stderr.write(`\r${line}   `),
			onRun: (id) => (run = id)
		},
		new URL(config.url).host
	);
	if (process.stderr.isTTY) process.stderr.write('\r');
	const { text, code } = report(summary);
	console.log(text);
	return code;
}

function config(args: string[]) {
	const { values, positionals } = parseArgs({
		args,
		allowPositionals: true,
		options: { target: { type: 'string', default: DEFAULT_TARGET } }
	});
	const target = values.target;
	const [action, key, value] = positionals;
	if (action === 'show') {
		const c = loadConfig({}, process.env, undefined, target);
		console.log(`Config file: ${configPath()}`);
		console.log(`target:        ${target}`);
		console.log(`url:           ${c.url ?? '(not set)'}`);
		console.log(`client-id:     ${mask(c.clientId)}`);
		console.log(`client-secret: ${mask(c.clientSecret)}`);
		console.log(`library:       ${c.library ?? '(not set)'}`);
		return EXIT.ok;
	}
	if (action === 'set' && key && value && key in CONFIG_KEYS) {
		writeConfigValue(CONFIG_KEYS[key as keyof typeof CONFIG_KEYS], value, undefined, target);
		console.log(`Saved ${key} for target "${target}" to ${configPath()}`);
		return EXIT.ok;
	}
	console.error(USAGE);
	return EXIT.notConfigured;
}

/** Each target's address and library, secrets masked (spec 008). */
function targets() {
	const all = readTargets();
	const names = Object.keys(all);
	if (!names.length) {
		console.log(`No targets yet. Set one with: longshelf config set url <https://…>`);
		return EXIT.ok;
	}
	for (const name of names) {
		const t = all[name];
		console.log(name);
		console.log(`  url:     ${t.url ?? '(not set)'}`);
		console.log(`  key:     ${mask(t.clientId)}`);
		console.log(`  library: ${t.library ?? '(not set)'}`);
	}
	return EXIT.ok;
}

async function main(argv: string[]): Promise<number> {
	const [command, ...rest] = argv;
	if (command === 'library') return library(rest);
	if (command === 'config') return config(rest);
	if (command === 'targets') return targets();
	console.error(USAGE);
	return command ? EXIT.notConfigured : EXIT.ok;
}

main(process.argv.slice(2)).then(
	(code) => process.exit(code),
	(err: unknown) => {
		if (err instanceof RunError) {
			console.error(err.message);
			process.exit(err.code);
		}
		console.error(err instanceof Error ? err.message : String(err));
		process.exit(EXIT.problems);
	}
);
