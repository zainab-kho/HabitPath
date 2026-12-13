// @/modals/NewPathModal.tsx
import { BUTTON_COLORS, COLORS, DEFAULT_PATH_COLOR, PAGE, PATH_COLORS } from '@/colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { fontStyles, uiStyles } from '@/styles';
import ColorPicker from '@/ui/ColorPicker';
import ShadowBox from '@/ui/ShadowBox';
import React, { useState } from 'react';
import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

interface NewPathModalProps {
    visible: boolean;
    onClose: () => void;
    onCreated: (pathId: string) => void;
}

export default function NewPathModal({ visible, onClose, onCreated }: NewPathModalProps) {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [selectedColor, setSelectedColor] = useState<string>(DEFAULT_PATH_COLOR);
    const [isSaving, setIsSaving] = useState(false);

    const handleClose = () => {
        setName('');
        setSelectedColor(DEFAULT_PATH_COLOR);
        onClose();
    };

    const handleSave = async () => {
        if (!name.trim() || !user) return;

        setIsSaving(true);
        try {
            const { data, error } = await supabase.from('paths').insert({
                user_id: user.id,
                name: name.trim(),
                color: selectedColor,
                created_date: new Date().toISOString(),
            }).select();

            if (error) throw error;

            handleClose();
            if (data?.[0]?.id) {
                onCreated(data[0].id);
            }
        } catch (err) {
            console.error('Error creating path:', err);
        } finally {
            setIsSaving(false);
        }
    };

    const canSave = name.trim().length > 0 && !isSaving;

    return (
        <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
            <Pressable style={styles.overlay} onPress={handleClose}>
                <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>

                    <View style={{ marginTop: 20 }}>
                        <Text style={[fontStyles.h2, { textAlign: 'center', marginBottom: 20 }]}>
                            New Path
                        </Text>
                    </View>

                    <View style={{ paddingHorizontal: 3 }}>
                        <View style={{ paddingHorizontal: 20 }}>
                            <Text style={[fontStyles.label, { marginBottom: 8 }]}>NAME</Text>
                            <View style={[uiStyles.inputField, { marginBottom: 24 }]}>
                                <TextInput
                                    // the keyboard comes up on the name as soon as the pop-up opens
                                    autoFocus
                                    style={fontStyles.body}
                                    placeholder="e.g. Health & Fitness"
                                    placeholderTextColor={COLORS.Placeholder}
                                    value={name}
                                    onChangeText={setName}
                                    returnKeyType="done"
                                />
                            </View>

                            <Text style={[fontStyles.label, { marginBottom: 12 }]}>COLOR</Text>
                            <View style={{ marginBottom: 20 }}>
                                <ColorPicker
                                    selected={selectedColor}
                                    onSelect={setSelectedColor}
                                    backgroundColor={PAGE.path.background[0]}
                                    options={PATH_COLORS}
                                />
                            </View>
                        </View>
                    </View>

                    <View style={{ flexDirection: 'row', borderTopWidth: 1, padding: 10, gap: 10 }}>
                        <Pressable onPress={handleClose} style={{ flex: 1 }}>
                            <ShadowBox contentBackgroundColor={BUTTON_COLORS.Cancel} shadowBorderRadius={15}>
                                <View style={{ paddingVertical: 6 }}>
                                    <Text style={[fontStyles.body, { textAlign: 'center' }]}>Cancel</Text>
                                </View>
                            </ShadowBox>
                        </Pressable>

                        <Pressable onPress={handleSave} disabled={!canSave} style={{ flex: 1 }}>
                            <ShadowBox
                                contentBackgroundColor={canSave ? BUTTON_COLORS.Save : BUTTON_COLORS.Disabled}
                                shadowBorderRadius={15}
                            >
                                <View style={{ paddingVertical: 6 }}>
                                    <Text style={[fontStyles.body, { textAlign: 'center' }]}>
                                        Save
                                    </Text>
                                </View>
                            </ShadowBox>
                        </Pressable>
                    </View>

                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: COLORS.Backdrop,
        justifyContent: 'center',
        alignItems: 'center',
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 20,
        borderWidth: 3,
        borderColor: PAGE.path.primary[1],
        maxHeight: '75%',
        width: '90%',
        alignSelf: 'center',
    },
    colorSwatch: {
        width: 25,
        height: 25,
    },
});
