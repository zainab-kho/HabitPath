// @/components/assignments/StatusModal.tsx
// the pop-up for changing an assignment's progress, opened by tapping its status.
// the buttons match the progress buttons on the new / edit assignment page: the current
// status is filled in, the rest are white with a colored outline
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS, PAGE, PROGRESS_PICKER_COLORS } from '@/colors';
import { ASSIGNMENT_PROGRESS } from '@/constants';
import { AssignmentWithCourse } from '@/hooks/useAssignmentData';
import { fontStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';

interface StatusModalProps {
  visible: boolean;
  selectedAssignment: AssignmentWithCourse | null;
  onClose: () => void;
  onUpdateStatus: (assignmentId: string, newStatus: string) => void;
}

export function StatusModal({ visible, selectedAssignment, onClose, onUpdateStatus }: StatusModalProps) {
  const pickStatus = (status: string) => {
    if (selectedAssignment?.id) onUpdateStatus(selectedAssignment.id, status);
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      {/* tap outside the card to close */}
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.card} onPress={event => event.stopPropagation()}>
          <View style={styles.header}>
            <Text style={[fontStyles.h3, styles.centered]}>Update Status</Text>
            {!!selectedAssignment?.name && (
              <Text style={[fontStyles.label, styles.centered]} numberOfLines={1}>
                {selectedAssignment.name}
              </Text>
            )}
          </View>

          <View style={styles.options}>
            {ASSIGNMENT_PROGRESS.map(status => {
              const isCurrent = selectedAssignment?.progress === status;
              const color = PROGRESS_PICKER_COLORS[status];
              return (
                <Pressable key={status} onPress={() => pickStatus(status)}>
                  <ShadowBox
                    contentBackgroundColor={isCurrent ? color : '#fff'}
                    contentBorderColor={isCurrent ? '#000' : color}
                    shadowColor={isCurrent ? '#000' : color}
                    shadowBorderColor={isCurrent ? '#000' : color}
                    shadowOffset={{ x: 0, y: 3 }}
                  >
                    <View style={styles.option}>
                      <Text style={[fontStyles.bodySmall, styles.centered]}>{status}</Text>
                    </View>
                  </ShadowBox>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 50,
    backgroundColor: COLORS.Backdrop,
  },
  // the same card as the courses pop-ups (modals/ManageCoursesModal.tsx)
  card: {
    gap: 20,
    padding: 20,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderRadius: 20,
    borderColor: PAGE.assignments.primary[0],
  },
  header: {
    gap: 4,
  },
  centered: {
    textAlign: 'center',
  },
  options: {
    gap: 10,
  },
  option: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
});
