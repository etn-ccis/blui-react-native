import React, { JSX } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { LocationManager } from '@maplibre/maplibre-react-native';
import { MaterialIcons, type MaterialIconsIconName } from '@react-native-vector-icons/material-icons/static';
import { styles } from './styles';
import type { MapButtonsProps } from './types';

export const MapButtonAction = ({
    label,
    text,
    onPress,
    dark = false,
}: {
    label: string;
    text: string;
    onPress: () => void;
    dark?: boolean;
}): JSX.Element => (
    <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={[styles.button, { backgroundColor: dark ? '#263238' : '#ffffff' }]}
    >
        <Text style={[styles.label, { color: dark ? '#ffffff' : '#263238' }]}>{text}</Text>
    </Pressable>
);

export const MapButtons = ({
    camera,
    zoom,
    minZoom = 0,
    maxZoom = 22,
    onZoomChange,
    onMyLocationClick,
    onLayersClick,
    onFullScreenClick,
    onZoomInClick,
    onZoomOutClick,
    hideMyLocationButton,
    hideLayersButton,
    hideFullScreenButton,
    hideZoomButtons,
    isFullscreen,
    dark,
    startAdornment,
    endAdornment,
    style,
}: MapButtonsProps): JSX.Element => {
    const backgroundColor = dark ? '#263238' : '#ffffff';
    const color = dark ? '#ffffff' : '#353c44';
    const button = (
        label: string,
        icon: MaterialIconsIconName,
        action?: () => void,
        disabled = false,
        grouped = false
    ): JSX.Element => (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled: disabled || !action }}
            disabled={disabled || !action}
            onPress={action}
            style={[
                styles.button,
                !grouped && styles.raised,
                { backgroundColor, opacity: disabled || !action ? 0.4 : 1 },
            ]}
        >
            <MaterialIcons name={icon} size={24} color={color} />
        </Pressable>
    );
    const zoomBy = (delta: number): void => {
        const next = Math.max(minZoom, Math.min(maxZoom, zoom + delta));
        camera.current?.zoomTo(next);
        onZoomChange?.(next);
    };
    const locate = async (): Promise<void> => {
        try {
            if (!(await LocationManager.requestPermissions())) {
                Alert.alert('Location unavailable', 'Location permission is required.');
                return;
            }
            const position = await LocationManager.getCurrentPosition();
            if (!position) throw new Error('The device did not return a location.');
            camera.current?.flyTo({
                center: [position.coords.longitude, position.coords.latitude],
                zoom: Math.min(maxZoom, Math.max(zoom, 14)),
            });
        } catch (error) {
            console.error('Unable to locate the device:', error);
            Alert.alert('Location unavailable', 'Unable to determine the device location.');
        }
    };
    const percent =
        maxZoom > minZoom
            ? Math.round(((Math.max(minZoom, Math.min(maxZoom, zoom)) - minZoom) / (maxZoom - minZoom)) * 100)
            : 0;
    return (
        <View style={[styles.container, style]}>
            {startAdornment}
            {!hideMyLocationButton &&
                button(
                    'Go to my location',
                    'my-location',
                    onMyLocationClick ??
                        (() => {
                            void locate();
                        })
                )}
            {!hideLayersButton && button('Map layers', 'layers', onLayersClick)}
            {!hideFullScreenButton &&
                button(
                    isFullscreen ? 'Exit full screen' : 'Full screen',
                    isFullscreen ? 'fullscreen-exit' : 'fullscreen',
                    onFullScreenClick
                )}
            {!hideZoomButtons && (
                <View style={[styles.zoom, styles.raised, { backgroundColor }]}>
                    {button('Zoom out', 'zoom-out', onZoomOutClick ?? (() => zoomBy(-1)), zoom <= minZoom, true)}
                    <Text accessibilityLabel={`Zoom ${percent}%`} style={[styles.zoomLabel, { color }]}>
                        {percent}%
                    </Text>
                    {button('Zoom in', 'zoom-in', onZoomInClick ?? (() => zoomBy(1)), zoom >= maxZoom, true)}
                </View>
            )}
            {endAdornment}
        </View>
    );
};
