import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../theme/tokens';

interface Tab<Value extends string> {
  value: Value;
  label: string;
}

interface TabBarProps<Value extends string> {
  tabs: readonly Tab<Value>[];
  selected: Value;
  onSelect: (value: Value) => void;
}

const SELECTED_BORDER_WIDTH = 2;

export function TabBar<Value extends string>({
  tabs,
  selected,
  onSelect,
}: Readonly<TabBarProps<Value>>) {
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {tabs.map(({ value, label }) => {
        const isSelected = value === selected;
        return (
          <Pressable
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(value)}
            style={[styles.tab, isSelected && styles.selectedTab]}
          >
            <Text style={[styles.label, isSelected && styles.selectedLabel]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    gap: spacing.lg,
  },
  tab: {
    borderBottomWidth: SELECTED_BORDER_WIDTH,
    borderColor: colors.transparent,
    paddingVertical: spacing.sm,
  },
  selectedTab: { borderColor: colors.primary },
  label: { color: colors.muted, fontSize: fontSize.md, fontWeight: '600' },
  selectedLabel: { color: colors.primary },
});
