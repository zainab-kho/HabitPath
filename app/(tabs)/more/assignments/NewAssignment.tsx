import { useAuth } from '@/contexts/AuthContext';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
// gesture-handler scroll + root view so scrolling works inside the course modal
import { GestureHandlerRootView, ScrollView as GHScrollView } from 'react-native-gesture-handler';

import { ASSIGNMENT_TYPE_COLORS, BUTTON_COLORS, COLORS, PAGE, PROGRESS_PICKER_COLORS } from '@/colors';
import { ASSIGNMENT_PROGRESS, ASSIGNMENT_TYPES } from '@/constants';
import { supabase } from '@/lib/supabase';
import { fontStyles, uiStyles } from '@/styles';
import { Course } from '@/types/Course';
import { AppLinearGradient } from '@/ui/AppLinearGradient';
import PageContainer from '@/ui/PageContainer';
import PageHeader from '@/ui/PageHeader';
import ShadowBox from '@/ui/ShadowBox';
import Calendar from '@/ui/Calendar';
import TimePicker from '@/ui/TimePicker';
import { formatLocalDate, parseLocalDate } from '@/utils/dateUtils';
import ToggleRow from '@/ui/ToggleRow';

export default function NewAssignment() {
    const { user } = useAuth();
    const router = useRouter();

    // edit mode: opened from All Assignments with the assignment prefilled
    const params = useLocalSearchParams<{ editId?: string; editData?: string }>();
    const isEditMode = !!params.editId;
    const editAssignment = React.useMemo(
        () => (params.editData ? JSON.parse(params.editData) : null),
        [params.editData]
    );
    // due_time is stored as "H:MM AM/PM"
    const editTime = editAssignment?.due_time?.match(/^(\d+):(\d+)\s*(AM|PM)$/i) ?? null;

    const [courses, setCourses] = useState<Course[]>([]);
    const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

    const [name, setName] = useState(editAssignment?.name ?? '');
    const [type, setType] = useState(editAssignment?.type ?? 'Assignment');
    const [subject, setSubject] = useState(editAssignment?.subject ?? '');
    const [progress, setProgress] = useState(editAssignment?.progress ?? 'Not started');
    const [dueDate, setDueDate] = useState(editAssignment?.due_date ?? formatLocalDate(new Date()));
    const [hasDueTime, setHasDueTime] = useState(!!editAssignment?.due_time);

    const [courseDropdown, showCourseDropdown] = useState(false);
    const [showCalendar, setShowCalendar] = useState(false);

    // time picker state

    const [hour, setHour] = useState(editTime ? editTime[1] : '11');
    const [minute, setMinute] = useState(editTime ? editTime[2] : '59');
    const [meridiem, setMeridiem] = useState(editTime ? editTime[3].toUpperCase() : 'PM');

    const [showTimePicker, setShowTimePicker] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    // save stays off until the assignment has a name
    const canSave = name.trim().length > 0 && !isSaving;

    // load courses from Supabase
    const loadCourses = async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase
                .from('courses')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error loading courses:', error);
            } else {
                setCourses(data || []);
                // edit mode: preselect the assignment's course once courses arrive
                if (editAssignment?.course_id) {
                    const match = (data || []).find((c: Course) => c.id === editAssignment.course_id);
                    if (match) setSelectedCourse(prev => prev ?? match);
                }
            }
        } catch (error) {
            console.error('Error loading courses:', error);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadCourses();
        }, [user])
    );

    const handleDelete = () => {
        Alert.alert(
            'Delete Assignment',
            'Are you sure you want to delete this assignment?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        if (!params.editId || !user) return;
                        try {
                            // remove day-plan links first so nothing dangles
                            await supabase
                                .from('day_plan_assignments')
                                .delete()
                                .eq('assignment_id', params.editId);
                            const { error } = await supabase
                                .from('assignments')
                                .delete()
                                .eq('id', params.editId)
                                .eq('user_id', user.id);
                            if (error) throw error;
                            router.back();
                        } catch (err) {
                            console.error('Error deleting assignment:', err);
                            Alert.alert('Error', 'Failed to delete assignment');
                        }
                    },
                },
            ]
        );
    };

    const handleSave = async () => {
        if (!name) {
            Alert.alert('Missing Info', 'Please enter an assignment name');
            return;
        }

        if (!selectedCourse) {
            Alert.alert('Missing Info', 'Please select a course');
            return;
        }

        if (!type) {
            Alert.alert('Missing Info', 'Please select an assignment type');
            return;
        }

        if (!user) {
            Alert.alert('Error', 'You must be logged in to save assignments');
            return;
        }

        setIsSaving(true);

        try {
            const dueTimeString = hasDueTime ? `${hour}:${minute} ${meridiem}` : null;

            const row = {
                user_id: user.id,
                course_id: selectedCourse.id,
                name: name,
                type: type,
                subject: subject || null,
                progress: progress,
                due_date: dueDate || null,
                due_time: dueTimeString,
            };

            const { data, error } = isEditMode
                ? await supabase
                    .from('assignments')
                    .update({ ...row, updated_at: new Date().toISOString() })
                    .eq('id', params.editId!)
                    .eq('user_id', user.id)
                    .select()
                    .single()
                : await supabase
                    .from('assignments')
                    .insert([row])
                    .select()
                    .single();

            if (error) {
                console.error('Supabase error:', error);
                Alert.alert('Error', 'Failed to save assignment. Please try again.');
            } else {
                console.log('Assignment saved successfully:', data);
                router.back();
            }

        } catch (error) {
            console.error('Error saving assignment:', error);
            Alert.alert('Error', 'Failed to save assignment. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <AppLinearGradient variant={"assignments.background"}>
            <PageContainer>
                <PageHeader title={isEditMode ? 'Edit Assignment' : 'New Assignment'} showBackButton />

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ flexGrow: 1, paddingBottom: 50 }}
                >
                    {/* main card */}
                    <View style={{
                        backgroundColor: '#fff',
                        borderWidth: 1,
                        borderRadius: 20,
                        padding: 30,
                    }}>
                        <Text style={[fontStyles.label, { marginBottom: 10 }]}>
                            ASSIGNMENT NAME
                        </Text>

                        <TextInput
                            style={[uiStyles.inputField, {
                                borderColor: PAGE.assignments.primary[1],
                                marginBottom: 15,
                            }]}
                            placeholder='Chapter 5 Homework'
                            returnKeyType="next"
                            value={name}
                            onChangeText={setName}
                            cursorColor={PAGE.assignments.primary[1]}
                            selectionColor={PAGE.assignments.primary[1]}
                            autoFocus
                        />

                        {/* COURSE DROPDOWN */}
                        {/* <Text style={[fontStyles.label, { marginBottom: 10 }]}>
                            COURSE
                        </Text> */}


                        <ShadowBox
                            contentBackgroundColor={selectedCourse ? PAGE.assignments.primary[1] : '#fff'}
                            style={{ marginBottom: 20 }}
                        >
                            <Pressable
                                onPress={() => showCourseDropdown(true)}
                                style={{ paddingVertical: 6, paddingHorizontal: 12, alignItems: 'center' }}
                            >
                                <Text
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                    style={fontStyles.body}
                                >
                                    {selectedCourse
                                        ? `${selectedCourse.course_number}`
                                        : 'Select course'}
                                </Text>
                            </Pressable>
                        </ShadowBox>

                        {/* TYPE DROPDOWN */}
                        <Text style={[fontStyles.label, { marginBottom: 10 }]}>
                            TYPE
                        </Text>

                        <View style={{ marginBottom: 20, gap: 8, flexDirection: 'row', flexWrap: 'wrap' }}>
                            {ASSIGNMENT_TYPES.map((assignmentType) => (
                                <Pressable
                                    key={assignmentType}
                                    onPress={() => {
                                        setType(assignmentType);
                                    }}
                                >
                                    <ShadowBox
                                        contentBackgroundColor={
                                            type === assignmentType
                                                ? ASSIGNMENT_TYPE_COLORS[assignmentType]
                                                : '#fff'
                                        }
                                        contentBorderColor={
                                            type === assignmentType
                                                ? '#000'
                                                : ASSIGNMENT_TYPE_COLORS[assignmentType]
                                        }
                                        shadowColor={
                                            type === assignmentType
                                                ? '#000'
                                                : ASSIGNMENT_TYPE_COLORS[assignmentType]
                                        }
                                        shadowBorderColor={
                                            type === assignmentType
                                                ? '#000'
                                                : ASSIGNMENT_TYPE_COLORS[assignmentType]
                                        }
                                    >
                                        <View style={{ paddingVertical: 6, paddingHorizontal: 12 }}>
                                            <Text style={fontStyles.bodySmall}>{assignmentType}</Text>
                                        </View>
                                    </ShadowBox>
                                </Pressable>
                            ))}
                        </View>


                        {/* PROGRESS DROPDOWN */}
                        <Text style={[fontStyles.label, { marginBottom: 10 }]}>
                            PROGRESS
                        </Text>

                        <View style={{ marginBottom: 20, gap: 8, flexDirection: 'row', flexWrap: 'wrap' }}>
                            {ASSIGNMENT_PROGRESS.map((progressOption) => (
                                <Pressable
                                    key={progressOption}
                                    onPress={() => {
                                        setProgress(progressOption);
                                    }}
                                >
                                    <ShadowBox
                                        contentBackgroundColor={
                                            progress === progressOption
                                                ? PROGRESS_PICKER_COLORS[progressOption]
                                                : '#fff'
                                        }
                                        contentBorderColor={
                                            progress === progressOption
                                                ? '#000'
                                                : PROGRESS_PICKER_COLORS[progressOption]
                                        }
                                        shadowColor={
                                            progress === progressOption
                                                ? '#000'
                                                : PROGRESS_PICKER_COLORS[progressOption]
                                        }
                                        shadowBorderColor={
                                            progress === progressOption
                                                ? '#000'
                                                : PROGRESS_PICKER_COLORS[progressOption]
                                        }
                                    >
                                        <View style={{ paddingVertical: 6, paddingHorizontal: 12 }}>
                                            <Text style={fontStyles.bodySmall}>{progressOption}</Text>
                                        </View>
                                    </ShadowBox>
                                </Pressable>
                            ))}
                        </View>


                        {/* DUE DATE */}
                        <Text style={[fontStyles.label, { marginBottom: 10 }]}>
                            DUE DATE
                        </Text>

                        <View style={{}}>

                            {/* Simple Calendar Dropdown */}
                            <View style={{
                                margin: 2, marginBottom: 15
                            }}>
                                <ShadowBox>
                                    <Calendar
                                        selectedDate={dueDate ? parseLocalDate(dueDate) : new Date()}
                                        onSelectDate={(date) => {
                                            const dateString = formatLocalDate(date);
                                            setDueDate(dateString);
                                            setShowCalendar(false);
                                        }}
                                        selectedDateColor={PAGE.assignments.primary[0]}
                                    />
                                </ShadowBox>
                            </View>

                        </View>

                        {/* DUE TIME TOGGLE */}
                        <ToggleRow
                            label="Add due time?"
                            value={hasDueTime}
                            onValueChange={setHasDueTime}
                            color={PAGE.assignments.primary[1]}
                            style={{ marginBottom: 10 }}
                        />

                        {/* TIME PICKER */}
                        {hasDueTime && (
                            <View style={{ marginBottom: 15 }}>
                                <ShadowBox
                                    contentBackgroundColor={PAGE.assignments.primary[1]}
                                    style={{ width: 120, alignSelf: 'center', marginBottom: 10 }}>
                                    <Pressable
                                        onPress={() => setShowTimePicker(prev => !prev)}
                                        style={{ paddingVertical: 5, paddingHorizontal: 15, alignItems: 'center' }}>
                                        <Text style={fontStyles.body}>
                                            {hour}:{minute} {meridiem}
                                        </Text>
                                    </Pressable>
                                </ShadowBox>

                                {showTimePicker && (
                                    <TimePicker hour={hour} minute={minute} meridiem={meridiem} minuteStep={15} onChange={(h, m, ap) => { setHour(h); setMinute(m); setMeridiem(ap); }} />
                                )}
                            </View>
                        )}
                        {/* cancel / (delete) / save — standard page button dimensions */}
                        <View style={{ flexDirection: 'row', gap: 10, marginTop: 30, marginBottom: 20, justifyContent: 'center' }}>
                            <Pressable onPress={() => router.back()} style={{ flex: 1, maxWidth: 100 }}>
                                <ShadowBox contentBackgroundColor={BUTTON_COLORS.Cancel} shadowBorderRadius={20}>
                                    <View style={{ paddingVertical: 5, alignItems: 'center' }}>
                                        <Text style={fontStyles.body}>Cancel</Text>
                                    </View>
                                </ShadowBox>
                            </Pressable>

                            {isEditMode && (
                                <Pressable onPress={handleDelete} style={{ flex: 1, maxWidth: 100 }}>
                                    <ShadowBox contentBackgroundColor={BUTTON_COLORS.Delete} shadowBorderRadius={20}>
                                        <View style={{ paddingVertical: 5, alignItems: 'center' }}>
                                            <Text style={fontStyles.body}>Delete</Text>
                                        </View>
                                    </ShadowBox>
                                </Pressable>
                            )}

                            <Pressable
                                onPress={handleSave}
                                disabled={!canSave}
                                style={{ flex: 1, maxWidth: 100 }}
                            >
                                <ShadowBox
                                    contentBackgroundColor={canSave ? BUTTON_COLORS.Save : BUTTON_COLORS.Disabled}
                                    shadowBorderRadius={20}
                                >
                                    <View style={{ paddingVertical: 5, alignItems: 'center' }}>
                                        <Text style={fontStyles.body}>
                                            {isSaving ? 'Saving...' : 'Save'}
                                        </Text>
                                    </View>
                                </ShadowBox>
                            </Pressable>
                        </View>
                    </View>
                </ScrollView>

                {/* course picker modal — tap a course to select, tap outside to dismiss */}
                <Modal
                    visible={courseDropdown}
                    transparent
                    animationType="none"
                    onRequestClose={() => showCourseDropdown(false)}
                >
                    <GestureHandlerRootView style={{ flex: 1 }}>
                        <Pressable style={pickerModal.overlay} onPress={() => showCourseDropdown(false)}>
                            <Pressable style={pickerModal.card} onPress={(e) => e.stopPropagation()}>

                                <Text style={[fontStyles.h3, pickerModal.title]}>Select Course</Text>

                                <GHScrollView showsVerticalScrollIndicator={false}>
                                    {courses.length === 0 ? (
                                        <Text style={pickerModal.empty}>No courses yet.</Text>
                                    ) : (
                                        courses.map(course => {
                                            const isSelected = selectedCourse?.id === course.id;
                                            return (
                                                <Pressable
                                                    key={course.id}
                                                    onPress={() => {
                                                        setSelectedCourse(course);
                                                        showCourseDropdown(false);
                                                    }}
                                                    style={pickerModal.rowSpacing}
                                                >
                                                    <ShadowBox
                                                        contentBackgroundColor={course.color ?? '#fff'}
                                                        shadowOffset={{ x: 0, y: 0 }}
                                                    >
                                                        <View style={pickerModal.row}>
                                                            <View style={{ flex: 1 }}>
                                                                <Text style={fontStyles.bodySmall} numberOfLines={1}>
                                                                    {course.course_number}
                                                                </Text>
                                                                {!!course.course_name && (
                                                                    <Text style={pickerModal.courseName} numberOfLines={1}>
                                                                        {course.course_name}
                                                                    </Text>
                                                                )}
                                                            </View>

                                                            {/* the chosen course gets a pill where the courses modal has its delete button */}
                                                            {isSelected && (
                                                                <ShadowBox contentBackgroundColor="#fff" shadowBorderRadius={12} shadowOffset={{ x: 0, y: 1 }}>
                                                                    <View style={pickerModal.selectedPill}>
                                                                        <Text style={[fontStyles.bodySmall, { fontSize: 12 }]}>Selected</Text>
                                                                    </View>
                                                                </ShadowBox>
                                                            )}
                                                        </View>
                                                    </ShadowBox>
                                                </Pressable>
                                            );
                                        })
                                    )}
                                </GHScrollView>

                            </Pressable>
                        </Pressable>
                    </GestureHandlerRootView>
                </Modal>
            </PageContainer>
        </AppLinearGradient>
    );
}

// matches the courses modal (modals/ManageCoursesModal.tsx)
const pickerModal = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 20,
        backgroundColor: COLORS.Backdrop,
    },
    card: {
        maxHeight: '70%',
        padding: 20,
        backgroundColor: '#fff',
        borderWidth: 1.5,
        borderRadius: 20,
        borderColor: PAGE.assignments.primary[0],
    },
    title: {
        marginBottom: 10,
        textAlign: 'center',
    },
    empty: {
        ...fontStyles.bodyLight,
        paddingVertical: 10,
        textAlign: 'center',
        opacity: 0.5,
    },
    rowSpacing: {
        marginBottom: 12,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        paddingVertical: 8,
        paddingHorizontal: 12,
    },
    courseName: {
        ...fontStyles.bodyLight,
        fontSize: 12,
        opacity: 0.7,
    },
    selectedPill: {
        paddingVertical: 4,
        paddingHorizontal: 12,
    },
});