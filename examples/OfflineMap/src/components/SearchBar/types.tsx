import type { RefObject } from 'react';
import type { StyleProp, TextInputProps, ViewStyle } from 'react-native';
import type { CameraRef } from '@maplibre/maplibre-react-native';

export type GeocodingFeature = {
    id: string;
    place_name: string;
    center: [number, number];
    bbox?: [number, number, number, number];
    subtitle?: string;
};
export type SearchResultsProvider = (query: string, limit: number, signal: AbortSignal) => Promise<GeocodingFeature[]>;
export type SearchBarPlacement = 'left' | 'center' | 'right';
export type SearchBarSlotProps = { input?: TextInputProps };
export type SearchBarProps = {
    camera?: RefObject<CameraRef | null>;
    debounceMs?: number;
    limit?: number;
    getSearchResults: SearchResultsProvider;
    onSelectionChange?: (feature: GeocodingFeature | null) => void;
    searchHintText?: string;
    disableClearButton?: boolean;
    searchBarPlacement?: SearchBarPlacement;
    dark?: boolean;
    style?: StyleProp<ViewStyle>;
    slotProps?: SearchBarSlotProps;
};
