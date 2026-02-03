import React, { useState, useMemo } from "react";
import {
  StyleSheet,
  View,
  Modal,
  Pressable,
  FlatList,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import {
  EXERCISE_MET_DATA,
  POPULAR_EXERCISE_IDS,
  CATEGORY_LABELS,
  ExerciseData,
} from "@/constants/exercises";

interface ExercisePickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (exercise: ExerciseData) => void;
  selectedId?: string;
}

export function ExercisePicker({
  visible,
  onClose,
  onSelect,
  selectedId,
}: ExercisePickerProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState("");

  const popularExercises = useMemo(() => {
    return EXERCISE_MET_DATA.filter((e) => POPULAR_EXERCISE_IDS.includes(e.id));
  }, []);

  const filteredExercises = useMemo(() => {
    if (!searchQuery.trim()) {
      return EXERCISE_MET_DATA;
    }
    const query = searchQuery.toLowerCase();
    return EXERCISE_MET_DATA.filter(
      (e) =>
        e.name.toLowerCase().includes(query) ||
        e.category.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const handleSelect = (exercise: ExerciseData) => {
    onSelect(exercise);
    setSearchQuery("");
    onClose();
  };

  const renderExercise = ({ item }: { item: ExerciseData }) => (
    <Pressable
      style={[
        styles.exerciseItem,
        {
          backgroundColor: item.id === selectedId ? theme.primary + "15" : "transparent",
          borderBottomColor: theme.divider,
        },
      ]}
      onPress={() => handleSelect(item)}
    >
      <View style={styles.exerciseContent}>
        <AppText type="bodyMedium">{item.name}</AppText>
        <AppText type="caption" color="secondary">
          {CATEGORY_LABELS[item.category]}
        </AppText>
      </View>
      {item.id === selectedId ? (
        <Feather name="check" size={20} color={theme.primary} />
      ) : null}
    </Pressable>
  );

  const ListHeader = () => (
    <View>
      {!searchQuery.trim() ? (
        <>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Popular
          </AppText>
          {popularExercises.map((exercise) => (
            <Pressable
              key={exercise.id}
              style={[
                styles.exerciseItem,
                {
                  backgroundColor:
                    exercise.id === selectedId ? theme.primary + "15" : "transparent",
                  borderBottomColor: theme.divider,
                },
              ]}
              onPress={() => handleSelect(exercise)}
            >
              <View style={styles.exerciseContent}>
                <AppText type="bodyMedium">{exercise.name}</AppText>
                <AppText type="caption" color="secondary">
                  {CATEGORY_LABELS[exercise.category]}
                </AppText>
              </View>
              {exercise.id === selectedId ? (
                <Feather name="check" size={20} color={theme.primary} />
              ) : null}
            </Pressable>
          ))}
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            All Exercises
          </AppText>
        </>
      ) : null}
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
          <View style={styles.headerRow}>
            <AppText type="titleLarge">Select Exercise</AppText>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color={theme.text} />
            </Pressable>
          </View>

          <View
            style={[
              styles.searchContainer,
              { backgroundColor: theme.card, borderColor: theme.divider },
            ]}
          >
            <Feather name="search" size={18} color={theme.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search exercises..."
              placeholderTextColor={theme.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 ? (
              <Pressable onPress={() => setSearchQuery("")}>
                <Feather name="x-circle" size={18} color={theme.textSecondary} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <FlatList
          data={filteredExercises}
          keyExtractor={(item) => item.id}
          renderItem={renderExercise}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + Spacing.xl },
          ]}
          keyboardShouldPersistTaps="handled"
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: Spacing.sm,
    fontSize: 16,
    paddingVertical: Spacing.xs,
  },
  listContent: {
    paddingHorizontal: Spacing.screenPadding,
  },
  sectionTitle: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  exerciseItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  exerciseContent: {
    flex: 1,
  },
});
