import type { StyleSpecification } from '@maplibre/maplibre-react-native';
import dark from './blui-dark.json';
import { BLUI_MAP_COLORS } from './mapColors';
import { resolveMapStyleColors } from './resolveMapStyleColors';

const DARK_COLOR_TOKENS = {
    BOUNDARY_DISPUTED: BLUI_MAP_COLORS.dark.boundary.disputed,
    BOUNDARY_LIGHT: BLUI_MAP_COLORS.dark.boundary.light,
    BOUNDARY_MUTED: BLUI_MAP_COLORS.dark.boundary.muted,
    BOUNDARY_PRIMARY: BLUI_MAP_COLORS.dark.boundary.primary,
    BOUNDARY_SECONDARY: BLUI_MAP_COLORS.dark.boundary.secondary,
    BUILDING_DARK: BLUI_MAP_COLORS.dark.building.dark,
    BUILDING_PRIMARY: BLUI_MAP_COLORS.dark.building.primary,
    FOG_COLOR: BLUI_MAP_COLORS.dark.fog.color,
    FOG_HIGH: BLUI_MAP_COLORS.dark.fog.high,
    FOG_SPACE: BLUI_MAP_COLORS.dark.fog.space,
    LAND_BACKGROUND: BLUI_MAP_COLORS.dark.land.background,
    LAND_PARK: BLUI_MAP_COLORS.dark.land.park,
    LAND_STRUCTURE: BLUI_MAP_COLORS.dark.land.structure,
    LAND_STRUCTURE_DARK: BLUI_MAP_COLORS.dark.land.structureDark,
    LAND_STRUCTURE_DEEP: BLUI_MAP_COLORS.dark.land.structureDeep,
    ROAD_DARK: BLUI_MAP_COLORS.dark.road.dark,
    ROAD_LIGHT: BLUI_MAP_COLORS.dark.road.light,
    ROAD_SECONDARY: BLUI_MAP_COLORS.dark.road.secondary,
    ROAD_TUNNEL: BLUI_MAP_COLORS.dark.road.tunnel,
    TEXT_HALO: BLUI_MAP_COLORS.dark.text.halo,
    TEXT_LIGHT: BLUI_MAP_COLORS.dark.text.light,
    TEXT_MUTED: BLUI_MAP_COLORS.dark.text.muted,
    TEXT_PRIMARY: BLUI_MAP_COLORS.dark.text.primary,
    TEXT_SECONDARY: BLUI_MAP_COLORS.dark.text.secondary,
    TEXT_WATER: BLUI_MAP_COLORS.dark.text.water,
    WATER_BODY: BLUI_MAP_COLORS.dark.water.body,
    WATER_HALO: BLUI_MAP_COLORS.dark.water.halo,
    WATER_HALO_STRONG: BLUI_MAP_COLORS.dark.water.haloStrong,
};

export const BLUI_DARK_STYLE = resolveMapStyleColors(dark as unknown as StyleSpecification, DARK_COLOR_TOKENS);
