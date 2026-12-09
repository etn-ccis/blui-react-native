import type { ReactNode, RefObject } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { CameraRef } from '@maplibre/maplibre-react-native';

export type BLUIPinVariant = 'marker' | 'marker-with-title' | 'pin';
export type BLUIPinContentProps = {
    backgroundColor: string;
    color: string;
    icon?: ReactNode;
    subtitle?: string;
    textColor: string;
    title?: string;
    variant: BLUIPinVariant;
    style?: StyleProp<ViewStyle>;
};
export type BLUIPin = {
    id?: string;
    anchorOffset?: [number, number];
    backgroundColor?: string;
    color?: string;
    content?: ReactNode;
    icon?: ReactNode;
    lngLat: [number, number];
    subtitle?: string;
    textColor?: string;
    title?: string;
    variant?: BLUIPinVariant;
};
export type BLUIClusterLayerRef = { refresh: () => void };
export type BLUIClusterLayerProps = {
    camera: RefObject<CameraRef | null>;
    backgroundColor?: string;
    clusterMaxZoom?: number;
    clusterRadius?: number;
    color?: string;
    icon?: ReactNode;
    id?: string;
    onClusterClick?: (clusterId: number, center: [number, number]) => void;
    onPinClick?: (pin: BLUIPin) => void;
    onError?: (error: Error) => void;
    pins: BLUIPin[];
    textColor?: string;
    variant?: BLUIPinVariant;
};
