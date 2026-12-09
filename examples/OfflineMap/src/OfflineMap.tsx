/**
 Copyright (c) 2021-present, Eaton

 All rights reserved.

 This code is licensed under the BSD-3 license found in the LICENSE file in the root directory of this source tree and at https://opensource.org/licenses/BSD-3-Clause.
 **/
import React, { JSX, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, StatusBar, StyleSheet, Text, View } from 'react-native';
import {
    Camera,
    LocationManager,
    Map,
    Marker,
    NetworkManager,
    UserLocation,
    useCurrentPosition,
    type CameraRef,
    type GeolocationPosition,
    type InitialViewState,
    type StyleSpecification,
} from '@maplibre/maplibre-react-native';
import {
    BLUIClusterLayer,
    GeolocationPin,
    MapButtons,
    SearchBar,
    type BLUIClusterLayerRef,
    type BLUIPin,
    type SearchResultsProvider,
} from './components';
import { createNativeOfflineStyle, type OfflineMapTheme } from './mapTheme/nativeOfflineStyle';
import {
    archiveSourceKey,
    prepareArchiveSource,
    type OfflineArchiveHeader,
    type OfflineArchiveSource,
} from './offline/archiveSource';
import { prepareGlyphs } from './offline/glyphs';

export type { OfflineArchiveSource } from './offline/archiveSource';

export type OfflineMapStyleOptions = {
    archiveUrl: string;
    glyphUrl: string;
    header: OfflineArchiveHeader;
};

export type OfflineMapProps = {
    theme?: OfflineMapTheme;
    /** Overrides the bundled glyph pack with an on-device glyph directory. */
    glyphDirectory?: string;
    createStyle?: (options: OfflineMapStyleOptions) => StyleSpecification;
    rasterTileSize?: number;
    initialViewState?: InitialViewState;
    pins?: BLUIPin[];
    getSearchResults?: SearchResultsProvider;
    searchHintText?: string;
} & ({ archiveSource: OfflineArchiveSource; archivePath?: never } | { archivePath: string; archiveSource?: never });

const noPins: BLUIPin[] = [];

