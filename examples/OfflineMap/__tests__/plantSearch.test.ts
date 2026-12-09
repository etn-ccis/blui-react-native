import { searchPlants } from '../src/offline/plantSearch';

test('finds the reference plants by name, locality and multilingual alias', () => {
    expect(searchPlants('ranjangaon')[0].id).toBe('ranjangaon');
    expect(searchPlants('अहमदनगर')[0].id).toBe('ahilyanagar');
    expect(searchPlants('EATON pune')[0].id).toBe('ranjangaon');
    expect(searchPlants('no such plant')).toEqual([]);
    expect(searchPlants('   ')).toEqual([]);
});
