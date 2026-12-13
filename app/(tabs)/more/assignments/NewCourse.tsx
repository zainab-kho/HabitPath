import { useAuth } from '@/contexts/AuthContext';
import React, { useEffect, useRef, useState } from 'react';

import { BUTTON_COLORS, COLORS, PAGE, PRESET_COLORS } from '@/colors';
import { supabase } from '@/lib/supabase';
import { fontStyles, uiStyles } from '@/styles';
import { AppLinearGradient } from '@/ui/AppLinearGradient';
import PageContainer from '@/ui/PageContainer';
import FormCard, { FormButton } from '@/ui/FormCard';
import PageHeader from '@/ui/PageHeader';
import ColorPicker from '@/ui/ColorPicker';
import ShadowBox from '@/ui/ShadowBox';
import TimePicker from '@/ui/TimePicker';
import { useRouter } from 'expo-router';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import ToggleRow from '@/ui/ToggleRow';

export default function NewCourse() {
    const { user } = useAuth();
    const router = useRouter();

    const [courseName, setCourseName] = useState('');
    const nameRef = useRef<TextInputInstance>(null);

    // a new course starts with the keyboard up on its name. it waits a moment so the
    // card is ready to move above the keyboard when it opens
    useEffect(() => {
        const timer = setTimeout(() => nameRef.current?.focus(), 100);
        return () => clearTimeout(timer);
    }, []);
    const [courseNumber, setCourseNumber] = useState('');
    const [instructor, setInstructor] = useState('');
    const [hasSchedule, setHasSchedule] = useState(false);
    const [selectedColor, setSelectedColor] = useState<string>(PRESET_COLORS[0]);

    const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const [selectedDays, setSelectedDays] = useState<string[]>([])

    // time picker state

    const [startHour, setStartHour] = useState('9');
    const [startMinute, setStartMinute] = useState('00');
    const [startMeridem, setStartMeridem] = useState('AM');

    const [endHour, setEndHour] = useState('10');
    const [endMinute, setEndMinute] = useState('15');
    const [endMeridem, setEndMeridem] = useState('AM');

    const [showStartPicker, setShowStartPicker] = useState(false)
    const [showEndPicker, setShowEndPicker] = useState(false)

    const [isSaving, setIsSaving] = useState(false);
    // save stays off until the course has a number or a name
    const canSave = (courseNumber.trim().length > 0 || courseName.trim().length > 0) && !isSaving;

    const handleSave = async () => {
        if (!courseName && !courseNumber) {
            Alert.alert('Missing Info', 'Please enter both course name and number');
            return;
        }

        if (!user) {
            Alert.alert('Error', 'You must be logged in to save courses');
            return;
        }

        setIsSaving(true);

        try {
            const startTime = hasSchedule
                ? `${startHour}:${startMinute} ${startMeridem}`
                : null;
            const endTime = hasSchedule
                ? `${endHour}:${endMinute} ${endMeridem}`
                : null;

            const { data, error } = await supabase
                .from('courses')
                .insert([
                    {
                        user_id: user.id,
                        course_number: courseNumber,
                        course_name: courseName,
                        instructor: instructor || null,
                        has_schedule: hasSchedule,
                        schedule_days: hasSchedule ? selectedDays : null,
                        schedule_start_time: startTime,
                        schedule_end_time: endTime,
                        color: selectedColor,
                    }
                ])
                .select()
                .single();

            if (error) {
                console.error('Supabase error:', error);
                Alert.alert('Error', 'Failed to save course. Please try again.');
            } else {
                console.log('Course saved successfully:', data);
                router.back();
            }

        } catch (error) {
            console.error('Error saving course:', error);
            Alert.alert('Error', 'Failed to save course. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <AppLinearGradient variant={"assignments.background"}>
            <PageContainer>
                <PageHeader title="New Course" showBackButton />

                {/* main card: the fields scroll inside, the buttons stay pinned above the keyboard */}
                <FormCard
                    contentStyle={{ padding: 30 }}
                    footer={
                        <>
                            <FormButton label="Cancel" color={BUTTON_COLORS.Cancel} onPress={() => router.back()} />
                            <FormButton
                                label={isSaving ? 'Saving...' : 'Save'}
                                color={canSave ? BUTTON_COLORS.Save : BUTTON_COLORS.Disabled}
                                onPress={handleSave}
                                disabled={!canSave}
                            />
                        </>
                    }
                >
                    <Text style={[fontStyles.label, {
                        marginBottom: 10,
                    }]}>COURSE NAME</Text>

                    <TextInput
                        ref={nameRef}
                        style={[uiStyles.inputField, {
                            borderColor: PAGE.assignments.primary[0],
                            marginBottom: 15,
                        }]}
                        placeholder='Software Engineering'
                        placeholderTextColor={COLORS.Placeholder}
                        returnKeyType="next"
                        value={courseName}
                        onChangeText={setCourseName}
                        cursorColor={PAGE.assignments.primary[1]}
                        selectionColor={PAGE.assignments.primary[1]}
                    />

                    <Text style={[fontStyles.label, {
                        marginBottom: 10,
                    }]}>COURSE NUMBER</Text>

                    <TextInput
                        style={[uiStyles.inputField, {
                            borderColor: PAGE.assignments.primary[0],
                            marginBottom: 15,
                        }]}
                        placeholder='CSCI4000'
                        placeholderTextColor={COLORS.Placeholder}
                        returnKeyType="next"
                        value={courseNumber}
                        onChangeText={setCourseNumber}
                        cursorColor={PAGE.assignments.primary[1]}
                        selectionColor={PAGE.assignments.primary[1]}
                    />

                    <Text style={[fontStyles.label, {
                        marginBottom: 10,
                    }]}>INSTRUCTOR</Text>

                    <TextInput
                        style={[uiStyles.inputField, {
                            borderColor: PAGE.assignments.primary[0],
                            marginBottom: 15,
                        }]}
                        placeholder='Dr. Reynolds'
                        placeholderTextColor={COLORS.Placeholder}
                        returnKeyType="next"
                        value={instructor}
                        onChangeText={setInstructor}
                        cursorColor={PAGE.assignments.primary[1]}
                        selectionColor={PAGE.assignments.primary[1]}
                    />

                    <Text style={[fontStyles.label, {
                        marginBottom: 10,
                        marginTop: 10,
                    }]}>COLOR</Text>

                    <View style={{ marginBottom: 15 }}>
                        <ColorPicker
                            selected={selectedColor}
                            onSelect={setSelectedColor}
                            backgroundColor={PAGE.assignments.background[0]}
                        />
                    </View>

                    <Text style={[fontStyles.label, {
                        marginBottom: 10,
                    }]}>SCHEDULE</Text>

                    <ToggleRow
                        label="Do you have a set schedule?"
                        value={hasSchedule}
                        onValueChange={setHasSchedule}
                        color={PAGE.assignments.primary[0]}
                        style={{ marginBottom: 10 }}
                    />

                    {hasSchedule && (
                        <View style={{ marginTop: 10 }}>
                            <Text style={[fontStyles.label, { marginBottom: 8 }]}>
                                SELECT DAYS
                            </Text>

                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                                {DAYS.map(day => {
                                    const selected = selectedDays.includes(day);

                                    return (
                                        <Pressable
                                            key={day}
                                            onPress={() => {
                                                setSelectedDays(prev =>
                                                    selected
                                                        ? prev.filter(d => d !== day)
                                                        : [...prev, day]
                                                );
                                            }}
                                        >
                                            <ShadowBox
                                                contentBackgroundColor={selected ? PAGE.assignments.primary[0] : '#fff'}
                                                contentBorderColor={selected ? '#000' : PAGE.assignments.primary[0]}
                                                shadowBorderColor={selected ? '#000' : PAGE.assignments.primary[0]}
                                                shadowColor={selected ? '#000' : PAGE.assignments.primary[0]}
                                            >
                                                <View style={{ paddingVertical: 6, paddingHorizontal: 12 }}>
                                                    <Text style={fontStyles.bodySmall}>{day}</Text>
                                                </View>
                                            </ShadowBox>
                                        </Pressable>
                                    );
                                })}
                            </View>

                            <Text style={[fontStyles.label, { marginTop: 15 }]}>
                                START TIME
                            </Text>

                            <ShadowBox
                                contentBackgroundColor={PAGE.assignments.primary[1]}
                                style={{ width: 120, marginVertical: 10, alignSelf: 'center' }}>
                                <Pressable
                                    onPress={() => setShowStartPicker(prev => !prev)}
                                    style={{ paddingVertical: 5, paddingHorizontal: 15, alignItems: 'center' }}>
                                    <Text style={fontStyles.body}>{startHour}:{startMinute} {startMeridem}</Text>
                                </Pressable>
                            </ShadowBox>

                            {showStartPicker && (
                                <TimePicker hour={startHour} minute={startMinute} meridiem={startMeridem} onChange={(h, m, ap) => { setStartHour(h); setStartMinute(m); setStartMeridem(ap); }} />
                            )}


                            <Text style={[fontStyles.label, { marginTop: 15 }]}>
                                END TIME
                            </Text>

                            <ShadowBox
                                contentBackgroundColor={PAGE.assignments.primary[1]}
                                style={{ width: 120, marginVertical: 10, alignSelf: 'center' }}>
                                <Pressable
                                    onPress={() => setShowEndPicker(prev => !prev)}
                                    style={{ paddingVertical: 5, paddingHorizontal: 15, alignItems: 'center' }}>
                                    <Text style={fontStyles.body}>{endHour}:{endMinute} {endMeridem}</Text>
                                </Pressable>
                            </ShadowBox>

                            {showEndPicker && (
                                <TimePicker hour={endHour} minute={endMinute} meridiem={endMeridem} onChange={(h, m, ap) => { setEndHour(h); setEndMinute(m); setEndMeridem(ap); }} />
                            )}
                        </View>
                    )}
                </FormCard>
            </PageContainer>
        </AppLinearGradient>
    );
}