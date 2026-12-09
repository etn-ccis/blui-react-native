export const BLUI_MAP_COLORS = {
    dark: {
        boundary: {
            // National and administrative boundary lines at high contrast.
            light: '#ffffff',
            // Muted administrative boundary background at lower zoom levels.
            muted: '#9a9b9e',
            // Primary country/state boundary lines.
            primary: '#727e84',
            // Secondary boundary background lines.
            secondary: '#9ca5a9',
            // Disputed boundary lines.
            disputed: 'hsl(169, 2%, 51%)',
        },
        building: {
            // Dark building fill at high zoom.
            dark: '#172d4f',
            // Building fill at the start of the zoom range.
            primary: '#254079',
        },
        fog: {
            // Globe fog color near the horizon.
            color: '#1f425c',
            // Globe fog high color.
            high: '#061f47',
            // Globe space/background color.
            space: '#031420',
        },
        land: {
            // Base land/background surface.
            background: '#1c2a40',
            // National park and park-like land fill.
            park: '#295f49',
            // Land structure fill at the start of the zoom range.
            structure: '#3e5d7e',
            // Land-use fill at the highest zoom range.
            structureDeep: '#153d48',
            // Land-use fill at the start of the zoom range.
            structureDark: '#1c4854',
        },
        road: {
            // Dark road surface at high zoom.
            dark: '#3e5a77',
            // Light road/bridge surface.
            light: '#476789',
            // Secondary road surface.
            secondary: '#354e69',
            // Tunnel road surface.
            tunnel: '#314c68',
        },
        text: {
            // Dark text halo and building outline.
            halo: '#000000',
            // Light text used for airport labels.
            light: '#abd7e1',
            // Muted natural-feature label text.
            muted: 'hsl(202, 0%, 66%)',
            // Primary place and point-of-interest label text.
            primary: '#e8eaea',
            // Secondary natural-feature/park label text.
            secondary: '#97b3a8',
            // Water feature label text.
            water: '#80afd5',
        },
        water: {
            // Water body and waterway base fill.
            body: '#00102e',
            // Water label halo at normal zoom.
            halo: 'rgba(0, 0, 0, 0.5)',
            // Water label halo at low zoom.
            haloStrong: 'rgba(0, 0, 0, 0.75)',
        },
    },
    light: {
        boundary: {
            // Primary country/state boundary lines.
            primary: '#727e84',
            // Secondary administrative boundary lines.
            secondary: '#9ca5a9',
            // Light boundary background at higher zoom.
            secondaryLight: 'hsl(169, 14%, 94%)',
        },
        building: {
            // Building outline at high zoom.
            outline: 'hsl(187, 19%, 82%)',
            // Building fill at the start of the zoom range.
            primary: 'hsl(187, 26%, 90%)',
            // Building fill at the highest zoom range.
            secondary: 'hsl(187, 22%, 90%)',
        },
        fog: {
            // Globe fog color.
            color: 'hsl(205, 76%, 90%)',
            // Globe fog high color.
            high: 'hsl(205, 76%, 78%)',
            // Globe space color.
            space: 'hsl(205, 76%, 10%)',
            // Dark globe space transition color.
            spaceDark: 'hsl(205, 76%, 5%)',
            // Light globe space transition color.
            spaceLight: 'hsl(57, 99%, 99%)',
        },
        halo: {
            // Light road/text halo.
            light: 'hsl(171, 38%, 100%)',
            // Strong light halo for labels.
            lightStrong: 'hsl(187, 34%, 100%)',
            // Transparent strong halo for low-zoom labels.
            lightStrongTransparent: 'hsla(187, 34%, 100%, 0.75)',
            // Water label halo.
            water: 'hsla(187, 26%, 100%, 0.5)',
        },
        land: {
            // Base land/background surface.
            background: '#e0e9ee',
            // National park and park-like land fill.
            park: '#c6dcc2',
            // National park label halo.
            parkHalo: 'hsl(133, 26%, 100%)',
            // Land structure fill at the start of the zoom range.
            structure: '#c1d7c6',
            // Land structure fill at the highest zoom range.
            structureHighlight: '#e5f5e9',
        },
        road: {
            // Pedestrian road surface.
            pedestrian: 'hsl(187, 28%, 100%)',
            // Primary road surface.
            primary: '#e0ebe3',
            // Primary road surface at high zoom.
            primaryLight: 'hsl(135, 14%, 88%)',
            // Secondary road surface.
            secondaryLight: 'hsl(171, 38%, 97%)',
            // Tertiary road surface.
            tertiaryLight: 'hsl(171, 38%, 93%)',
            // Road label text.
            text: '#4d7e9c',
        },
        text: {
            // Primary place and point-of-interest label text.
            primary: '#424e54',
            // Park and natural-feature label text.
            secondary: '#4d7e6a',
            // Park label text at high zoom.
            tertiary: '#6d9485',
            // Muted natural-feature label text.
            muted: 'hsl(202, 0%, 66%)',
            // Water feature label text.
            water: '#2676b8',
        },
        water: {
            // Water body and waterway base fill.
            body: '#b3cfe6',
        },
    },
} as const;
