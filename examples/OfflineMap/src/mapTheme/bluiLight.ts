import type { StyleSpecification } from '@maplibre/maplibre-react-native';
import light from './blui-light.json';
import { BLUI_MAP_COLORS } from './mapColors';
import { resolveMapStyleColors } from './resolveMapStyleColors';

const LIGHT_COLOR_TOKENS = {
    BOUNDARY_HALO: BLUI_MAP_COLORS.light.halo.lightStrong,
    BOUNDARY_PRIMARY: BLUI_MAP_COLORS.light.boundary.primary,
    BOUNDARY_SECONDARY: BLUI_MAP_COLORS.light.boundary.secondary,
    BOUNDARY_SECONDARY_LIGHT: BLUI_MAP_COLORS.light.boundary.secondaryLight,
    BUILDING_OUTLINE: BLUI_MAP_COLORS.light.building.outline,
    BUILDING_PRIMARY: BLUI_MAP_COLORS.light.building.primary,
    BUILDING_SECONDARY: BLUI_MAP_COLORS.light.building.secondary,
    FOG_COLOR: BLUI_MAP_COLORS.light.fog.color,
    FOG_HIGH: BLUI_MAP_COLORS.light.fog.high,
    FOG_SPACE: BLUI_MAP_COLORS.light.fog.space,
    FOG_SPACE_DARK: BLUI_MAP_COLORS.light.fog.spaceDark,
    FOG_SPACE_LIGHT: BLUI_MAP_COLORS.light.fog.spaceLight,
    HALO_LIGHT: BLUI_MAP_COLORS.light.halo.light,
    HALO_LIGHT_STRONG: BLUI_MAP_COLORS.light.halo.lightStrong,
    HALO_LIGHT_STRONG_TRANSPARENT: BLUI_MAP_COLORS.light.halo.lightStrongTransparent,
    HALO_WATER: BLUI_MAP_COLORS.light.halo.water,
    LAND_BACKGROUND: BLUI_MAP_COLORS.light.land.background,
    LAND_PARK: BLUI_MAP_COLORS.light.land.park,
    LAND_PARK_HALO: BLUI_MAP_COLORS.light.land.parkHalo,
    LAND_STRUCTURE: BLUI_MAP_COLORS.light.land.structure,
    LAND_STRUCTURE_HIGHLIGHT: BLUI_MAP_COLORS.light.land.structureHighlight,
    ROAD_PRIMARY: BLUI_MAP_COLORS.light.road.primary,
    ROAD_PRIMARY_LIGHT: BLUI_MAP_COLORS.light.road.primaryLight,
    ROAD_PEDESTRIAN: BLUI_MAP_COLORS.light.road.pedestrian,
    ROAD_SECONDARY_LIGHT: BLUI_MAP_COLORS.light.road.secondaryLight,
    ROAD_TERTIARY_LIGHT: BLUI_MAP_COLORS.light.road.tertiaryLight,
    ROAD_TEXT: BLUI_MAP_COLORS.light.road.text,
    TEXT_MUTED: BLUI_MAP_COLORS.light.text.muted,
    TEXT_PRIMARY: BLUI_MAP_COLORS.light.text.primary,
    TEXT_SECONDARY: BLUI_MAP_COLORS.light.text.secondary,
    TEXT_TERTIARY: BLUI_MAP_COLORS.light.text.tertiary,
    TEXT_WATER: BLUI_MAP_COLORS.light.text.water,
    WATER_BODY: BLUI_MAP_COLORS.light.water.body,
};

export const BLUI_LIGHT_STYLE = resolveMapStyleColors(light as unknown as StyleSpecification, LIGHT_COLOR_TOKENS);
