import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, PAGE } from '@/colors';
import { HabitIcon, ICON_CATEGORIES } from '@/constants/icons';
import { fontStyles } from '@/styles';
import { AppLinearGradient } from '@/ui/AppLinearGradient';
import PageContainer from '@/ui/PageContainer';
import PageHeader from '@/ui/PageHeader';
import ShadowBox from '@/ui/ShadowBox';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
    Dimensions,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    View,
    Text,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useGradientForTime } from '@/utils/gradients';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TAB_WIDTH = SCREEN_WIDTH * 0.9;

export default function IconPickerPage() {
    const router = useRouter();
    const gradient = useGradientForTime();
    const categories = Object.keys(ICON_CATEGORIES);
    const [activeTab, setActiveTab] = useState(0);
    const scrollViewRef = useRef<ScrollViewInstance>(null);
    const tabScrollRef = useRef<ScrollViewInstance>(null);
    const tabLayouts = useRef<{ x: number; width: number }[]>([]);

    const scrollTabIntoView = (index: number) => {
        const layout = tabLayouts.current[index];
        if (!layout || !tabScrollRef.current) return;
        const scrollTo = layout.x - (TAB_WIDTH / 2) + (layout.width / 2);
        tabScrollRef.current.scrollTo({ x: Math.max(0, scrollTo), animated: true });
    };

    const handleTabPress = (index: number) => {
        setActiveTab(index);
        scrollViewRef.current?.scrollTo({ x: index * TAB_WIDTH, animated: true });
        scrollTabIntoView(index);
    };

    const handleIconSelect = async (iconName: string) => {
        await AsyncStorage.setItem('pickedIcon', iconName);
        router.back();
    };

    return (
        <LinearGradient
              colors={gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ flex: 1 }}
            >
            <PageContainer>
                <PageHeader title="Choose an Icon" showBackButton />

                <ScrollView
                    ref={tabScrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabButtons}
                    style={{ flexGrow: 0 }}
                >
                    {categories.map((category, index) => (
                        <Pressable
                            key={category}
                            onPress={() => handleTabPress(index)}
                            style={styles.tabButton}
                            onLayout={(e) => {
                                tabLayouts.current[index] = {
                                    x: e.nativeEvent.layout.x,
                                    width: e.nativeEvent.layout.width,
                                };
                            }}
                        >
                            <Text style={[
                                fontStyles.body,
                                styles.tabText,
                                { opacity: activeTab === index ? 1 : 0.4 },
                            ]}>
                                {category}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>

                <ScrollView
                    ref={scrollViewRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    scrollEventThrottle={16}
                    onMomentumScrollEnd={(e) => {
                        const offsetX = e.nativeEvent.contentOffset.x;
                        const index = Math.round(offsetX / TAB_WIDTH);
                        setActiveTab(index);
                        scrollTabIntoView(index);
                    }}
                    style={{ flex: 1 }}
                >
                    {categories.map((category) => {
                        const icons = ICON_CATEGORIES[category]!;
                        return (
                            <View key={category} style={{ width: TAB_WIDTH }}>
                                <ScrollView
                                    showsVerticalScrollIndicator={false}
                                    contentContainerStyle={styles.iconGridContainer}
                                >
                                    <View style={styles.iconGrid}>
                                        {icons.map((icon: HabitIcon) => (
                                            <Pressable
                                                key={icon.name}
                                                onPress={() => handleIconSelect(icon.name)}
                                                style={styles.iconWrapper}
                                            >
                                                <ShadowBox
                                                    contentBorderColor={COLORS.Accent}
                                                    shadowColor={COLORS.Accent}
                                                    shadowBorderColor={COLORS.Accent}
                                                    shadowBorderRadius={15}
                                                    shadowOffset={{ x: 2, y: 2 }}
                                                >
                                                    <View style={styles.iconButton}>
                                                        <Image
                                                            source={icon.file}
                                                            style={styles.iconImage}
                                                        />
                                                    </View>
                                                </ShadowBox>
                                            </Pressable>
                                        ))}
                                    </View>
                                </ScrollView>
                            </View>
                        );
                    })}
                </ScrollView>
            </PageContainer>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    tabButtons: {
        paddingHorizontal: 5,
        paddingTop: 5,
        paddingBottom: 10,
        gap: 20,
    },
    tabButton: {},
    tabText: {},
    iconGridContainer: {
        paddingTop: 5,
        paddingBottom: 50,
    },
    iconGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    iconWrapper: {
        width: '25%',
        aspectRatio: 1,
        padding: 8,
    },
    iconButton: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconImage: {
        width: '70%',
        height: '70%',
        resizeMode: 'contain',
    },
});
