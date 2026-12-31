// @/modals/habits/LeftoverTasksModal.tsx
// shown when a time habit reaches its goal with steps still unchecked: move them to the
// habit's next day, make a one-time habit for tomorrow with just those steps, or leave them
import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { BUTTON_COLORS, COLORS, OPACITY } from '@/colors';
import { fontStyles } from '@/styles';
import { Subtask } from '@/types/Habit';
import ShadowBox from '@/ui/ShadowBox';

interface LeftoverTasksModalProps {
  visible: boolean;
  // like "3h done"
  title: string;
  leftovers: Subtask[];
  onMoveToNext: () => Promise<void>;
  onNewHabit: () => Promise<void>;
  onLeave: () => void;
}

export default function LeftoverTasksModal({
  visible,
  title,
  leftovers,
  onMoveToNext,
  onNewHabit,
  onLeave,
}: LeftoverTasksModalProps) {
  // which button is saving, so it can say so and the others wait
  const [saving, setSaving] = useState<'move' | 'new' | null>(null);

  const run = async (which: 'move' | 'new', action: () => Promise<void>) => {
    setSaving(which);
    try {
      await action();
    } finally {
      setSaving(null);
    }
  };

  const button = (label: string, color: string, onPress: () => void, disabled = false) => (
    <Pressable onPress={onPress} disabled={disabled || !!saving}>
      <ShadowBox contentBackgroundColor={disabled ? BUTTON_COLORS.Disabled : color} shadowBorderRadius={15}>
        <View style={{ paddingVertical: 6 }}>
          <Text style={[fontStyles.body, { textAlign: 'center' }]}>{label}</Text>
        </View>
      </ShadowBox>
    </Pressable>
  );

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onLeave}>
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: COLORS.Backdrop }}>
        <View
          style={{
            width: '90%',
            alignSelf: 'center',
            borderWidth: 3,
            borderRadius: 20,
            borderColor: COLORS.Accent,
            backgroundColor: '#fff',
          }}
        >
          {/* header */}
          <View style={{ marginTop: 20, marginBottom: 12, paddingHorizontal: 20 }}>
            <Text style={[fontStyles.h2, { textAlign: 'center', marginBottom: 5 }]}>{title}</Text>
            <Text style={[fontStyles.label, { textAlign: 'center' }]}>
              {leftovers.length} {leftovers.length === 1 ? 'TASK' : 'TASKS'} LEFT
            </Text>
          </View>

          {/* the unchecked steps */}
          <View style={{ gap: 6, paddingHorizontal: 20, marginBottom: 18 }}>
            {leftovers.map(task => (
              <Text key={task.id} style={[fontStyles.body, { fontSize: 14, opacity: OPACITY.Secondary }]}>
                {task.title}
              </Text>
            ))}
          </View>

          {/* choices */}
          <View style={{ gap: 10, padding: 10, borderTopWidth: 1 }}>
            {button(saving === 'move' ? 'Saving...' : 'Move to next time', BUTTON_COLORS.Save, () => run('move', onMoveToNext))}
            {button(saving === 'new' ? 'Saving...' : 'New habit for tomorrow', COLORS.Accent, () => run('new', onNewHabit))}
            {button('Leave them', BUTTON_COLORS.Cancel, onLeave)}
          </View>
        </View>
      </View>
    </Modal>
  );
}
