import type { StyleProp, ViewStyle } from 'react-native';

export type GeolocationPinSlotProps = {
    ring?: StyleProp<ViewStyle>;
    heading?: StyleProp<ViewStyle>;
    dot?: StyleProp<ViewStyle>;
    dotRing?: StyleProp<ViewStyle>;
};
export type GeolocationPinProps = {
    accuracyRingVisible?: boolean;
    color?: string;
    heading?: number;
    headingVisible?: boolean;
    ringRadius?: number;
    size?: number;
    slotProps?: GeolocationPinSlotProps;
    style?: StyleProp<ViewStyle>;
};
