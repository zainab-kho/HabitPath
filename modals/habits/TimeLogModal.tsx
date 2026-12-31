// @/modals/habits/TimeLogModal.tsx
//
// Modal for logging time (hours + minutes) toward a time-tracking habit.
// Shows progress toward the day's or the week's goal with a progress bar.

import React, { useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';

import { BUTTON_COLORS, COLORS, HABIT_COLORS, PAGE } from '@/colors';
import { fontStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';
import { formatMinutesAsTime } from '@/utils/dateUtils';

interface TimeLogModalProps {
  visible: boolean;
  onClose: () => void;
  habitName: string;
  total: number;          // minutes already logged today, or this week for weekly goals
  goal: number;           // goal in minutes (e.g. 600 for 10h)
  period: 'day' | 'week'; // which one the goal is for
  habitColor?: string;
  onLogTime: (minutes: number) => void;
}

export default function TimeLogModal({
  visible,
  onClose,
  habitName,
  total,
  goal,
  period,
  habitColor = HABIT_COLORS.Progress,
  onLogTime,
}: TimeLogModalProps) {
  const [hours, setHours] = useState('0');
  const [minutes, setMinutes] = useState('30');

  const remaining = Math.max(0, goal - total);
  const progressPct = goal > 0 ? Math.min((total / goal) * 100, 100) : 0;
  const isGoalReached = total >= goal && goal > 0;

  const handleLog = () => {
    const h = parseInt(hours) || 0;
    const m = parseInt(minutes) || 0;
    const totalMinutes = h * 60 + m;
    if (totalMinutes <= 0) return;

    onLogTime(totalMinutes);
    setHours('0');
    setMinutes('30');
    onClose();
  };

  const handleClose = () => {
    setHours('0');
    setMinutes('30');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <View style={{ flex: 1, backgroundColor: COLORS.Backdrop, justifyContent: 'center' }}>
        <Pressable
          style={{
            backgroundColor: '#fff',
            borderRadius: 20,
            borderWidth: 3,
            borderColor: COLORS.Accent,
            width: '90%',
            alignSelf: 'center',
          }}
          onPress={(e) => e.stopPropagation()}
        >
          {/* header */}
          <View style={{ marginTop: 20, marginBottom: 15 }}>
            <Text style={[fontStyles.h2, { textAlign: 'center', marginBottom: 5 }]}>
              {habitName}
            </Text>
            <Text style={[fontStyles.label, { textAlign: 'center', opacity: 0.6 }]}>
              LOG TIME
            </Text>
          </View>

          {/* progress bar */}
          <View style={{ paddingHorizontal: 20, marginBottom: 15 }}>
            <View style={{
              borderRadius: 20,
              backgroundColor: '#fff',
              borderWidth: 1,
              overflow: 'hidden',
            }}>
              <View style={{
                height: 26,
                borderRadius: 20,
                overflow: 'hidden',
                backgroundColor: '#fff',
                position: 'relative',
              }}>
                {progressPct > 0 && (
                  <View style={{
                    position: 'absolute',
                    top: 0, left: 0, bottom: 0,
                    width: `${progressPct}%`,
                    backgroundColor: isGoalReached ? '#54d697' : habitColor,
                    zIndex: 2,
                  }} />
                )}
                <View style={{
                  position: 'absolute',
                  top: 0, left: 0, right: 0, bottom: 0,
                  justifyContent: 'center',
                  alignItems: 'center',
                  zIndex: 3,
                }}>
                  <Text style={{ fontSize: 11, fontFamily: 'label', fontWeight: '600' }}>
                    {formatMinutesAsTime(total)} / {formatMinutesAsTime(goal)}
                  </Text>
                </View>
              </View>
            </View>

            <Text style={[fontStyles.label, {
              textAlign: 'center',
              marginTop: 8,
              opacity: 0.5,
              fontSize: 11,
            }]}>
              {isGoalReached
                ? (period === 'week' ? 'Weekly goal reached' : 'Goal reached for today')
                : `${formatMinutesAsTime(remaining)} left ${period === 'week' ? 'this week' : 'today'}`}
            </Text>
          </View>

          {/* time input */}
          <View style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 20,
            marginBottom: 20,
          }}>
            {/* hours */}
            <View style={{ alignItems: 'center', gap: 6 }}>
              <Text style={[fontStyles.label, { fontSize: 10 }]}>HOURS</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <ShadowBox shadowColor={COLORS.Accent}>
                  <Pressable
                    onPress={() => setHours(prev => String(Math.max(0, (parseInt(prev) || 0) - 1)))}
                    style={{ paddingVertical: 4, paddingHorizontal: 10 }}
                  >
                    <Text style={fontStyles.body}>-</Text>
                  </Pressable>
                </ShadowBox>

                <ShadowBox shadowColor={COLORS.Accent}>
                  <View style={{
                    borderWidth: 2,
                    borderColor: COLORS.Primary,
                    width: 60,
                    borderRadius: 20,
                    justifyContent: 'center',
                  }}>
                    <TextInput
                      style={[fontStyles.body, { textAlign: 'center', paddingVertical: 4 }]}
                      keyboardType="numeric"
                      value={hours}
                      onChangeText={setHours}
                      selectTextOnFocus
                    />
                  </View>
                </ShadowBox>

                <ShadowBox shadowColor={COLORS.Accent}>
                  <Pressable
                    onPress={() => setHours(prev => String((parseInt(prev) || 0) + 1))}
                    style={{ paddingVertical: 4, paddingHorizontal: 10 }}
                  >
                    <Text style={fontStyles.body}>+</Text>
                  </Pressable>
                </ShadowBox>
              </View>
            </View>

            <Text style={[fontStyles.h2, { marginTop: 16 }]}>:</Text>

            {/* minutes */}
            <View style={{ alignItems: 'center', gap: 6 }}>
              <Text style={[fontStyles.label, { fontSize: 10 }]}>MINUTES</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <ShadowBox shadowColor={COLORS.Accent}>
                  <Pressable
                    onPress={() => setMinutes(prev => {
                      const val = (parseInt(prev) || 0) - 15;
                      return String(val < 0 ? 0 : val);
                    })}
                    style={{ paddingVertical: 4, paddingHorizontal: 10 }}
                  >
                    <Text style={fontStyles.body}>-</Text>
                  </Pressable>
                </ShadowBox>

                <ShadowBox shadowColor={COLORS.Accent}>
                  <View style={{
                    borderWidth: 2,
                    borderColor: COLORS.Primary,
                    width: 60,
                    borderRadius: 20,
                    justifyContent: 'center',
                  }}>
                    <TextInput
                      style={[fontStyles.body, { textAlign: 'center', paddingVertical: 4 }]}
                      keyboardType="numeric"
                      value={minutes}
                      onChangeText={setMinutes}
                      selectTextOnFocus
                    />
                  </View>
                </ShadowBox>

                <ShadowBox shadowColor={COLORS.Accent}>
                  <Pressable
                    onPress={() => setMinutes(prev => String((parseInt(prev) || 0) + 15))}
                    style={{ paddingVertical: 4, paddingHorizontal: 10 }}
                  >
                    <Text style={fontStyles.body}>+</Text>
                  </Pressable>
                </ShadowBox>
              </View>
            </View>
          </View>

          {/* action buttons */}
          <View style={{ flexDirection: 'row', borderTopWidth: 1, padding: 10, gap: 10 }}>
            <Pressable onPress={handleClose} style={{ flex: 1 }}>
              <ShadowBox
                contentBackgroundColor={BUTTON_COLORS.Cancel}
                shadowBorderRadius={15}
              >
                <View style={{ paddingVertical: 6 }}>
                  <Text style={[fontStyles.body, { textAlign: 'center' }]}>
                    Cancel
                  </Text>
                </View>
              </ShadowBox>
            </Pressable>

            <Pressable onPress={handleLog} style={{ flex: 1 }}>
              <ShadowBox
                contentBackgroundColor={BUTTON_COLORS.Save}
                shadowBorderRadius={15}
              >
                <View style={{ paddingVertical: 6 }}>
                  <Text style={[fontStyles.body, { textAlign: 'center' }]}>
                    Log
                  </Text>
                </View>
              </ShadowBox>
            </Pressable>
          </View>
        </Pressable>
      </View>
    </Modal>
  );
}
