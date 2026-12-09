import type { ReactNode, RefObject } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { CameraRef } from '@maplibre/maplibre-react-native';

export type MapButtonsProps = {
    camera: RefObject<CameraRef | null>;
    zoom: number;
    minZoom?: number;
    maxZoom?: number;
    onZoomChange?: (zoom: number) => void;
    onMyLocationClick?: () => void;
    onLayersClick?: () => void;
    onFullScreenClick?: () => void;
    onZoomInClick?: () => void;
    onZoomOutClick?: () => void;
    hideMyLocationButton?: boolean;
    hideLayersButton?: boolean;
    hideFullScreenButton?: boolean;
    hideZoomButtons?: boolean;
    isFullscreen?: boolean;
    dark?: boolean;
    startAdornment?: ReactNode;
    endAdornment?: ReactNode;
    style?: StyleProp<ViewStyle>;
};
