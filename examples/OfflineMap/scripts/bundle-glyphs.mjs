import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const [input, output, ...licensePaths] = process.argv.slice(2);
if (!input || !output || !licensePaths.length) {
    throw new Error('Usage: node scripts/bundle-glyphs.mjs GLYPH_DIRECTORY OUTPUT.json FONT_LICENSE.txt [...]');
}

const stacks = ['Open Sans Regular', 'Open Sans Italic', 'Open Sans Bold', 'Open Sans SemiBold'];
const pack = {};
for (const stack of stacks) {
    const directory = stack === 'Open Sans Regular' ? input : path.join(input, stack);
    pack[stack] = {};
    for (let start = 0; start <= 65280; start += 256) {
        const range = `${start}-${start + 255}`;
        const glyphs = fs.readFileSync(path.join(directory, `${range}.pbf`));
        if (!glyphs.length) throw new Error(`Empty glyph file: ${stack}/${range}.pbf`);
        pack[stack][range] = glyphs.toString('base64');
    }
}
fs.mkdirSync(path.dirname(output), { recursive: true });
const licenses = licensePaths.map((file) => fs.readFileSync(file, 'utf8'));
const version = createHash('sha256').update(JSON.stringify(pack)).digest('hex');
fs.writeFileSync(output, JSON.stringify({ version, licenses, fonts: pack }));
console.log(`Bundled ${stacks.length * 256} glyph ranges in ${output}.`);
