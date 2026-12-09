import type { FilterSpecification, LayerSpecification, StyleSpecification } from '@maplibre/maplibre-react-native';
import { BLUI_DARK_STYLE } from './bluiDark';
import { BLUI_LIGHT_STYLE } from './bluiLight';

export type OfflineMapTheme = 'light' | 'dark';

const sourceLayers: Record<string, string> = {
    landuse_overlay: 'park',
    landuse: 'landuse',
    waterway: 'waterway',
    water: 'water',
    structure: 'landcover',
    aeroway: 'aeroway',
    building: 'building',
    road: 'transportation',
    admin: 'boundary',
    natural_label: 'mountain_peak',
    poi_label: 'poi',
    airport_label: 'aerodrome_label',
    place_label: 'place',
};

const classes = (...values: string[]): FilterSpecification => ['in', ['get', 'class'], ['literal', values]];
const geometry = (type: string): ['==', ['geometry-type'], string] => ['==', ['geometry-type'], type];

const filterFor = (id: string): FilterSpecification | undefined => {
    switch (id) {
        case 'national-park':
            return undefined;
        case 'landuse':
            return classes(
                'park',
                'airport',
                'glacier',
                'pitch',
                'sand',
                'residential',
                'cemetery',
                'school',
                'hospital'
            );
        case 'land-structure-polygon':
            return classes('wood', 'grass', 'farmland', 'ice', 'sand');
        case 'building':
            return ['!=', ['get', 'underground'], 1];
        case 'natural-line-label':
            return geometry('LineString');
        case 'natural-point-label':
            return geometry('Point');
        case 'waterway-label':
            return ['all', ['has', 'name'], geometry('LineString')];
        case 'water-line-label':
            return geometry('LineString');
        case 'water-point-label':
            return geometry('Point');
        case 'poi-label':
            return ['<=', ['coalesce', ['get', 'rank'], 1], ['step', ['zoom'], 5, 16, 15, 17, 30]];
        case 'airport-label':
            return ['has', 'name'];
        case 'settlement-subdivision-label':
            return classes('suburb', 'quarter', 'neighbourhood', 'isolated_dwelling');
        case 'settlement-minor-label':
            return classes('town', 'village', 'hamlet');
        case 'settlement-major-label':
            return classes('city');
        case 'state-label':
            return classes('state', 'province');
        case 'country-label':
            return classes('country');
        case 'continent-label':
            return classes('continent');
        default: {
            if (!id.startsWith('admin-')) return undefined;
            const level = id.startsWith('admin-0') ? 2 : 4;
            return [
                'all',
                ['==', ['get', 'admin_level'], level],
                ['!=', ['get', 'maritime'], 1],
                [id.endsWith('disputed') ? '==' : '!=', ['get', 'disputed'], 1],
            ];
        }
    }
};

const adaptExpression = (value: unknown, sourceLayer: string): unknown => {
    if (!Array.isArray(value)) return value;
    if (value[0] === 'literal') return value;
    if (value[0] === 'linear') return ['linear'];
    if (value[0] === 'get') {
        switch (value[1]) {
            case 'name_en':
                return ['get', 'name:en'];
            case 'structure':
                return ['coalesce', ['get', 'brunnel'], 'none'];
            case 'worldview':
                return 'all';
            case 'filterrank':
                return ['coalesce', ['get', 'rank'], 1];
            case 'sizerank':
                // OpenMapTiles rank is collision priority, not Mapbox's size rank.
                return ['coalesce', ['get', 'sizerank'], sourceLayer === 'airport_label' ? 9 : 13];
            case 'symbolrank':
                return [
                    'coalesce',
                    ['get', 'symbolrank'],
                    [
                        'match',
                        ['get', 'class'],
                        ['city', 'town'],
                        9,
                        'village',
                        12,
                        'hamlet',
                        15,
                        ['state', 'province'],
                        7,
                        'country',
                        5,
                        15,
                    ],
                ];
            case 'type':
                return ['coalesce', ['get', 'subclass'], ['get', 'class']];
            case 'class':
                if (sourceLayer === 'landcover') {
                    return ['match', ['get', 'class'], 'ice', 'glacier', ['get', 'class']];
                }
                if (sourceLayer === 'road') {
                    return ['match', ['get', 'class'], 'minor', 'street', 'path', 'pedestrian', ['get', 'class']];
                }
                break;
        }
    }
    return value.map((part) => adaptExpression(part, sourceLayer));
};

