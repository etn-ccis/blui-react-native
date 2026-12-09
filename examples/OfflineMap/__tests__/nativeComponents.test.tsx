import React, { createRef } from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { TextInput } from 'react-native';
import type { CameraRef, GeoJSONSourceRef } from '@maplibre/maplibre-react-native';
import { MapButtons } from '../src/components/MapButtons';
import { SearchBar, type GeocodingFeature } from '../src/components/SearchBar';
import { BLUIClusterLayer, type BLUIClusterLayerRef, type BLUIPin } from '../src/components/pin-and-cluster';

const mockGetData = jest.fn();
const mockExpansionZoom = jest.fn();

jest.mock('@maplibre/maplibre-react-native', () => {
    const ReactModule = jest.requireActual<typeof import('react')>('react');
    return {
        GeoJSONSource: ReactModule.forwardRef(
            (props: { children: React.ReactNode }, ref: React.Ref<GeoJSONSourceRef>) => {
                ReactModule.useImperativeHandle(ref, () => ({
                    getData: mockGetData,
                    getClusterExpansionZoom: mockExpansionZoom,
                }));
                return ReactModule.createElement('mockGeoJSONSource', props, props.children);
            }
        ),
        Layer: (props: { children?: React.ReactNode }) => ReactModule.createElement('mockLayer', props, props.children),
        Marker: (props: { children?: React.ReactNode }) =>
            ReactModule.createElement('mockMarker', props, props.children),
    };
});

const flush = async (): Promise<void> => {
    await act(async () => {
        await Promise.resolve();
    });
};

describe('native map controls', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
    });
    afterEach(() => jest.useRealTimers());

    it('zooms with bounds and delegates fullscreen', async () => {
        const zoomTo = jest.fn();
        const onZoomChange = jest.fn();
        const fullScreen = jest.fn();
        const camera = { current: { zoomTo } } as unknown as React.RefObject<CameraRef>;
        let renderer!: ReactTestRenderer.ReactTestRenderer;
        await act(async () => {
            renderer = ReactTestRenderer.create(
                <MapButtons
                    camera={camera}
                    zoom={19.5}
                    minZoom={3}
                    maxZoom={20}
                    onZoomChange={onZoomChange}
                    onFullScreenClick={fullScreen}
                />
            );
        });
        const button = (label: string): ReactTestRenderer.ReactTestInstance =>
            renderer.root.find(
                (node) => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function'
            );
        await act(async () => {
            button('Zoom in').props.onPress();
            button('Full screen').props.onPress();
        });
        expect(zoomTo).toHaveBeenCalledWith(20);
        expect(onZoomChange).toHaveBeenCalledWith(20);
        expect(fullScreen).toHaveBeenCalledTimes(1);
        await act(async () => {
            renderer.unmount();
        });
    });

    it('discards stale search results, moves to a selected feature, and clears', async () => {
        let resolveFirst: (results: GeocodingFeature[]) => void = () => undefined;
        const feature: GeocodingFeature = { id: '2', place_name: 'Pune plant', center: [73.8, 18.5] };
        const provider = jest.fn((query: string) =>
            query === 'old'
                ? new Promise<GeocodingFeature[]>((resolve) => {
                      resolveFirst = resolve;
                  })
                : Promise.resolve([feature])
        );
        const flyTo = jest.fn();
        const selected = jest.fn();
        const camera = { current: { flyTo } } as unknown as React.RefObject<CameraRef>;
        let renderer!: ReactTestRenderer.ReactTestRenderer;
        await act(async () => {
            renderer = ReactTestRenderer.create(
                <SearchBar camera={camera} getSearchResults={provider} onSelectionChange={selected} debounceMs={10} />
            );
        });
        await act(async () => {
            renderer.root.findByType(TextInput).props.onChangeText('old');
        });
        await act(async () => {
            jest.advanceTimersByTime(10);
        });
        await act(async () => {
            renderer.root.findByType(TextInput).props.onChangeText('pune');
        });
        await act(async () => {
            jest.advanceTimersByTime(10);
        });
        await flush();
        await act(async () => {
            resolveFirst([{ id: 'old', place_name: 'Old result', center: [0, 0] }]);
        });
        expect(
            renderer.root.findAll(
                (item) =>
                    typeof item.props.onPress === 'function' &&
                    item.props.accessibilityRole === 'button' &&
                    item.props.accessibilityLabel !== 'Clear search'
            )
        ).toHaveLength(1);
        await act(async () => {
            renderer.root
                .find(
                    (item) =>
                        typeof item.props.onPress === 'function' &&
                        item.props.accessibilityRole === 'button' &&
                        item.props.accessibilityLabel !== 'Clear search'
                )
                .props.onPress();
        });
        expect(flyTo).toHaveBeenCalledWith({ center: feature.center, zoom: 14 });
        expect(selected).toHaveBeenCalledWith(feature);
        await act(async () => {
            renderer.root
                .find(
                    (item) =>
                        typeof item.props.onPress === 'function' && item.props.accessibilityLabel === 'Clear search'
                )
                .props.onPress();
        });
        expect(selected).toHaveBeenLastCalledWith(null);
        await act(async () => {
            renderer.unmount();
        });
    });

    it('renders only unclustered native pins and expands clusters', async () => {
        const pins: BLUIPin[] = [
            { id: 'one', title: 'One', lngLat: [73, 18] },
            { id: 'two', title: 'Two', lngLat: [74, 19] },
        ];
        mockGetData.mockResolvedValue({
            type: 'FeatureCollection',
            features: [{ properties: { index: 1 } }, { properties: { index: 1 } }],
        });
        mockExpansionZoom.mockResolvedValue(12);
        const easeTo = jest.fn();
        const camera = { current: { easeTo } } as unknown as React.RefObject<CameraRef>;
        const ref = createRef<BLUIClusterLayerRef>();
        const onPinClick = jest.fn();
        let renderer!: ReactTestRenderer.ReactTestRenderer;
        await act(async () => {
            renderer = ReactTestRenderer.create(
                <BLUIClusterLayer ref={ref} camera={camera} pins={pins} onPinClick={onPinClick} />
            );
        });
        await act(async () => {
            ref.current!.refresh();
        });
        expect(
            renderer.root.findAll(
                (node) => node.props.accessibilityLabel === 'Two' && typeof node.props.onPress === 'function'
            )
        ).toHaveLength(1);
        await act(async () => {
            renderer.root
                .find((node) => node.props.accessibilityLabel === 'Two' && typeof node.props.onPress === 'function')
                .props.onPress();
        });
        expect(onPinClick).toHaveBeenCalledWith(pins[1]);
        const source = renderer.root.findAll(
            (node) => node.props.id === 'blui-cluster-source' && typeof node.props.onPress === 'function'
        )[0];
        await act(async () => {
            source.props.onPress({
                stopPropagation: jest.fn(),
                nativeEvent: {
                    features: [{ geometry: { type: 'Point', coordinates: [73, 18] }, properties: { cluster_id: 7 } }],
                },
            });
        });
        expect(easeTo).toHaveBeenCalledWith({ center: [73, 18], zoom: 12 });
        await act(async () => {
            renderer.unmount();
        });
    });
});
