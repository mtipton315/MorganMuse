import React from "react";
import { StyleSheet, View, TextInput } from "react-native";
import { Feather } from "@expo/vector-icons";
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

function formatDateForInput(date: Date): string {
  return date.toISOString().split("T")[0];
}

function parseInputDate(dateStr: string): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [year, month, day] = dateStr.split("-").map(Number);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  return new Date(year, month - 1, day);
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
  const [inputValue, setInputValue] = React.useState(formatDateForInput(value));

  React.useEffect(() => {
    setInputValue(formatDateForInput(value));
  }, [value]);

  const handleInputChange = (text: string) => {
    setInputValue(text);
    const parsed = parseInputDate(text);
    if (parsed) {
      if (minimumDate && parsed < minimumDate) return;
      if (maximumDate && parsed > maximumDate) return;
      onChange(parsed);
    }
  };

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText type="caption" color="secondary" style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.inputContainer,
          { borderColor: theme.divider, backgroundColor: theme.card },
        ]}
      >
        <Feather name="calendar" size={20} color={theme.primary} />
        <TextInput
          style={[styles.input, { color: theme.text }]}
          value={inputValue}
          onChangeText={handleInputChange}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={theme.textSecondary}
          keyboardType="numbers-and-punctuation"
        />
      </View>
      <AppText type="micro" color="secondary" style={styles.hint}>
        {formatDateForDisplay(value)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: Spacing.xs,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    marginLeft: Spacing.md,
    fontSize: 16,
    padding: 0,
  },
  hint: {
    marginTop: Spacing.xs,
    marginLeft: Spacing.xs,
  },
});
