import type { ActivityInput } from '@evm-dashboard/contracts';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../theme/tokens';
import { Button, ButtonVariant } from './Button';

export interface ActivityActionsProps {
  onEdit: (activity: ActivityInput) => void;
  onDelete: (activity: ActivityInput) => void;
}

export function ActivityActions({
  activity,
  onEdit,
  onDelete,
}: Readonly<ActivityActionsProps & { activity: ActivityInput }>) {
  return (
    <View style={styles.actions}>
      <Button
        label="Editar"
        accessibilityLabel={`Editar actividad ${activity.name}`}
        onPress={() => onEdit(activity)}
      />
      <Button
        label="Eliminar"
        accessibilityLabel={`Eliminar actividad ${activity.name}`}
        variant={ButtonVariant.DANGER}
        onPress={() => onDelete(activity)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
});
