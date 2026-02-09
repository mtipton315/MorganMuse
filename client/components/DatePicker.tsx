import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Modal,
  Pressable,
  Platform,
  TextInput,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Feather } from "@expo/vector-icons";
import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface DatePickerProps {
  value: Date;
  onChange: (date: Date) => void;
  maximumDate?: Date;
  minimumDate?: Date;
  label?: string;
  containerStyle?: any;
}

export function DatePicker({
  value,
  onChange,
  maximumDate,
  minimumDate,
  label,
  containerStyle,
}: DatePickerProps) {
  const { theme } = useTheme();
  const [showPicker, setShowPicker] = useState(false);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
    }
    if (selectedDate) {
      onChange(selectedDate);
    }
  };

  const handleWebDateChange = (e: any) => {
    const dateStr = e.target.value;
    if (dateStr) {
      const [year, month, day] = dateStr.split("-").map(Number);
      const newDate = new Date(year, month - 1, day);
      onChange(newDate);
    }
  };

  if (Platform.OS === "web") {
    const dateValue = value.toISOString().split("T")[0];
    return (
      <View style={[styles.webContainer, containerStyle]}>
        {label ? (
          <AppText type="caption" style={{ color: theme.textSecondary, marginBottom: Spacing.xs }}>
            {label}
          </AppText>
        ) : null}
        <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm }}>
          <Feather name="calendar" size={18} color={theme.primary} />
          <TextInput
            style={[styles.webInput, { color: theme.textPrimary }]}
            value={dateValue}
            onChange={handleWebDateChange}
            placeholder="YYYY-MM-DD"
          />
        </View>
      </View>
    );
  }

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText type="caption" style={{ color: theme.textSecondary, marginBottom: Spacing.xs }}>
          {label}
        </AppText>
      ) : null}
      <Pressable
        style={[styles.button, { backgroundColor: theme.primary + "12" }]}
        onPress={() => setShowPicker(true)}
      >
        <Feather name="calendar" size={18} color={theme.primary} />
        <AppText type="bodyMedium" style={{ color: theme.primary, marginLeft: Spacing.sm }}>
          {formatDate(value)}
        </AppText>
      </Pressable>

      {Platform.OS === "ios" && showPicker ? (
        <Modal
          visible={showPicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPicker(false)}
        >
          <Pressable
            style={styles.overlay}
            onPress={() => setShowPicker(false)}
          >
            <View style={[styles.pickerContainer, { backgroundColor: theme.card }]}>
              <DateTimePicker
                value={value}
                mode="date"
                display="spinner"
                onChange={handleDateChange}
                maximumDate={maximumDate}
                minimumDate={minimumDate}
              />
              <Pressable
                style={[styles.doneButton, { backgroundColor: theme.primary }]}
                onPress={() => setShowPicker(false)}
              >
                <AppText type="bodyMedium" style={{ color: "#fff" }}>
                  Done
                </AppText>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      ) : null}

      {Platform.OS === "android" && showPicker ? (
        <DateTimePicker
          value={value}
          mode="date"
          display="default"
          onChange={handleDateChange}
          maximumDate={maximumDate}
          minimumDate={minimumDate}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  webContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  webInput: {
    fontSize: 16,
    padding: Spacing.sm,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  pickerContainer: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    width: "90%",
    maxWidth: 400,
  },
  doneButton: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
});
