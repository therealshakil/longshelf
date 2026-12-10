/** Reads a zip (an EPUB) with the standard library only: name to a function that inflates it. */
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

export function unzip(path: string): Map<string, () => Buffer> {
	const b = readFileSync(path);
	let end = b.length - 22;
	while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--;
	if (end < 0) throw new Error(`Not a zip file: ${path}`);
	const files = new Map<string, () => Buffer>();
	let p = b.readUInt32LE(end + 16);
	for (let n = b.readUInt16LE(end + 10); n > 0; n--) {
		const [nameLen, extraLen, noteLen] = [28, 30, 32].map((o) => b.readUInt16LE(p + o));
		const method = b.readUInt16LE(p + 10);
		const size = b.readUInt32LE(p + 20);
		const at = b.readUInt32LE(p + 42);
		files.set(b.toString('utf8', p + 46, p + 46 + nameLen), () => {
			const start = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28);
			const data = b.subarray(start, start + size);
			return method === 8 ? inflateRawSync(data) : Buffer.from(data);
		});
		p += 46 + nameLen + extraLen + noteLen;
	}
	return files;
}
