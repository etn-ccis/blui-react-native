import React, { JSX } from 'react';
import { View } from 'react-native';
import type { GeolocationPinProps } from './types';
import { styles } from './styles';

export const GeolocationPin = ({
    accuracyRingVisible = true,
    color = '#007bc1',
    heading = 0,
    headingVisible = true,
    ringRadius = 16,
    size = 64,
    slotProps = {},
    style,
}: GeolocationPinProps): JSX.Element => (
    <View accessibilityLabel="Current location" style={[styles.root, { width: size, height: size }, style]}>
        {accuracyRingVisible && (
            <View
                style={[
                    styles.ring,
                    {
                        width: ringRadius * 2,
                        height: ringRadius * 2,
                        borderRadius: ringRadius,
                        backgroundColor: color,
                        borderColor: color,
                    },
                    slotProps.ring,
                ]}
            />
        )}
        {headingVisible && (
            <View
                style={[
                    styles.heading,
                    { width: size, height: size, transform: [{ rotate: `${heading}deg` }] },
                    slotProps.heading,
                ]}
            >
                <View style={[styles.beam, { borderBottomColor: color }]} />
            </View>
        )}
        <View style={[styles.dot, { backgroundColor: color }, slotProps.dot]}>
            <View style={[styles.dotRing, slotProps.dotRing]} />
        </View>
    </View>
);
