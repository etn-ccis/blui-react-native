import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    root: { alignItems: 'center', justifyContent: 'center' },
    ring: { position: 'absolute', borderWidth: 1, opacity: 0.3 },
    heading: { position: 'absolute', alignItems: 'center', justifyContent: 'flex-start' },
    beam: {
        width: 0,
        height: 0,
        borderLeftWidth: 11,
        borderRightWidth: 11,
        borderBottomWidth: 28,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        opacity: 0.35,
    },
    dot: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', elevation: 3 },
    dotRing: { width: 13, height: 13, borderRadius: 6.5, borderColor: '#ffffff', borderWidth: 3 },
});
