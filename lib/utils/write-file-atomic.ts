import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/**
 * Writes `data` to a temporary file beside `path`, then renames it over `path`,
 * so readers and interrupted runs see either the old or the new content, never a
 * partial file. The process ID keeps concurrent writers apart.
 */
export const writeFileAtomic = async (path: string | URL, data: string) => {
	const temporary = `${path instanceof URL ? fileURLToPath(path) : path}.${process.pid}.tmp`;
	await fs.writeFile(temporary, data);
	await fs.rename(temporary, path);
};
