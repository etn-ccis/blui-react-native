import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { createNativeOfflineStyle } from '../src/mapTheme/nativeOfflineStyle';

describe.each(['light', 'dark'] as const)('native offline %s style', (theme) => {
    const archiveUrl = 'pmtiles://file:///device/map.pmtiles';
    const glyphUrl = 'http://127.0.0.1:8080/fonts/{fontstack}/{range}.pbf';
    const style = createNativeOfflineStyle(theme, archiveUrl, glyphUrl);

    it('is a valid MapLibre style using the supplied offline resources', () => {
        expect(validateStyleMin(style)).toEqual([]);
        expect(style.glyphs).toBe(glyphUrl);
        expect(style.sources.offline).toMatchObject({ type: 'vector', url: archiveUrl, maxzoom: 14 });
    });

    it('uses layers present in the supplied OpenMapTiles archives', () => {
        const availableLayers = [
            'landcover',
            'landuse',
            'park',
            'water',
            'waterway',
            'building',
            'transportation',
            'boundary',
            'water_name',
            'transportation_name',
            'poi',
            'place',
        ];
        for (const layer of style.layers) {
            if ('source-layer' in layer) expect(availableLayers).toContain(layer['source-layer']);
        }
    });
});
