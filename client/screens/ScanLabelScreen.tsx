import React, { useState, useRef } from "react";
import { StyleSheet, View, Platform, Pressable, Dimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { MyFoodsStorage } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { getApiUrl } from "@/lib/query-client";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const { width: screenWidth } = Dimensions.get("window");

type ScanMode = "camera" | "manual";

interface OCRResult {
  name?: string;
  brand?: string;
  servingSize?: string;
  gramsPerServing?: number;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

export default function ScanLabelScreen() {
  const { theme } = useTheme();
  const { settings } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();
  const cameraRef = useRef<CameraView>(null);

  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<ScanMode>("camera");
  const [scanning, setScanning] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [servingSize, setServingSize] = useState("");
  const [gramsPerServing, setGramsPerServing] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");

  const isValid =
    name.trim().length > 0 &&
    servingSize.trim().length > 0 &&
    parseInt(calories) >= 0 &&
    parseFloat(protein) >= 0 &&
    parseFloat(carbs) >= 0 &&
    parseFloat(fat) >= 0;

  const performOCR = async (imageUri: string) => {
    setScanning(true);
    setOcrError(null);

    try {
      const formData = new FormData();
      formData.append("image", {
        uri: imageUri,
        type: "image/jpeg",
        name: "nutrition_label.jpg",
      } as any);

      const response = await fetch(
        new URL("/api/ocr/nutrition-label", getApiUrl()).toString(),
        {
          method: "POST",
          body: formData,
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to process image");
      }

      const result: OCRResult = await response.json();
      
      if (result.name) setName(result.name);
      if (result.brand) setBrand(result.brand);
      if (result.servingSize) setServingSize(result.servingSize);
      if (result.gramsPerServing) setGramsPerServing(result.gramsPerServing.toString());
      if (result.calories !== undefined) setCalories(result.calories.toString());
      if (result.protein !== undefined) setProtein(result.protein.toString());
      if (result.carbs !== undefined) setCarbs(result.carbs.toString());
      if (result.fat !== undefined) setFat(result.fat.toString());

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      
      setMode("manual");
    } catch (error) {
      console.error("OCR error:", error);
      setOcrError("Could not read nutrition label. Please enter values manually.");
      setMode("manual");
    } finally {
      setScanning(false);
    }
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });
      
      if (photo?.uri) {
        await performOCR(photo.uri);
      }
    } catch (error) {
      console.error("Camera error:", error);
      setOcrError("Could not take photo. Please try again.");
    }
  };

  const handlePickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await performOCR(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!isValid) return;

    await MyFoodsStorage.add({
      name: name.trim(),
      brand: brand.trim() || undefined,
      servingLabel: servingSize.trim(),
      gramsPerServing: gramsPerServing ? parseFloat(gramsPerServing) : undefined,
      calories: parseInt(calories) || 0,
      protein: parseFloat(protein) || 0,
      carbs: parseFloat(carbs) || 0,
      fat: parseFloat(fat) || 0,
      confidence: "label",
    });

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    navigation.goBack();
  };

  if (mode === "camera") {
    if (!permission) {
      return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
          <View style={[styles.centerContent, { paddingTop: headerHeight }]}>
            <AppText type="body">Loading camera...</AppText>
          </View>
        </View>
      );
    }

    if (!permission.granted) {
      return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
          <View style={[styles.centerContent, { paddingTop: headerHeight }]}>
            <Feather name="camera-off" size={48} color={theme.textSecondary} />
            <AppText type="sectionTitle" style={styles.permissionTitle}>
              Camera Access Required
            </AppText>
            <AppText type="body" color="secondary" style={styles.permissionText}>
              To scan nutrition labels, we need access to your camera.
            </AppText>
            {permission.status === "denied" && !permission.canAskAgain ? (
              Platform.OS !== "web" ? (
                <AppButton
                  onPress={async () => {
                    try {
                      const { Linking } = await import("react-native");
                      await Linking.openSettings();
                    } catch (e) {}
                  }}
                  style={styles.permissionButton}
                >
                  Open Settings
                </AppButton>
              ) : (
                <AppText type="body" color="secondary">
                  Please enable camera in your browser settings.
                </AppText>
              )
            ) : (
              <AppButton onPress={requestPermission} style={styles.permissionButton}>
                Enable Camera
              </AppButton>
            )}
            <AppButton
              variant="secondary"
              onPress={() => setMode("manual")}
              style={styles.manualButton}
            >
              Enter Manually Instead
            </AppButton>
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.cameraContainer, { paddingTop: headerHeight }]}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="back"
          >
            <View style={styles.cameraOverlay}>
              <View style={styles.scanFrame} />
              <AppText type="body" style={styles.scanHint}>
                Position the nutrition label within the frame
              </AppText>
            </View>
          </CameraView>

          <View
            style={[
              styles.cameraControls,
              { paddingBottom: insets.bottom + Spacing.lg },
            ]}
          >
            <Pressable
              onPress={handlePickFromGallery}
              style={[styles.galleryButton, { backgroundColor: theme.card }]}
              disabled={scanning}
            >
              <Feather name="image" size={24} color={theme.text} />
            </Pressable>

            <Pressable
              onPress={handleTakePhoto}
              style={[
                styles.captureButton,
                { borderColor: theme.primary },
                scanning && styles.captureButtonDisabled,
              ]}
              disabled={scanning}
            >
              <View
                style={[
                  styles.captureButtonInner,
                  { backgroundColor: theme.primary },
                ]}
              />
            </Pressable>

            <Pressable
              onPress={() => setMode("manual")}
              style={[styles.manualEntryButton, { backgroundColor: theme.card }]}
            >
              <Feather name="edit-3" size={24} color={theme.text} />
            </Pressable>
          </View>

          {scanning ? (
            <View style={[styles.scanningOverlay, { backgroundColor: theme.background + "E6" }]}>
              <AppText type="sectionTitle">Scanning...</AppText>
              <AppText type="body" color="secondary" style={styles.scanningText}>
                Reading nutrition information
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.titleContainer}>
            <AppText type="titleLarge" style={styles.title}>
              Add from Label
            </AppText>
            <AppText type="body" color="secondary">
              Enter nutrition information manually
            </AppText>
          </View>
          <Pressable
            onPress={() => setMode("camera")}
            style={[styles.cameraIcon, { backgroundColor: theme.primary + "15" }]}
          >
            <Feather name="camera" size={22} color={theme.primary} />
          </Pressable>
        </View>

        {ocrError ? (
          <AppCard style={[styles.errorCard, { backgroundColor: theme.warning + "15" }]}>
            <Feather name="alert-circle" size={18} color={theme.warning} />
            <AppText type="body" style={[styles.errorText, { color: theme.warning }]}>
              {ocrError}
            </AppText>
          </AppCard>
        ) : null}

        <AppCard style={styles.formCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Food Details
          </AppText>
          
          <AppInput
            label="Food Name *"
            placeholder="e.g., Greek Yogurt"
            value={name}
            onChangeText={setName}
            containerStyle={styles.input}
          />

          <AppInput
            label="Brand (optional)"
            placeholder="e.g., Fage"
            value={brand}
            onChangeText={setBrand}
            containerStyle={styles.input}
          />

          <AppInput
            label="Serving Size *"
            placeholder="e.g., 1 cup or 170g"
            value={servingSize}
            onChangeText={setServingSize}
            containerStyle={styles.input}
          />

          <AppInput
            label="Grams per Serving (optional)"
            placeholder="e.g., 170"
            value={gramsPerServing}
            onChangeText={setGramsPerServing}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />
        </AppCard>

        <AppCard style={styles.formCard}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Nutrition Facts (per serving)
          </AppText>

          <AppInput
            label="Calories *"
            placeholder="e.g., 100"
            value={calories}
            onChangeText={setCalories}
            keyboardType="number-pad"
            containerStyle={styles.input}
          />

          <AppInput
            label="Protein (g) *"
            placeholder="e.g., 17"
            value={protein}
            onChangeText={setProtein}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />

          <AppInput
            label="Carbs (g) *"
            placeholder="e.g., 6"
            value={carbs}
            onChangeText={setCarbs}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />

          <AppInput
            label="Fat (g) *"
            placeholder="e.g., 0"
            value={fat}
            onChangeText={setFat}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />
        </AppCard>
      </KeyboardAwareScrollViewCompat>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + Spacing.lg,
            backgroundColor: theme.background,
          },
        ]}
      >
        <AppButton
          onPress={handleSave}
          disabled={!isValid}
          style={styles.saveButton}
        >
          Save Food
        </AppButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
  },
  permissionTitle: {
    marginTop: Spacing.lg,
    textAlign: "center",
  },
  permissionText: {
    marginTop: Spacing.sm,
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  permissionButton: {
    minWidth: 200,
  },
  manualButton: {
    marginTop: Spacing.md,
    minWidth: 200,
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  scanFrame: {
    width: screenWidth - Spacing.xl * 2,
    height: 200,
    borderWidth: 2,
    borderColor: "#fff",
    borderRadius: BorderRadius.md,
    backgroundColor: "transparent",
  },
  scanHint: {
    color: "#fff",
    marginTop: Spacing.lg,
    textAlign: "center",
  },
  cameraControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  galleryButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  captureButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  captureButtonDisabled: {
    opacity: 0.5,
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  manualEntryButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  scanningOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  scanningText: {
    marginTop: Spacing.sm,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: 100,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xl,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  cameraIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: Spacing.md,
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  errorText: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  formCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  input: {
    marginBottom: Spacing.md,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.md,
  },
  saveButton: {
    width: "100%",
  },
});
