// @/modals/habits/TimeLogModal.tsx
//
// Modal for adding or removing time (hours + minutes) on a time-tracking habit.
// Shows progress toward the day's or the week's goal. Adding stops at the goal,
// and removing can't take the day below 0.

import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { BUTTON_COLORS, COLORS, HABIT_COLORS } from '@/colors';
import { fontStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';
import Stepper from '@/ui/Stepper';
import { formatMinutesAsTime } from '@/utils/dateUtils';

interface TimeLogModalProps {
  visible: boolean;
  onClose: () => void;
  habitName: string;
  total: number;          // minutes already logged today, or this week for weekly goals
  dayAmount: number;      // minutes logged on the day being changed: the most Remove can take off
  goal: number;           // goal in minutes (e.g. 600 for 10h)
  period: 'day' | 'week'; // which one the goal is for
  habitColor?: string;
  // minutes to add, or a negative number to remove
  onLogTime: (minutes: number) => void;
}

export default function TimeLogModal({
  visible,
  onClose,
  habitName,
  total,
  dayAmount,
  goal,
  period,
  habitColor = HABIT_COLORS.Progress,
  onLogTime,
}: TimeLogModalProps) {
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(30);

  // 60 minutes or more rolls over into the hours
  const handleMinutes = (next: number) => {
    if (next >= 60) setHours(h => h + Math.floor(next / 60));
    setMinutes(next % 60);
  };

  const remaining = Math.max(0, goal - total);
  const progressPct = goal > 0 ? Math.min((total / goal) * 100, 100) : 0;
  const isGoalReached = total >= goal && goal > 0;

  const entered = hours * 60 + minutes;
  const canAdd = entered > 0 && remaining > 0;
  const canRemove = entered > 0 && dayAmount > 0;

  const finish = (delta: number) => {
    onLogTime(delta);
    setHours(0);
    setMinutes(30);
    onClose();
  };

  // adding stops at the goal, removing stops at 0
  const handleAdd = () => { if (canAdd) finish(Math.min(entered, remaining)); };
  const handleRemove = () => { if (canRemove) finish(-Math.min(entered, dayAmount)); };

  const handleClose = () => {
    setHours(0);
    setMinutes(30);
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
              ADD TIME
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
              {period === 'week' && dayAmount > 0 ? `  ·  ${formatMinutesAsTime(dayAmount)} logged today` : ''}
            </Text>
          </View>

          {/* hours and minutes side by side (minutes in steps of 15), same steppers as New Habit */}
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14, paddingHorizontal: 20, marginBottom: 20 }}>
            <Stepper value={hours} onChange={setHours} unit="hr" width={66} gap={6} />
            <Stepper value={minutes} onChange={handleMinutes} step={15} unit="min" width={66} gap={6} />
          </View>

          {/* more than the goal has left: say Add will stop at the goal */}
          {entered > remaining && remaining > 0 && (
            <Text style={[fontStyles.label, { textAlign: 'center', opacity: 0.5, fontSize: 11, marginTop: -10, marginBottom: 15 }]}>
              Add will log {formatMinutesAsTime(remaining)}, the rest of your goal
            </Text>
          )}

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

            {/* grey and untappable when there's nothing to remove or no room left in the goal */}
            <Pressable onPress={handleRemove} style={{ flex: 1 }} disabled={!canRemove}>
              <ShadowBox
                contentBackgroundColor={canRemove ? '#FFE0E0' : BUTTON_COLORS.Disabled}
                shadowBorderRadius={15}
              >
                <View style={{ paddingVertical: 6 }}>
                  <Text style={[fontStyles.body, { textAlign: 'center' }]}>
                    Remove
                  </Text>
                </View>
              </ShadowBox>
            </Pressable>

            <Pressable onPress={handleAdd} style={{ flex: 1 }} disabled={!canAdd}>
              <ShadowBox
                contentBackgroundColor={canAdd ? BUTTON_COLORS.Save : BUTTON_COLORS.Disabled}
                shadowBorderRadius={15}
              >
                <View style={{ paddingVertical: 6 }}>
                  <Text style={[fontStyles.body, { textAlign: 'center' }]}>
                    Add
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
