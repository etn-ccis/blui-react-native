import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: { position: 'absolute', top: 16, left: 16, width: 300, maxWidth: '90%', zIndex: 2 },
    inputRow: {
        height: 40,
        borderRadius: 4,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 3,
        shadowColor: '#000000',
        shadowOpacity: 0.2,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 2 },
    },
    searchIcon: { marginLeft: 16, marginRight: 8 },
    input: { flex: 1, height: 40, padding: 0, fontSize: 16, fontFamily: 'OpenSans-Regular' },
    clear: { height: 34, width: 34, marginHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
    result: {
        marginTop: 4,
        width: 360,
        maxWidth: '100%',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 4,
        elevation: 3,
    },
    resultText: { fontSize: 14, fontFamily: 'OpenSans-Regular', color: '#353c44' },
});
