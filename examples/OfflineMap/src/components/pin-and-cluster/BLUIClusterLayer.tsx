import React, { forwardRef, JSX, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Alert, Pressable } from 'react-native';
import { GeoJSONSource, Layer, Marker, type GeoJSONSourceRef } from '@maplibre/maplibre-react-native';
import type { FeatureCollection, Point } from 'geojson';
import { BLUIPinContent } from './BLUIPinContent';
import type { BLUIClusterLayerProps, BLUIClusterLayerRef } from './types';

export const BLUIClusterLayer = forwardRef<BLUIClusterLayerRef, BLUIClusterLayerProps>(
    (
        {
            camera,
            backgroundColor = '#ffffff',
            clusterMaxZoom = 14,
            clusterRadius = 60,
            color = '#005eb8',
            icon,
            id = 'blui-cluster',
            onClusterClick,
            onPinClick,
            onError,
            pins,
            textColor = '#353c44',
            variant = 'marker',
        },
        ref
    ): JSX.Element => {
        const source = useRef<GeoJSONSourceRef>(null);
        const generation = useRef(0);
        const clusterRequest = useRef(0);
        const [indices, setIndices] = useState<number[]>([]);
        const data = useMemo<FeatureCollection<Point, { index: number }>>(
            () => ({
                type: 'FeatureCollection',
                features: pins.map((pin, index) => ({
                    type: 'Feature',
                    properties: { index },
                    geometry: { type: 'Point', coordinates: pin.lngLat },
                })),
            }),
            [pins]
        );
        const reportError = useCallback(
            (error: unknown): void => {
                const failure = error instanceof Error ? error : new Error(String(error));
                console.error('Unable to update map clusters:', failure);
                if (onError) onError(failure);
                else Alert.alert('Map error', 'Unable to update map clusters.');
            },
            [onError]
        );
        const refresh = useCallback((): void => {
            if (!source.current) return;
            const current = ++generation.current;
            void source.current
                .getData(['!', ['has', 'point_count']])
                .then((collection) => {
                    if (generation.current !== current) return;
                    const next = [
                        ...new Set(
                            collection.features
                                .map((feature) => feature.properties?.index)
                                .filter(
                                    (index): index is number =>
                                        typeof index === 'number' && index >= 0 && index < pins.length
                                )
                        ),
                    ].sort((a, b) => a - b);
                    setIndices((previous) =>
                        previous.length === next.length && previous.every((value, i) => value === next[i])
                            ? previous
                            : next
                    );
                })
                .catch((error: unknown) => {
                    if (generation.current === current) reportError(error);
                });
        }, [pins, reportError]);
        useImperativeHandle(ref, () => ({ refresh }), [refresh]);
        useEffect(() => {
            setIndices([]);
            return () => {
                generation.current += 1;
                clusterRequest.current += 1;
            };
        }, [data]);

        return (
            <>
                <GeoJSONSource
                    id={`${id}-source`}
                    ref={source}
                    data={data}
                    cluster
                    clusterRadius={clusterRadius}
                    clusterMaxZoom={clusterMaxZoom}
                    onPress={(event): void => {
                        event.stopPropagation();
                        const feature = event.nativeEvent.features[0];
                        if (!feature || feature.geometry.type !== 'Point') return;
                        const clusterId = feature.properties?.cluster_id;
                        if (typeof clusterId !== 'number' || !source.current) return;
                        const [lng, lat] = feature.geometry.coordinates;
                        const center: [number, number] = [lng, lat];
                        const request = ++clusterRequest.current;
                        void source.current
                            .getClusterExpansionZoom(clusterId)
                            .then((zoom) => {
                                if (request !== clusterRequest.current) return;
                                onClusterClick?.(clusterId, center);
                                camera.current?.easeTo({ center, zoom });
                            })
                            .catch((error: unknown) => {
                                if (request === clusterRequest.current) reportError(error);
                            });
                    }}
                >
                    <Layer
                        id={`${id}-clusters`}
                        type="circle"
                        filter={['has', 'point_count']}
                        paint={{
                            'circle-color': color,
                            'circle-radius': ['step', ['get', 'point_count'], 24, 10, 32, 100, 44],
                            'circle-stroke-width': 4,
                            'circle-stroke-color': backgroundColor,
                        }}
                    />
                    <Layer
                        id={`${id}-cluster-count`}
                        type="symbol"
                        filter={['has', 'point_count']}
                        layout={{
                            'text-field': ['to-string', ['get', 'point_count']],
                            'text-font': ['Open Sans Regular'],
                            'text-size': 16,
                            'text-allow-overlap': true,
                        }}
                        paint={{ 'text-color': backgroundColor }}
                    />
                </GeoJSONSource>
                {indices.map((index) => {
                    const pin = pins[index];
                    if (!pin) return null;
                    return (
                        <Marker
                            key={pin.id ?? index}
                            id={`${id}-pin-${pin.id ?? index}`}
                            lngLat={pin.lngLat}
                            anchor="bottom"
                            offset={pin.anchorOffset}
                        >
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={pin.title ?? 'Map pin'}
                                onPress={(): void => onPinClick?.(pin)}
                            >
                                {pin.content ?? (
                                    <BLUIPinContent
                                        backgroundColor={pin.backgroundColor ?? backgroundColor}
                                        color={pin.color ?? color}
                                        icon={pin.icon ?? icon}
                                        subtitle={pin.subtitle}
                                        textColor={pin.textColor ?? textColor}
                                        title={pin.title}
                                        variant={pin.variant ?? variant}
                                    />
                                )}
                            </Pressable>
                        </Marker>
                    );
                })}
            </>
        );
    }
);
BLUIClusterLayer.displayName = 'BLUIClusterLayer';
