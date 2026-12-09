// @/ui/SwipeActionSlide.tsx
// one button behind a swipeable card (snooze, skip, pin, delete...). it slides in
// from the right as the card is swiped open, so the buttons don't just pop in
import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, { interpolate, SharedValue, useAnimatedStyle } from 'react-native-reanimated';

interface SwipeActionSlideProps {
    // how far open the swipe is, from 0 (closed) to 1 (fully open). comes from renderRightActions
    progress: SharedValue<number>;
    // how far to the right the button starts before it slides in, in points.
    // buttons further from the card start further out, so they arrive one after another
    startOffset: number;
    style?: StyleProp<ViewStyle>;
    children: React.ReactNode;
}

export default function SwipeActionSlide({ progress, startOffset, style, children }: SwipeActionSlideProps) {
    const slideStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: interpolate(progress.value, [0, 1], [startOffset, 0]) }],
    }));

    return <Animated.View style={[style, slideStyle]}>{children}</Animated.View>;
}
