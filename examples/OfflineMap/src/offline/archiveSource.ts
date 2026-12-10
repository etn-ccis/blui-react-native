import { Buffer } from 'buffer';
import { NativeModules, Platform } from 'react-native';

export type OfflineArchiveSource =
    | { type: 'file'; path: string }
    | { type: 'bundled'; filename: string }
    | { type: 'url'; url: string }
    | { type: 'document'; uri: string };

export type OfflineArchiveHeader = {
    tileType: number;
    minZoom: number;
    maxZoom: number;
    minLon: number;
    minLat: number;
    maxLon: number;
    maxLat: number;
    centerZoom: number;
    centerLon: number;
    centerLat: number;
};

type ArchiveInfoModule = {
    getInfo: (uri: string, id: string) => Promise<{ url: string; header: string }>;
    release: (id: string) => void;
};

export const fileUrl = (path: string): string => `file://${path.split('/').map(encodeURIComponent).join('/')}`;

export const archiveSourceKey = (source: OfflineArchiveSource): string => {
    if (source.type === 'file') return fileUrl(source.path);
    if (source.type === 'bundled') return `app://offline-map/${encodeURIComponent(source.filename)}`;
    if (source.type === 'document') return source.uri;
    return source.url;
};

let nextId = 0;

export const prepareArchiveSource = (
    source: OfflineArchiveSource
): {
    ready: Promise<{ archiveUrl: string; header: OfflineArchiveHeader }>;
    close: () => void;
} => {
    const info: ArchiveInfoModule | undefined = NativeModules.OfflineArchiveInfo;
    if (!info) throw new Error('OfflineArchiveInfo is unavailable. Rebuild the native app.');

    const location = archiveSourceKey(source);
    if (
        (source.type === 'file' && !location.startsWith('file:///')) ||
        (source.type === 'bundled' && !/^app:\/\/offline-map\/[^/]+$/.test(location)) ||
        (source.type === 'url' && !/^https?:\/\/[^/\s]+(?:[/?#]|$)/.test(location)) ||
        (source.type === 'document' &&
            !location.startsWith('file://') &&
            !(Platform.OS === 'android' && location.startsWith('content://')))
    ) {
        throw new Error(`Invalid ${source.type} archive source.`);
    }

    const id = `archive-info-${++nextId}`;
    let closed = false;
    const close = (): void => {
        closed = true;
        info.release(id);
    };

    const ready = info
        .getInfo(location, id)
        .then((result) => {
            if (closed) throw new Error('Archive preparation cancelled.');
            const bytes = Buffer.from(result.header, 'base64');
            if (bytes.length !== 127 || bytes.toString('ascii', 0, 7) !== 'PMTiles' || bytes[7] !== 3) {
                throw new Error('Expected a PMTiles v3 archive.');
            }
            const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
            const tileType = view.getUint8(99);
            if (tileType < 1 || tileType > 5) throw new Error(`Unsupported PMTiles tile type: ${tileType}.`);

            return {
                archiveUrl: `pmtiles://${result.url}`,
                header: {
                    tileType,
                    minZoom: view.getUint8(100),
                    maxZoom: view.getUint8(101),
                    minLon: view.getInt32(102, true) / 1e7,
                    minLat: view.getInt32(106, true) / 1e7,
                    maxLon: view.getInt32(110, true) / 1e7,
                    maxLat: view.getInt32(114, true) / 1e7,
                    centerZoom: view.getUint8(118),
                    centerLon: view.getInt32(119, true) / 1e7,
                    centerLat: view.getInt32(123, true) / 1e7,
                },
            };
        })
        .catch((error: unknown) => {
            close();
            throw error;
        });

    return { ready, close };
};
