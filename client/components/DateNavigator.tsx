import React, { useState } from "react";
import { StyleSheet, View, Pressable, Platform, Modal } from "react-native";
import { Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { useDate } from "@/contexts/DateContext";
import { Spacing, BorderRadius } from "@/constants/theme";

export function DateNavigator() {
  const { theme } = useTheme();
  const {
    selectedDate,
    setSelectedDate,
    goPrevDay,
    goNextDay,
    formatDateLabel,
  } = useDate();

  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleCenterPress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setShowDatePicker(true);
  };

  const handleDateChange = (event: any, date?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (date) {
      setSelectedDate(date);
      if (Platform.OS === "ios") {
        setShowDatePicker(false);
      }
    }
  };

  const handleDone = () => {
    setShowDatePicker(false);
  };

  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.arrowButton, { backgroundColor: theme.card }]}
        onPress={goPrevDay}
        hitSlop={8}
      >
        <Feather name="chevron-left" size={20} color={theme.textSecondary} />
      </Pressable>

      <Pressable
        style={styles.centerButton}
        onPress={handleCenterPress}
        hitSlop={4}
      >
        <AppText type="bodyMedium" style={styles.dateLabel}>
          {formatDateLabel()}
        </AppText>
        <Feather
          name="calendar"
          size={14}
          color={theme.textSecondary}
          style={styles.calendarIcon}
        />
      </Pressable>

      <Pressable
        style={[styles.arrowButton, { backgroundColor: theme.card }]}
        onPress={goNextDay}
        hitSlop={8}
      >
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      </Pressable>

      {Platform.OS === "ios" && showDatePicker ? (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowDatePicker(false)}
          >
            <View
              style={[styles.pickerContainer, { backgroundColor: theme.card }]}
            >
              <View style={styles.pickerHeader}>
                <AppText type="bodyMedium">Select Date</AppText>
                <Pressable onPress={handleDone}>
                  <AppText type="bodyMedium" color="link">
                    Done
                  </AppText>
                </Pressable>
              </View>
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="spinner"
                onChange={handleDateChange}
                textColor={theme.text}
              />
            </View>
          </Pressable>
        </Modal>
      ) : null}

      {Platform.OS === "android" && showDatePicker ? (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      ) : null}

      {Platform.OS === "web" && showDatePicker ? (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowDatePicker(false)}
          >
            <View
              style={[styles.pickerContainer, { backgroundColor: theme.card }]}
            >
              <AppText type="bodyMedium" style={styles.pickerTitle}>
                Select Date
              </AppText>
              <input
                type="date"
                value={selectedDate.toISOString().split("T")[0]}
                onChange={(e) => {
                  if (e.target.value) {
                    const [year, month, day] = e.target.value.split("-");
                    const newDate = new Date(
                      parseInt(year),
                      parseInt(month) - 1,
                      parseInt(day)
                    );
                    setSelectedDate(newDate);
                    setShowDatePicker(false);
                  }
                }}
                style={{
                  padding: 12,
                  fontSize: 16,
                  borderRadius: 8,
                  border: `1px solid ${theme.divider}`,
                  backgroundColor: theme.card,
                  color: theme.text,
                  marginTop: 12,
                }}
              />
              <Pressable
                onPress={() => setShowDatePicker(false)}
                style={{ marginTop: Spacing.md, padding: Spacing.sm }}
              >
                <AppText type="bodyMedium" color="link" style={{ textAlign: "center" }}>
                  Done
                </AppText>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
  },
  arrowButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  centerButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xs,
  },
  dateLabel: {
    minWidth: 100,
    textAlign: "center",
  },
  calendarIcon: {
    marginLeft: Spacing.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  pickerContainer: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    width: "80%",
    maxWidth: 320,
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  pickerTitle: {
    textAlign: "center",
  },
});
