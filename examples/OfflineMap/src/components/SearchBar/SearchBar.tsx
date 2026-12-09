import React, { JSX, useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons/static';
import { styles } from './styles';
import type { GeocodingFeature, SearchBarProps } from './types';

export const SearchBar = ({
    camera,
    debounceMs = 300,
    limit = 5,
    getSearchResults,
    onSelectionChange,
    searchHintText = 'Search',
    disableClearButton,
    searchBarPlacement = 'left',
    dark,
    style,
    slotProps,
}: SearchBarProps): JSX.Element => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<GeocodingFeature[]>([]);
    const [searched, setSearched] = useState(false);
    const [error, setError] = useState(false);
    const controller = useRef<AbortController | null>(null);
    const skipSearch = useRef(false);
    const backgroundColor = dark ? '#263238' : '#ffffff';
    const color = dark ? '#ffffff' : '#353c44';
    const iconColor = dark ? '#ffffff' : '#646b74';

    useEffect(() => {
        if (skipSearch.current) {
            skipSearch.current = false;
            return;
        }
        const text = query.trim();
        setSearched(false);
        setError(false);
        if (text.length < 3) {
            setResults([]);
            return;
        }
        const request = new AbortController();
        controller.current = request;
        const timer = setTimeout(() => {
            void Promise.resolve()
                .then(() => getSearchResults(text, limit, request.signal))
                .then((features) => {
                    if (!request.signal.aborted) {
                        setResults(features.slice(0, limit));
                        setSearched(true);
                    }
                })
                .catch((searchError: unknown) => {
                    if (!request.signal.aborted) {
                        console.error('Unable to search offline places:', searchError);
                        setResults([]);
                        setError(true);
                    }
                });
        }, debounceMs);
        return () => {
            clearTimeout(timer);
            request.abort();
        };
    }, [query, debounceMs, limit, getSearchResults]);

    const select = (feature: GeocodingFeature): void => {
        controller.current?.abort();
        skipSearch.current = query !== feature.place_name;
        setQuery(feature.place_name);
        setResults([]);
        setSearched(false);
        onSelectionChange?.(feature);
        if (feature.bbox)
            camera?.current?.fitBounds(feature.bbox, { padding: { top: 40, right: 40, bottom: 40, left: 40 } });
        else camera?.current?.flyTo({ center: feature.center, zoom: 14 });
    };
    const placement =
        searchBarPlacement === 'center'
            ? { left: '10%' as const, right: '10%' as const }
            : searchBarPlacement === 'right'
              ? { left: 80, right: 16 }
              : undefined;
    return (
        <View style={[styles.container, placement, style]}>
            <View style={[styles.inputRow, { backgroundColor }]}>
                <MaterialIcons name="search" size={24} color={iconColor} style={styles.searchIcon} />
                <TextInput
                    {...slotProps?.input}
                    accessibilityLabel={searchHintText}
                    placeholder={searchHintText}
                    placeholderTextColor={iconColor}
                    value={query}
                    onChangeText={(text): void => {
                        controller.current?.abort();
                        setResults([]);
                        setQuery(text);
                    }}
                    style={[styles.input, { color }, slotProps?.input?.style]}
                />
                {!disableClearButton && (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Clear search"
                        style={styles.clear}
                        onPress={(): void => {
                            controller.current?.abort();
                            setQuery('');
                            setResults([]);
                            setSearched(false);
                            onSelectionChange?.(null);
                        }}
                    >
                        <MaterialIcons name="close" size={24} color={iconColor} />
                    </Pressable>
                )}
            </View>
            {results.map((feature) => (
                <Pressable
                    key={feature.id}
                    accessibilityRole="button"
                    onPress={(): void => select(feature)}
                    style={[styles.result, { backgroundColor }]}
                >
                    <Text style={[styles.resultText, { color }]}>{feature.place_name}</Text>
                </Pressable>
            ))}
            {(error || (searched && results.length === 0)) && (
                <Text accessibilityRole="alert" style={[styles.result, { color, backgroundColor }]}>
                    {error ? 'Unable to search offline places.' : 'No results found.'}
                </Text>
            )}
        </View>
    );
};
