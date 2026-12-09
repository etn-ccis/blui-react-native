import RNFS from 'react-native-fs';
import bundledGlyphs from '../../assets/glyphs.json';
import { fileUrl } from './archiveSource';

export const offlineDirectory = `${RNFS.DocumentDirectoryPath}/offline-map`;
let provisioning: Promise<string> | undefined;

export const prepareGlyphs = async (directory?: string): Promise<string> => {
    if (directory !== undefined) {
        if (!directory.startsWith('/') || !(await RNFS.exists(directory))) {
            throw new Error(`Offline glyph directory not found: ${directory}`);
        }
        return `${fileUrl(directory)}/{fontstack}/{range}.pbf`;
    }
    if (!provisioning) {
        provisioning = (async () => {
            const root = `${offlineDirectory}/bundled-glyphs`;
            const marker = `${root}/.version`;
            if (!(await RNFS.exists(marker)) || (await RNFS.readFile(marker, 'utf8')) !== bundledGlyphs.version) {
                await RNFS.mkdir(root);
                for (const [font, ranges] of Object.entries(bundledGlyphs.fonts)) {
                    const fontDirectory = `${root}/${font}`;
                    await RNFS.mkdir(fontDirectory);
                    const entries = Object.entries(ranges);
                    for (let i = 0; i < entries.length; i += 16) {
                        await Promise.all(
                            entries
                                .slice(i, i + 16)
                                .map(([range, encoded]) =>
                                    RNFS.writeFile(`${fontDirectory}/${range}.pbf`, encoded, 'base64')
                                )
                        );
                    }
                }
                await RNFS.writeFile(marker, bundledGlyphs.version, 'utf8');
            }
            return `${fileUrl(root)}/{fontstack}/{range}.pbf`;
        })().catch((error: unknown) => {
            provisioning = undefined;
            throw error;
        });
    }
    return provisioning;
};
