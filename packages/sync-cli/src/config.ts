/**
 * The longshelf CLI configuration (specs/003-library-mirror/contracts/cli.md; named targets from
 * specs/008-public-showcase/contracts/cli.md).
 *
 * The file holds named targets, each a mirror address, its service token and the Calibre library
 * that goes to it: `{ "targets": { "private": {…}, "showcase": {…} } }`. A file from before spec 008
 * (flat `url`, `clientId`, `clientSecret`, `library`) is read as the `private` target, and moved
 * under `targets` the first time a value is written.
 *
 * Priority for a target: explicit option > LONGSHELF_* environment variable > its entry in the file.
 * There's no fallback to Calibre's last-opened library: a target names its library (FR-003).
 * The file holds secrets, so it is written with mode 0600.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export interface LongshelfConfig {
	url?: string;
	clientId?: string;
	clientSecret?: string;
	library?: string;
}

/** The target used when none is named. */
export const DEFAULT_TARGET = 'private';

const FIELDS = ['url', 'clientId', 'clientSecret', 'library'] as const;

export const CONFIG_KEYS = {
	url: 'url',
	'client-id': 'clientId',
	'client-secret': 'clientSecret',
	library: 'library'
} as const satisfies Record<string, keyof LongshelfConfig>;

/** The config folder for this OS (also holds the hash cache). */
export function configDir(env: NodeJS.ProcessEnv = process.env, platform = process.platform) {
	if (platform === 'darwin') return join(homedir(), 'Library/Application Support/longshelf');
	return join(env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'longshelf');
}

export const configPath = (env: NodeJS.ProcessEnv = process.env, platform = process.platform) =>
	join(configDir(env, platform), 'config.json');

type RawFile = Record<string, unknown> & { targets?: Record<string, Record<string, unknown>> };

function readRaw(path: string): RawFile {
	return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as RawFile) : {};
}

function pickFields(raw: Record<string, unknown> | undefined): LongshelfConfig {
	const out: LongshelfConfig = {};
	for (const k of FIELDS) {
		const v = raw?.[k];
		if (typeof v === 'string' && v) out[k] = v;
	}
	return out;
}

/** Every target in the file, with a pre-spec-008 flat file read as `private`. */
export function readTargets(path = configPath()): Record<string, LongshelfConfig> {
	const raw = readRaw(path);
	const targets: Record<string, LongshelfConfig> = {};
	const legacy = pickFields(raw);
	if (Object.keys(legacy).length) targets[DEFAULT_TARGET] = legacy;
	for (const [name, value] of Object.entries(raw.targets ?? {}))
		targets[name] = { ...targets[name], ...pickFields(value) };
	return targets;
}

/** One target's values from the file, or `{}` when it isn't there. */
export function readConfigFile(path = configPath(), target = DEFAULT_TARGET): LongshelfConfig {
	return readTargets(path)[target] ?? {};
}

/** A target's values overlaid by LONGSHELF_* variables and explicit options. */
export function loadConfig(
	options: LongshelfConfig = {},
	env: NodeJS.ProcessEnv = process.env,
	path = configPath(env),
	target = DEFAULT_TARGET
): LongshelfConfig {
	const file = readConfigFile(path, target);
	const pick = <K extends keyof LongshelfConfig>(key: K, envName: string) =>
		options[key] ?? (env[envName] || undefined) ?? file[key];
	return {
		url: pick('url', 'LONGSHELF_URL')?.replace(/\/+$/, ''),
		clientId: pick('clientId', 'LONGSHELF_CLIENT_ID'),
		clientSecret: pick('clientSecret', 'LONGSHELF_CLIENT_SECRET'),
		library: pick('library', 'LONGSHELF_CALIBRE_LIBRARY')
	};
}

/** Writes one value of one target, moving a pre-spec-008 flat file under `targets` first. */
export function writeConfigValue(
	key: keyof LongshelfConfig,
	value: string,
	path = configPath(),
	target = DEFAULT_TARGET
) {
	const raw = readRaw(path);
	const targets = readTargets(path);
	const rest = Object.fromEntries(
		Object.entries(raw).filter(([k]) => k !== 'targets' && !(FIELDS as readonly string[]).includes(k))
	);
	targets[target] = { ...targets[target], [key]: value };
	mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
	writeFileSync(path, JSON.stringify({ ...rest, targets }, null, 2) + '\n', { mode: 0o600 });
	chmodSync(path, 0o600);
}

/** Secrets shown as ****1234. */
export const mask = (value: string | undefined) => (value ? `****${value.slice(-4)}` : '(not set)');

/**
 * Wrangler's variables for passing Cloudflare Access with the CLI's service token, used by dev
 * and the e2e preview for remote bindings (Workers AI). Empty when the caller already set them
 * or nothing is configured. Always the `private` target: that's the deployment dev talks to.
 */
export function accessEnv(env: NodeJS.ProcessEnv = process.env): Record<string, string> {
	if (env.CLOUDFLARE_ACCESS_CLIENT_ID) return {};
	const { clientId, clientSecret } = loadConfig({}, env);
	return clientId && clientSecret
		? {
				CLOUDFLARE_ACCESS_CLIENT_ID: clientId,
				CLOUDFLARE_ACCESS_CLIENT_SECRET: clientSecret
			}
		: {};
}
