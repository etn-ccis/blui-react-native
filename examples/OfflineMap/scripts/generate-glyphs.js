const fs = require('fs');
const path = require('path');
const fontnik = require('fontnik');
const { promisify } = require('util');

const load = promisify(fontnik.load);
const range = promisify(fontnik.range);
const composite = promisify(fontnik.composite);

async function main() {
    const [output, ...fontPaths] = process.argv.slice(2);
    if (!output || !fontPaths.length) {
        throw new Error('Usage: node scripts/generate-glyphs.js OUTPUT_DIRECTORY FONT.ttf [FALLBACK.ttf ...]');
    }
    const fonts = fontPaths.map((file) => fs.readFileSync(file));
    let hasDevanagari = false;
    for (const font of fonts) {
        for (const face of await load(font)) {
            if (face.points.some((point) => point >= 0x0900 && point <= 0x097f)) hasDevanagari = true;
        }
    }
    if (!hasDevanagari) {
        console.warn('No Devanagari glyphs found. Add a fallback font to render Devanagari map labels.');
    }
    fs.mkdirSync(output, { recursive: true });
    for (let start = 0; start <= 65280; start += 256) {
        const buffers = await Promise.all(fonts.map((font) => range({ font, start, end: start + 255 })));
        const glyphs = buffers.length === 1 ? buffers[0] : await composite(buffers);
        fs.writeFileSync(path.join(output, `${start}-${start + 255}.pbf`), glyphs);
    }
    console.log(`Generated 256 glyph ranges in ${output}.`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
