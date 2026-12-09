import React, { JSX } from 'react';
import { Platform } from 'react-native';
import { Provider as ThemeProvider } from 'react-native-paper';
import { blue } from '@brightlayer-ui/react-native-themes';
import { OfflineMap } from './src/OfflineMap';
import { type BLUIPin, type SearchResultsProvider } from './src/components';
import { plants, searchPlants } from './src/offline/plantSearch';

const plantPins: BLUIPin[] = plants.map((plant) => ({
    id: plant.id,
    lngLat: plant.coordinates,
    title: plant.name,
    subtitle: `${plant.locality} · approximate`,
}));
const getPlantResults: SearchResultsProvider = async (query, limit, signal) => {
    if (signal.aborted) return [];
    return searchPlants(query)
        .slice(0, limit)
        .map((plant) => ({
            id: plant.id,
            place_name: plant.name,
            center: plant.coordinates,
        }));
};

const App = (): JSX.Element => (
    <ThemeProvider theme={blue}>
        <OfflineMap
            archiveSource={{
                type: 'url',
                url: `http://${Platform.OS === 'android' ? '127.0.0.1' : 'localhost'}:8082/india.pmtiles`,
            }}
            pins={plantPins}
            getSearchResults={getPlantResults}
            searchHintText="Search bundled plants"
        />
    </ThemeProvider>
);
export default App;
