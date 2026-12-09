import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: { position: 'absolute', left: 24, bottom: 40, flexDirection: 'row', alignItems: 'center', gap: 8 },
    button: {
        width: 36,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 4,
    },
    raised: {
        elevation: 3,
        shadowColor: '#000000',
        shadowOpacity: 0.2,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 2 },
    },
    zoom: { flexDirection: 'row', alignItems: 'center', borderRadius: 4 },
    label: { fontSize: 16 },
    zoomLabel: {
        width: 70,
        textAlign: 'center',
        fontSize: 14,
        fontFamily: 'OpenSans-Regular',
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderColor: '#e0e0e0',
        lineHeight: 36,
    },
});
