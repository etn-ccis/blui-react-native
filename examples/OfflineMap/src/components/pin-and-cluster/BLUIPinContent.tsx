import React, { JSX } from 'react';
import { Text, View } from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons/static';
import Svg, { Path } from 'react-native-svg';
import type { BLUIPinContentProps } from './types';
import { styles } from './styles';

export const BLUIPinContent = ({
    backgroundColor,
    color,
    icon,
    subtitle,
    textColor,
    title,
    variant,
    style,
}: BLUIPinContentProps): JSX.Element => {
    const glyph = icon ?? <MaterialIcons name="domain" size={24} color={backgroundColor} />;
    const label = title ? (
        <View style={variant === 'pin' ? styles.pinLabel : styles.label}>
            <Text numberOfLines={1} style={[styles.title, { color: textColor }]}>
                {title}
            </Text>
            {subtitle && (
                <Text numberOfLines={1} style={[styles.subtitle, { color: textColor }]}>
                    {subtitle}
                </Text>
            )}
        </View>
    ) : null;
    if (variant === 'pin') {
        return (
            <View style={[styles.pin, style]}>
                <Svg width={45} height={64} viewBox="0 0 45 64" style={styles.pinShape}>
                    <Path
                        d="M22.5 0C10.1 0 0 10.1 0 22.5 0 39.4 22.5 64 22.5 64S45 39.4 45 22.5C45 10.1 34.9 0 22.5 0Z"
                        fill={color}
                    />
                </Svg>
                <View style={styles.pinIcon}>{glyph}</View>
                {label}
            </View>
        );
    }
    return (
        <View style={[styles.root, style]}>
            <View style={[styles.bubble, { backgroundColor }]}>
                <View style={[styles.icon, { backgroundColor: color }]}>{glyph}</View>
                {variant === 'marker-with-title' && label}
            </View>
            <View style={[styles.leader, { backgroundColor: color }]} />
            <View style={[styles.dotOuter, { backgroundColor: `${color}66` }]}>
                <View style={[styles.dot, { backgroundColor: color }]} />
            </View>
        </View>
    );
};
