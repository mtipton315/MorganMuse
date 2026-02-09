import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  Platform,
  Modal,
  Dimensions,
  Alert,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { EmptyState } from "@/components/EmptyState";
import { DatePicker } from "@/components/DatePicker";
import { useTheme } from "@/hooks/useTheme";
import { ProgressPhotoStorage, ProgressPhoto } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";

const { width: screenWidth } = Dimensions.get("window");

export default function ProgressPhotosScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<ProgressPhoto[]>([]);
  const [compareMode, setCompareMode] = useState(false);

  const loadPhotos = useCallback(async () => {
    try {
      const allPhotos = await ProgressPhotoStorage.getAll();
      setPhotos(
        allPhotos.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        )
      );
    } catch (error) {
      console.error("Error loading photos:", error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPhotos();
    }, [loadPhotos])
  );

  const showPermissionAlert = (type: "camera" | "photos") => {
    const title = type === "camera" ? "Camera Access Needed" : "Photo Access Needed";
    const message =
      type === "camera"
        ? "MacroMuse needs camera access to take progress photos. Please allow access in Settings."
        : "MacroMuse needs access to your photos to add progress photos. Please allow access in Settings.";

    const buttons: any[] = [{ text: "Not Now", style: "cancel" }];
    if (Platform.OS !== "web") {
      buttons.push({
        text: "Open Settings",
        onPress: () => {
          try {
            Linking.openSettings();
          } catch (e) {}
        },
      });
    }
    Alert.alert(title, message, buttons);
  };

  const handleTakePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (!permissionResult.granted) {
      showPermissionAlert("camera");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await savePhoto(result.assets[0].uri);
    }
  };

  const handlePickPhoto = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      showPermissionAlert("photos");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await savePhoto(result.assets[0].uri);
    }
  };

  const savePhoto = async (uri: string) => {
    try {
      await ProgressPhotoStorage.add({
        uri,
        date: new Date().toISOString().split("T")[0],
      });

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      loadPhotos();
    } catch (error) {
      console.error("Error saving photo:", error);
    }
  };

  const handlePhotoPress = (photo: ProgressPhoto) => {
    if (compareMode) {
      if (selectedPhotos.find((p) => p.id === photo.id)) {
        setSelectedPhotos(selectedPhotos.filter((p) => p.id !== photo.id));
      } else if (selectedPhotos.length < 2) {
        setSelectedPhotos([...selectedPhotos, photo]);
      }
    }
  };

  const handleCompare = () => {
    if (selectedPhotos.length === 2) {
      setShowCompareModal(true);
    }
  };

  const handleDeletePhoto = async (id: string) => {
    try {
      await ProgressPhotoStorage.delete(id);
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      loadPhotos();
    } catch (error) {
      console.error("Error deleting photo:", error);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const toggleCompareMode = () => {
    setCompareMode(!compareMode);
    setSelectedPhotos([]);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: insets.bottom + Spacing.xl + 80,
          },
        ]}
      >
        <AppText type="titleLarge" style={styles.title}>
          Progress Photos
        </AppText>
        <AppText type="body" color="secondary" style={styles.subtitle}>
          Track your visual progress over time
        </AppText>

        <View style={styles.actionButtons}>
          <AppButton
            variant="secondary"
            onPress={handleTakePhoto}
            style={styles.actionButton}
          >
            <Feather
              name="camera"
              size={18}
              color={theme.text}
              style={styles.buttonIcon}
            />
            Take Photo
          </AppButton>
          <AppButton
            variant="secondary"
            onPress={handlePickPhoto}
            style={styles.actionButton}
          >
            <Feather
              name="image"
              size={18}
              color={theme.text}
              style={styles.buttonIcon}
            />
            From Gallery
          </AppButton>
        </View>

        {photos.length > 1 ? (
          <View style={styles.compareToggle}>
            <AppButton
              variant={compareMode ? "primary" : "secondary"}
              onPress={toggleCompareMode}
              style={styles.compareButton}
            >
              {compareMode ? "Cancel Compare" : "Compare Photos"}
            </AppButton>
            {compareMode && selectedPhotos.length === 2 ? (
              <AppButton onPress={handleCompare} style={styles.compareButton}>
                View Side by Side
              </AppButton>
            ) : null}
          </View>
        ) : null}

        {compareMode && selectedPhotos.length < 2 ? (
          <AppCard style={styles.hintCard}>
            <AppText type="body" color="secondary">
              Select {2 - selectedPhotos.length} more photo
              {2 - selectedPhotos.length > 1 ? "s" : ""} to compare
            </AppText>
          </AppCard>
        ) : null}

        {photos.length > 0 ? (
          <View style={styles.photoGrid}>
            {photos.map((photo) => {
              const isSelected = selectedPhotos.find((p) => p.id === photo.id);
              return (
                <Pressable
                  key={photo.id}
                  onPress={() => handlePhotoPress(photo)}
                  onLongPress={() => handleDeletePhoto(photo.id)}
                  style={[
                    styles.photoCard,
                    {
                      borderColor: isSelected ? theme.primary : "transparent",
                      borderWidth: isSelected ? 3 : 0,
                    },
                  ]}
                >
                  <Image
                    source={{ uri: photo.uri }}
                    style={styles.photo}
                    contentFit="cover"
                  />
                  <View
                    style={[
                      styles.photoDateBadge,
                      { backgroundColor: theme.card },
                    ]}
                  >
                    <AppText type="caption">{formatDate(photo.date)}</AppText>
                  </View>
                  {isSelected ? (
                    <View
                      style={[
                        styles.selectedBadge,
                        { backgroundColor: theme.primary },
                      ]}
                    >
                      <Feather
                        name="check"
                        size={16}
                        color={theme.buttonText}
                      />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <EmptyState
            icon="camera"
            title="No progress photos yet"
            message="Take photos to track your visual progress over time"
          />
        )}

        <AppCard style={styles.tipCard}>
          <View style={styles.tipRow}>
            <Feather name="info" size={18} color={theme.primary} />
            <AppText type="body" color="secondary" style={styles.tipText}>
              Tip: Take photos in the same location, lighting, and pose for the
              best comparison. Long press on a photo to delete it.
            </AppText>
          </View>
        </AppCard>
      </ScrollView>

      <Modal
        visible={showCompareModal}
        animationType="slide"
        onRequestClose={() => setShowCompareModal(false)}
      >
        <View
          style={[styles.compareModal, { backgroundColor: theme.background }]}
        >
          <View
            style={[
              styles.compareHeader,
              { paddingTop: insets.top + Spacing.md },
            ]}
          >
            <AppText type="sectionTitle">Side by Side</AppText>
            <Pressable onPress={() => setShowCompareModal(false)}>
              <Feather name="x" size={24} color={theme.text} />
            </Pressable>
          </View>

          <View style={styles.compareContent}>
            {selectedPhotos.map((photo, index) => (
              <View key={photo.id} style={styles.comparePhotoContainer}>
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.comparePhoto}
                  contentFit="cover"
                />
                <View
                  style={[
                    styles.compareDateBadge,
                    { backgroundColor: theme.card },
                  ]}
                >
                  <AppText type="bodyMedium">{formatDate(photo.date)}</AppText>
                </View>
              </View>
            ))}
          </View>

          <View
            style={[
              styles.compareFooter,
              { paddingBottom: insets.bottom + Spacing.lg },
            ]}
          >
            <AppButton
              variant="secondary"
              onPress={() => setShowCompareModal(false)}
              style={styles.closeButton}
            >
              Close
            </AppButton>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  subtitle: {
    marginBottom: Spacing.xl,
  },
  actionButtons: {
    flexDirection: "row",
    marginBottom: Spacing.lg,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: Spacing.xs,
    flexDirection: "row",
  },
  buttonIcon: {
    marginRight: Spacing.sm,
  },
  compareToggle: {
    flexDirection: "row",
    marginBottom: Spacing.lg,
  },
  compareButton: {
    flex: 1,
    marginHorizontal: Spacing.xs,
  },
  hintCard: {
    marginBottom: Spacing.lg,
    alignItems: "center",
  },
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -Spacing.xs,
  },
  photoCard: {
    width: (screenWidth - Spacing.screenPadding * 2 - Spacing.md) / 2,
    aspectRatio: 3 / 4,
    marginHorizontal: Spacing.xs,
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  photo: {
    width: "100%",
    height: "100%",
  },
  photoDateBadge: {
    position: "absolute",
    bottom: Spacing.sm,
    left: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  selectedBadge: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  tipCard: {
    marginTop: Spacing.lg,
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  tipText: {
    flex: 1,
    marginLeft: Spacing.sm,
    lineHeight: 22,
  },
  compareModal: {
    flex: 1,
  },
  compareHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: Spacing.md,
  },
  compareContent: {
    flex: 1,
    flexDirection: "row",
    paddingHorizontal: Spacing.sm,
  },
  comparePhotoContainer: {
    flex: 1,
    marginHorizontal: Spacing.xs,
  },
  comparePhoto: {
    flex: 1,
    borderRadius: BorderRadius.md,
  },
  compareDateBadge: {
    position: "absolute",
    bottom: Spacing.md,
    left: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  compareFooter: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.lg,
  },
  closeButton: {
    width: "100%",
  },
});
