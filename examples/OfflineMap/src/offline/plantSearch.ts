export type Plant = {
    id: string;
    name: string;
    locality: string;
    aliases: string[];
    coordinates: [number, number];
};

// Approximate locality coordinates from the reference PoC, not verified facility locations.
export const plants: Plant[] = [
    {
        id: 'ranjangaon',
        name: 'Eaton Ranjangaon manufacturing plant',
        locality: 'Ranjangaon, Pune district',
        aliases: ['Ranjangaon MIDC', 'Pune', 'रांजणगाव', 'पुणे'],
        coordinates: [74.2823883, 18.7867567],
    },
    {
        id: 'ahilyanagar',
        name: 'Eaton Ahilyanagar manufacturing plant',
        locality: 'Ahilyanagar (Ahmednagar)',
        aliases: ['Ahmednagar', 'Ahilya Nagar', 'अहिल्यानगर', 'अहमदनगर'],
        coordinates: [74.6840904, 19.1627634],
    },
];

const normalize = (value: string): string =>
    value
        .normalize('NFKC')
        .toLocaleLowerCase('en-IN')
        .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
        .trim();

export const searchPlants = (query: string): Plant[] => {
    const text = normalize(query);
    if (!text) return [];
    const tokens = text.split(/\s+/);
    return plants
        .filter((plant) =>
            tokens.every((token) => normalize([plant.name, plant.locality, ...plant.aliases].join(' ')).includes(token))
        )
        .sort((a, b) => {
            const score = (plant: Plant): number =>
                [plant.locality, ...plant.aliases].some((value) => normalize(value) === text)
                    ? 0
                    : normalize(plant.name).includes(text)
                      ? 1
                      : 2;
            return score(a) - score(b) || a.name.localeCompare(b.name);
        });
};
