import type { ActivityInput } from '@evm-dashboard/contracts';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../theme/tokens';
import { Button, ButtonVariant } from './Button';

export interface ActivityActionsProps {
  onEdit: (activity: ActivityInput) => void;
  onDelete: (activity: ActivityInput) => void;
}

interface ActivityActionsOwnProps {
  activity: ActivityInput;
  /** One button over the other, so the table keeps its width for the figures. */
  stacked?: boolean;
}

export function ActivityActions({
  activity,
  stacked = false,
  onEdit,
  onDelete,
}: Readonly<ActivityActionsProps & ActivityActionsOwnProps>) {
  return (
    <View style={[styles.actions, stacked && styles.stacked]}>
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
  stacked: { flexDirection: 'column' },
});
