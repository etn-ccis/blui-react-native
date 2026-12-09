import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    root: { alignItems: 'center' },
    bubble: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 32,
        padding: 8,
        elevation: 2,
        shadowColor: '#000000',
        shadowOpacity: 0.2,
        shadowRadius: 2,
        shadowOffset: { width: 0, height: 2 },
    },
    icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    iconText: { fontSize: 24, fontWeight: '600' },
    label: { paddingHorizontal: 16, flexShrink: 1 },
    title: { fontSize: 20, fontWeight: '600', lineHeight: 27 },
    subtitle: { fontSize: 16, lineHeight: 22 },
    leader: { width: 1, height: 28 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    dotOuter: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: -4 },
    pin: { width: 45, height: 64, alignItems: 'center' },
    pinShape: {
        position: 'absolute',
        top: 0,
    },
    pinIcon: { marginTop: 8, width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
    pinLabel: { position: 'absolute', left: 54, top: 8, width: 200 },
});