/**
 * Preserves the reference BLUI paint/layout rules while translating Mapbox Streets
 * source layers and properties to the offline archive's OpenMapTiles schema.
 */
export const createNativeOfflineStyle = (
    theme: OfflineMapTheme,
    archiveUrl: string,
    glyphUrl: string,
    sourceOptions?: { minzoom: number; maxzoom: number; attribution?: string }
): StyleSpecification => {
    const reference = theme === 'dark' ? BLUI_DARK_STYLE : BLUI_LIGHT_STYLE;
    const landuse = reference.layers.find((layer) => layer.id === 'landuse');
    if (landuse?.type !== 'fill') throw new Error('BLUI reference style is missing its landuse fill.');
    const layers = reference.layers.map((layer): LayerSpecification => {
        const sourceLayer = 'source-layer' in layer ? (layer['source-layer'] ?? '') : '';
        const adapted: LayerSpecification = JSON.parse(
            JSON.stringify(layer, (key, value: unknown) => {
                if (key === 'source') return 'offline';
                if (key === 'source-layer') {
                    if (layer.id === 'road-label-simple') return 'transportation_name';
                    if (layer.id === 'continent-label') return 'place';
                    if (layer.id === 'waterway-label') return 'waterway';
                    if (layer.id.startsWith('water-')) return 'water_name';
                    return sourceLayers[sourceLayer];
                }
                if (key === 'text-font' && Array.isArray(value)) return value.slice(0, 1);
                if (key === 'icon-image') return undefined;
                return value;
            })
        );
        const filter = filterFor(layer.id);
        if ('filter' in adapted) delete adapted.filter;
        const isLandcover = layer.id === 'land-structure-polygon';
        if (isLandcover && adapted.type === 'fill') {
            // OpenMapTiles vegetation is not Mapbox's white man-made land structure.
            adapted.minzoom = landuse.minzoom;
            adapted.paint = landuse.paint;
        }
        const transformed: LayerSpecification = JSON.parse(
            JSON.stringify(adaptLayerExpressions(adapted, isLandcover ? 'landcover' : sourceLayer))
        );
        if (layer.type !== 'background') {
            // Road filters also contain zoom-dependent class visibility rules.
            const nextFilter = filter ?? (sourceLayer === 'road' ? layer.filter : undefined);
            if (nextFilter) Object.assign(transformed, { filter: adaptExpression(nextFilter, sourceLayer) });
        }
        return transformed;
    });
    const landcoverIndex = layers.findIndex((layer) => layer.id === 'land-structure-polygon');
    const [landcover] = layers.splice(landcoverIndex, 1);
    layers.splice(1, 0, landcover);
    return {
        version: 8,
        name: `BLUI ${theme === 'light' ? 'Light' : 'Dark'} Offline`,
        glyphs: glyphUrl,
        sources: {
            offline: {
                type: 'vector',
                url: archiveUrl,
                minzoom: sourceOptions?.minzoom ?? 0,
                maxzoom: sourceOptions?.maxzoom ?? 14,
                attribution: sourceOptions?.attribution,
            },
        },
        layers,
    };
};

const adaptLayerExpressions = (value: unknown, sourceLayer: string): unknown => {
    if (Array.isArray(value)) return adaptExpression(value, sourceLayer);
    if (value && typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value).map(([key, part]) => [key, adaptLayerExpressions(part, sourceLayer)])
        );
    }
    return value;
};
