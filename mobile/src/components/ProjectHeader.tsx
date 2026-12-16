import type { ProjectResponse } from '@evm-dashboard/contracts';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../theme/tokens';
import { Button, ButtonVariant } from './Button';

interface ProjectHeaderProps {
  project: ProjectResponse;
  onEdit: () => void;
  onDelete: () => void;
}

export function ProjectHeader({ project, onEdit, onDelete }: Readonly<ProjectHeaderProps>) {
  return (
    <View style={styles.container}>
      <View style={styles.texts}>
        <Text style={styles.name} accessibilityRole="header">
          {project.name}
        </Text>
        {project.description === null ? null : (
          <Text style={styles.description}>{project.description}</Text>
        )}
        <Text style={styles.statusDate}>Fecha de corte: {project.statusDate}</Text>
      </View>
      <View style={styles.actions}>
        <Button label="Editar" accessibilityLabel="Editar proyecto" onPress={onEdit} />
        <Button
          label="Eliminar"
          accessibilityLabel="Eliminar proyecto"
          variant={ButtonVariant.DANGER}
          onPress={onDelete}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  texts: { flexShrink: 1, gap: spacing.xs },
  name: { color: colors.text, fontSize: fontSize.xxl, fontWeight: '700' },
  description: { color: colors.muted, fontSize: fontSize.md },
  statusDate: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
