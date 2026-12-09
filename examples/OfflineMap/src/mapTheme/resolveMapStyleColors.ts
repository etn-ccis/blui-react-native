import type { StyleSpecification } from '@maplibre/maplibre-react-native';

export const resolveMapStyleColors = <T extends StyleSpecification>(style: T, colors: Record<string, string>): T => {
    const serializedStyle = JSON.stringify(style);
    const resolvedStyle = serializedStyle.replace(/__BLUI_COLOR_([A-Z0-9_]+)__/g, (_match, token: string) => {
        const color = colors[token];
        return color ?? _match;
    });

    return JSON.parse(resolvedStyle) as T;
};
