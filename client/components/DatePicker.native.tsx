import React from "react";
import { StyleSheet, View, Pressable, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
// @ts-ignore - Available in Expo Go on native platforms
import DateTimePicker from "@react-native-community/datetimepicker";
import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface DatePickerProps {
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  label?: string;
  containerStyle?: object;
}

export type { DatePickerProps };

function formatDateForDisplay(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function DatePicker({
  value,
  onChange,
  minimumDate,
  maximumDate,
  label,
  containerStyle,
}: DatePickerProps) {
  const { theme } = useTheme();
  const [showPicker, setShowPicker] = React.useState(false);

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText type="caption" color="secondary" style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <Pressable
        onPress={() => setShowPicker(true)}
        style={[styles.button, { borderColor: theme.divider }]}
      >
        <Feather name="calendar" size={20} color={theme.primary} />
        <AppText type="bodyMedium" style={styles.dateText}>
          {formatDateForDisplay(value)}
        </AppText>
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      </Pressable>
      {showPicker ? (
        <View style={styles.pickerContainer}>
          <DateTimePicker
            value={value}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(event: any, selectedDate?: Date) => {
              if (Platform.OS === "android") {
                setShowPicker(false);
              }
              if (selectedDate) {
                onChange(selectedDate);
              }
            }}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            themeVariant="light"
          />
          {Platform.OS === "ios" ? (
            <Pressable
              onPress={() => setShowPicker(false)}
              style={[styles.doneButton, { backgroundColor: theme.primary }]}
            >
              <AppText type="bodyMedium" style={{ color: theme.buttonText }}>
                Done
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: Spacing.xs,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  dateText: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  pickerContainer: {
    marginTop: Spacing.md,
    alignItems: "center",
  },
  doneButton: {
    marginTop: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.sm,
  },
});