const OfflineMapContent = ({
    archivePath,
    archiveSource,
    theme = 'light',
    glyphDirectory,
    createStyle,
    rasterTileSize = 256,
    initialViewState,
    pins = noPins,
    getSearchResults,
    searchHintText = 'Search',
}: OfflineMapProps): JSX.Element => {
    const source: OfflineArchiveSource = archiveSource ?? { type: 'file', path: archivePath };
    const sourceKey = archiveSourceKey(source);
    const camera = useRef<CameraRef>(null);
    const clusters = useRef<BLUIClusterLayerRef>(null);
    const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [resources, setResources] = useState<OfflineMapStyleOptions | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [zoom, setZoom] = useState(0);
    const [showLocation, setShowLocation] = useState(false);
    const [initialPosition, setInitialPosition] = useState<GeolocationPosition>();
    const [fullscreen, setFullscreen] = useState(false);
    const position = useCurrentPosition({ enabled: showLocation }) ?? initialPosition;

    useEffect(() => {
        let active = true;
        let archive: ReturnType<typeof prepareArchiveSource> | undefined;
        // Allow local/ADB archive URLs even when Android reports no internet.
        NetworkManager.setConnected(true);
        const prepare = async (): Promise<OfflineMapStyleOptions> => {
            archive = prepareArchiveSource(source);
            const [info, glyphUrl] = await Promise.all([archive.ready, prepareGlyphs(glyphDirectory)]);
            return { ...info, glyphUrl };
        };
        void prepare()
            .then((prepared) => {
                if (!active) return;
                setZoom(prepared.header.centerZoom);
                setResources(prepared);
            })
            .catch((startupError: unknown) => {
                if (!active) return;
                archive?.close();
                console.error('Unable to start the offline map:', startupError);
                if (active) setError(startupError instanceof Error ? startupError.message : String(startupError));
            });
        return () => {
            active = false;
            archive?.close();
            if (refreshTimer.current) clearTimeout(refreshTimer.current);
        };
    }, [sourceKey, glyphDirectory]);

    const scheduleClusterRefresh = useCallback((): void => {
        if (refreshTimer.current) clearTimeout(refreshTimer.current);
        refreshTimer.current = setTimeout(() => clusters.current?.refresh(), 250);
    }, []);
    const mapStyle = useMemo((): StyleSpecification | null => {
        if (!resources) return null;
        const { header, archiveUrl, glyphUrl } = resources;
        if (createStyle) return createStyle(resources);
        if (header.tileType === 1) {
            return createNativeOfflineStyle(theme, archiveUrl, glyphUrl, {
                minzoom: header.minZoom,
                maxzoom: header.maxZoom,
            });
        }
        return {
            version: 8,
            glyphs: glyphUrl,
            sources: {
                offline: {
                    type: 'raster',
                    url: archiveUrl,
                    minzoom: header.minZoom,
                    maxzoom: header.maxZoom,
                    tileSize: rasterTileSize,
                },
            },
            layers: [{ id: 'offline-raster', type: 'raster', source: 'offline' }],
        };
    }, [resources, createStyle, rasterTileSize, theme]);
    const displayError = error;
    const maxZoom = Math.max(22, resources?.header.maxZoom ?? 0, resources?.header.centerZoom ?? 0);
    const selectPin = (pin: BLUIPin): void => {
        camera.current?.flyTo({ center: pin.lngLat, zoom: Math.min(maxZoom, 14) });
    };
    const locate = async (): Promise<void> => {
        try {
            if (!(await LocationManager.requestPermissions())) {
                Alert.alert('Location unavailable', 'Location permission is required to show your position.');
                return;
            }
            const current = await LocationManager.getCurrentPosition();
            if (!current) throw new Error('The device did not return a location.');
            setInitialPosition(current);
            setShowLocation(true);
            camera.current?.flyTo({
                center: [current.coords.longitude, current.coords.latitude],
                zoom: Math.max(zoom, 14),
            });
        } catch (locationError) {
            console.error('Unable to locate the device:', locationError);
            Alert.alert('Location unavailable', 'Unable to determine the device location.');
        }
    };
    return (
        <View style={styles.screen}>
            <StatusBar hidden={fullscreen} />
            {displayError ? (
                <View style={styles.message}>
                    <Text accessibilityRole="alert">{displayError}</Text>
                    <Text>See the OfflineMap README for device setup.</Text>
                </View>
            ) : !resources || !mapStyle ? (
                <View style={styles.message}>
                    <Text>Opening offline map...</Text>
                </View>
            ) : (
                <View style={styles.mapContainer}>
                    <Map
                        style={styles.map}
                        mapStyle={mapStyle}
                        onRegionIsChanging={(event): void => {
                            setZoom(event.nativeEvent.zoom);
                        }}
                        onRegionDidChange={(event): void => {
                            setZoom(event.nativeEvent.zoom);
                            scheduleClusterRefresh();
                        }}
                        onDidFinishRenderingMapFully={scheduleClusterRefresh}
                        onDidFailLoadingMap={(): void => setError('MapLibre could not load the offline map style.')}
                        scaleBar
                    >
                        <Camera
                            ref={camera}
                            minZoom={0}
                            maxZoom={maxZoom}
                            initialViewState={
                                initialViewState ??
                                (resources.header.minLon < resources.header.maxLon &&
                                resources.header.minLat < resources.header.maxLat
                                    ? {
                                          bounds: [
                                              resources.header.minLon,
                                              resources.header.minLat,
                                              resources.header.maxLon,
                                              resources.header.maxLat,
                                          ],
                                      }
                                    : {
                                          center: [resources.header.centerLon, resources.header.centerLat],
                                          zoom: resources.header.centerZoom,
                                      })
                            }
                        />
                        {showLocation && position && (
                            <>
                                <UserLocation accuracy />
                                <Marker
                                    id="current-location"
                                    lngLat={[position.coords.longitude, position.coords.latitude]}
                                >
                                    <GeolocationPin
                                        accuracyRingVisible={false}
                                        heading={position.coords.heading ?? 0}
                                        headingVisible={position.coords.heading !== null}
                                    />
                                </Marker>
                            </>
                        )}
                        <BLUIClusterLayer
                            ref={clusters}
                            id="offline-pins"
                            camera={camera}
                            pins={pins}
                            variant="marker-with-title"
                            onPinClick={selectPin}
                            backgroundColor={theme === 'dark' ? '#263238' : '#ffffff'}
                            textColor={theme === 'dark' ? '#ffffff' : '#353c44'}
                        />
                    </Map>
                    {getSearchResults && (
                        <SearchBar
                            camera={camera}
                            getSearchResults={getSearchResults}
                            searchHintText={searchHintText}
                            dark={theme === 'dark'}
                        />
                    )}
                    <MapButtons
                        camera={camera}
                        dark={theme === 'dark'}
                        zoom={zoom}
                        minZoom={0}
                        maxZoom={maxZoom}
                        onZoomChange={setZoom}
                        onMyLocationClick={(): void => {
                            void locate();
                        }}
                        hideLayersButton
                        isFullscreen={fullscreen}
                        onFullScreenClick={(): void => setFullscreen(!fullscreen)}
                    />
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    screen: { flex: 1 },
    mapContainer: { flex: 1 },
    map: { flex: 1 },
    message: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
});

export const OfflineMap = (props: OfflineMapProps): JSX.Element => (
    <OfflineMapContent
        key={`${archiveSourceKey(props.archiveSource ?? { type: 'file', path: props.archivePath })}\0${
            props.glyphDirectory ?? ''
        }`}
        {...props}
    />
);
