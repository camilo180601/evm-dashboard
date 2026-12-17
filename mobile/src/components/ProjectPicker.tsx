import type { ProjectSummary } from '@evm-dashboard/contracts';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Resource } from '../hooks/use-resource';
import { colors, fontSize, layout, radius, spacing } from '../theme/tokens';
import { Button } from './Button';
import { ProjectList } from './ProjectList';

interface ProjectPickerProps {
  projects: Resource<ProjectSummary[]>;
  selectedId: string | null;
  onSelect: (projectId: string) => void;
  onCreate: () => void;
}

/** Narrow screens: the selected project on top and the full list in a modal (D-026). */
export function ProjectPicker({
  projects,
  selectedId,
  onSelect,
  onCreate,
}: Readonly<ProjectPickerProps>) {
  const [open, setOpen] = useState(false);
  const selected = projects.data?.find(({ id }) => id === selectedId);
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cambiar de proyecto"
        onPress={() => setOpen(true)}
        style={styles.trigger}
      >
        <Text style={styles.triggerText} numberOfLines={1}>
          {selected?.name ?? 'Elegir proyecto'} ▾
        </Text>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <ProjectList
              projects={projects}
              selectedId={selectedId}
              onSelect={(projectId) => {
                onSelect(projectId);
                close();
              }}
              onCreate={() => {
                close();
                onCreate();
              }}
            />
            <Button label="Cerrar" onPress={close} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: 1,
    padding: spacing.md,
  },
  triggerText: { color: colors.text, fontSize: fontSize.lg, fontWeight: '600' },
  overlay: { backgroundColor: colors.overlay, flex: 1, justifyContent: 'flex-end' },
  sheet: {
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    gap: spacing.md,
    maxWidth: layout.dialogMaxWidth,
    padding: spacing.xl,
    width: '100%',
  },
});
