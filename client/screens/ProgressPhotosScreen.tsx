import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  Platform,
  Modal,
  Dimensions,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as MediaLibrary from "expo-media-library";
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

  const [showActionModal, setShowActionModal] = useState(false);
  const [actionPhoto, setActionPhoto] = useState<ProgressPhoto | null>(null);
  const [showEditDateModal, setShowEditDateModal] = useState(false);
  const [editDate, setEditDate] = useState(new Date());

  const [showDateModal, setShowDateModal] = useState(false);
  const [pendingPhotoUri, setPendingPhotoUri] = useState<string | null>(null);
  const [newPhotoDate, setNewPhotoDate] = useState(new Date());

  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions();
  const [cameraPermission, requestCameraPermission] = ImagePicker.useCameraPermissions();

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

  const handleTakePhoto = async () => {
    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) {
        return;
      }
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPendingPhotoUri(result.assets[0].uri);
      setNewPhotoDate(new Date());
      setShowDateModal(true);
    }
  };

  const handlePickPhoto = async () => {
    if (!mediaPermission?.granted) {
      const result = await requestMediaPermission();
      if (!result.granted) {
        return;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPendingPhotoUri(result.assets[0].uri);
      setNewPhotoDate(new Date());
      setShowDateModal(true);
    }
  };

  const handleSaveNewPhoto = async () => {
    if (!pendingPhotoUri) return;
    try {
      await ProgressPhotoStorage.add({
        uri: pendingPhotoUri,
        date: newPhotoDate.toISOString().split("T")[0],
      });

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      setShowDateModal(false);
      setPendingPhotoUri(null);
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
    } else {
      setActionPhoto(photo);
      setShowActionModal(true);
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }
  };

  const handleEditDate = () => {
    if (!actionPhoto) return;
    setEditDate(new Date(actionPhoto.date + "T12:00:00"));
    setShowActionModal(false);
    setShowEditDateModal(true);
  };

  const handleSaveEditDate = async () => {
    if (!actionPhoto) return;
    try {
      await ProgressPhotoStorage.update(actionPhoto.id, {
        date: editDate.toISOString().split("T")[0],
      });
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setShowEditDateModal(false);
      setActionPhoto(null);
      loadPhotos();
    } catch (error) {
      console.error("Error updating photo date:", error);
    }
  };

  const handleDeletePhoto = async () => {
    if (!actionPhoto) return;
    try {
      await ProgressPhotoStorage.delete(actionPhoto.id);
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
      setShowActionModal(false);
      setActionPhoto(null);
      loadPhotos();
    } catch (error) {
      console.error("Error deleting photo:", error);
    }
  };

  const handleCompare = () => {
    if (selectedPhotos.length === 2) {
      setShowCompareModal(true);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr + "T12:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const toggleCompareMode = () => {
    setCompareMode(!compareMode);
    setSelectedPhotos([]);
  };

  if (!mediaPermission || !cameraPermission) {
    return <View style={[styles.container, { backgroundColor: theme.background }]} />;
  }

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
            testID="button-take-photo"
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
            testID="button-from-gallery"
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
              testID="button-compare-photos"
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
                  style={[
                    styles.photoCard,
                    {
                      borderColor: isSelected ? theme.primary : "transparent",
                      borderWidth: isSelected ? 3 : 0,
                    },
                  ]}
                  testID={`photo-card-${photo.id}`}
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
              best comparison. Tap a photo to edit its date or delete it.
            </AppText>
          </View>
        </AppCard>
      </ScrollView>

      <Modal
        visible={showDateModal}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setShowDateModal(false);
          setPendingPhotoUri(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalContent, { backgroundColor: theme.background }]}
          >
            <View style={styles.modalPadding}>
              <View style={styles.modalHeader}>
                <AppText type="sectionTitle">Set Photo Date</AppText>
                <Pressable
                  onPress={() => {
                    setShowDateModal(false);
                    setPendingPhotoUri(null);
                  }}
                >
                  <Feather name="x" size={24} color={theme.text} />
                </Pressable>
              </View>

              <AppText
                type="body"
                color="secondary"
                style={styles.modalSubtext}
              >
                When was this photo taken?
              </AppText>

              <DatePicker
                label="Date"
                value={newPhotoDate}
                onChange={setNewPhotoDate}
                maximumDate={new Date()}
                containerStyle={styles.modalInput}
              />

              <AppButton
                onPress={handleSaveNewPhoto}
                style={styles.modalSaveButton}
                testID="button-save-new-photo"
              >
                Save Photo
              </AppButton>
            </View>

            <View
              style={[
                styles.modalFooterPadding,
                { height: insets.bottom + Spacing.lg },
              ]}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={showActionModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowActionModal(false)}
      >
        <Pressable
          style={styles.actionOverlay}
          onPress={() => setShowActionModal(false)}
        >
          <View style={[styles.actionSheet, { backgroundColor: theme.card }]}>
            {actionPhoto ? (
              <View style={styles.actionPreview}>
                <Image
                  source={{ uri: actionPhoto.uri }}
                  style={styles.actionThumb}
                  contentFit="cover"
                />
                <View style={styles.actionInfo}>
                  <AppText type="sectionTitle">Photo</AppText>
                  <AppText type="body" color="secondary">
                    {formatDate(actionPhoto.date)}
                  </AppText>
                </View>
              </View>
            ) : null}

            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleEditDate}
              testID="button-edit-date"
            >
              <Feather name="calendar" size={20} color={theme.primary} />
              <AppText type="body" style={styles.actionText}>
                Edit Date
              </AppText>
            </Pressable>

            <Pressable
              style={[styles.actionItem, { borderBottomColor: theme.divider }]}
              onPress={handleDeletePhoto}
              testID="button-delete-photo"
            >
              <Feather name="trash-2" size={20} color="#E53E3E" />
              <AppText
                type="body"
                style={[styles.actionText, { color: "#E53E3E" }]}
              >
                Delete Photo
              </AppText>
            </Pressable>

            <Pressable
              style={styles.actionItem}
              onPress={() => setShowActionModal(false)}
            >
              <Feather name="x" size={20} color={theme.textSecondary} />
              <AppText type="body" color="secondary" style={styles.actionText}>
                Cancel
              </AppText>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={showEditDateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditDateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalContent, { backgroundColor: theme.background }]}
          >
            <View style={styles.modalPadding}>
              <View style={styles.modalHeader}>
                <AppText type="sectionTitle">Edit Photo Date</AppText>
                <Pressable onPress={() => setShowEditDateModal(false)}>
                  <Feather name="x" size={24} color={theme.text} />
                </Pressable>
              </View>

              <DatePicker
                label="Date"
                value={editDate}
                onChange={setEditDate}
                maximumDate={new Date()}
                containerStyle={styles.modalInput}
              />

              <AppButton
                onPress={handleSaveEditDate}
                style={styles.modalSaveButton}
                testID="button-save-edit-date"
              >
                Save Date
              </AppButton>
            </View>

            <View
              style={[
                styles.modalFooterPadding,
                { height: insets.bottom + Spacing.lg },
              ]}
            />
          </View>
        </View>
      </Modal>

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
            {selectedPhotos.map((photo) => (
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
  },
  modalPadding: {
    padding: Spacing.screenPadding,
    paddingTop: Spacing.xl,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  modalSubtext: {
    marginBottom: Spacing.lg,
  },
  modalInput: {
    marginBottom: Spacing.lg,
  },
  modalSaveButton: {
    width: "100%",
  },
  modalFooterPadding: {
    width: "100%",
  },
  actionOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  actionSheet: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
  },
  actionPreview: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.lg,
    paddingBottom: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.08)",
  },
  actionThumb: {
    width: 56,
    height: 72,
    borderRadius: BorderRadius.sm,
  },
  actionInfo: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
  },
  actionText: {
    marginLeft: Spacing.md,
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
