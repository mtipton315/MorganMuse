import React, { useState, useRef } from "react";
import {
  StyleSheet,
  View,
  Platform,
  Pressable,
  Dimensions,
  ActionSheetIOS,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { AppInput } from "@/components/AppInput";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { MyFoodsStorage, FoodStorage } from "@/lib/storage";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";
import { getApiUrl } from "@/lib/query-client";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type ScanLabelRouteProp = RouteProp<RootStackParamList, "ScanLabel">;

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

const FRAME_WIDTH = screenWidth - Spacing.xl * 2;
const FRAME_HEIGHT = (FRAME_WIDTH * 4) / 3;

type ScanMode = "camera" | "review";

interface OCRDebugInfo {
  ocrStatus: string;
  rawTextLength: number;
  rawTextPreview: string;
}

export default function ScanLabelScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ScanLabelRouteProp>();
  const cameraRef = useRef<CameraView>(null);

  const passedMealType = (route.params as any)?.mealType || "lunch";
  const passedDate = (route.params as any)?.date || new Date().toISOString().split("T")[0];

  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<ScanMode>("camera");
  const [scanning, setScanning] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [debugInfo, setDebugInfo] = useState<OCRDebugInfo | null>(null);
  const [showDebug, setShowDebug] = useState(false);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [servingSize, setServingSize] = useState("");
  const [gramsPerServing, setGramsPerServing] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  
  const clearFormFields = () => {
    setName("");
    setBrand("");
    setServingSize("");
    setGramsPerServing("");
    setCalories("");
    setProtein("");
    setCarbs("");
    setFat("");
    setMissingFields([]);
    setDebugInfo(null);
    setOcrError(null);
  };

  const isValid =
    name.trim().length > 0 &&
    servingSize.trim().length > 0 &&
    calories.trim().length > 0 &&
    protein.trim().length > 0 &&
    carbs.trim().length > 0 &&
    fat.trim().length > 0;

  const performOCR = async (imageUri: string) => {
    setScanning(true);
    setOcrError(null);
    clearFormFields();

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
        }
      );

      if (!response.ok) {
        throw new Error("Failed to process image");
      }

      const result = await response.json();

      if (__DEV__) {
        console.log("OCR result:", result);
        setDebugInfo({
          ocrStatus: result.ocrStatus || "unknown",
          rawTextLength: result.rawText?.length || 0,
          rawTextPreview: result.rawText?.substring(0, 200) || "",
        });
      }

      // Check for OCR failures - fail fast
      if (result.ocrStatus === "failed" || result.ocrStatus === "insufficient") {
        const errorMsg = result.error || "Could not read this label. Try better lighting or a closer photo.";
        showOCRErrorOptions(errorMsg);
        return;
      }

      // Check for parse failures
      if (result.ocrStatus === "parse_failed") {
        const errorMsg = result.error || "Could not find nutrition values in this image.";
        showOCRErrorOptions(errorMsg);
        return;
      }

      // Populate form fields from parsed values
      if (result.calories !== undefined) setCalories(result.calories.toString());
      if (result.protein !== undefined) setProtein(result.protein.toString());
      if (result.carbs !== undefined) setCarbs(result.carbs.toString());
      if (result.fat !== undefined) setFat(result.fat.toString());
      if (result.servingSize) setServingSize(result.servingSize);
      if (result.gramsPerServing !== undefined) setGramsPerServing(result.gramsPerServing.toString());

      // Track which fields are missing
      const missing: string[] = [];
      if (result.calories === undefined) missing.push("calories");
      if (result.protein === undefined) missing.push("protein");
      if (result.carbs === undefined) missing.push("carbs");
      if (result.fat === undefined) missing.push("fat");
      setMissingFields(missing);

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      setMode("review");
    } catch (error) {
      console.error("OCR error:", error);
      const isNetworkError = error instanceof TypeError && error.message?.includes("Network");
      const errorMsg = isNetworkError
        ? "Unable to connect. Check your connection and try again."
        : "Failed to process the image. Please try again.";
      showOCRErrorOptions(errorMsg);
    } finally {
      setScanning(false);
    }
  };

  const showOCRErrorOptions = (errorMessage: string = "Could not read nutrition label") => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: errorMessage,
          message: "What would you like to do?",
          options: ["Retake Photo", "Choose from Photos", "Enter Manually", "Cancel"],
          cancelButtonIndex: 3,
        },
        (buttonIndex) => {
          if (buttonIndex === 0) {
            clearFormFields();
            setMode("camera");
          } else if (buttonIndex === 1) {
            handlePickFromGallery();
          } else if (buttonIndex === 2) {
            setOcrError(errorMessage + " Please enter values manually.");
            setMode("review");
          }
        }
      );
    } else {
      Alert.alert(
        errorMessage,
        "What would you like to do?",
        [
          { text: "Retake", onPress: () => { clearFormFields(); setMode("camera"); } },
          { text: "Choose Photo", onPress: handlePickFromGallery },
          {
            text: "Enter Manually",
            onPress: () => {
              setOcrError(errorMessage + " Please enter values manually.");
              setMode("review");
            },
          },
          { text: "Cancel", style: "cancel" },
        ]
      );
    }
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.9,
      });

      if (photo?.uri) {
        // Send full image - Tesseract handles the full frame better than incorrect cropping
        await performOCR(photo.uri);
      }
    } catch (error) {
      console.error("Camera error:", error);
      showOCRErrorOptions("Camera error. Please try again.");
    }
  };

  const handlePickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.9,
    });

    if (!result.canceled && result.assets[0]) {
      await performOCR(result.assets[0].uri);
    }
  };

  const handleSaveToMyFoods = async () => {
    if (!isValid) return;

    const newFood = await MyFoodsStorage.add({
      name: name.trim(),
      brand: brand.trim() || undefined,
      servingLabel: servingSize.trim(),
      gramsPerServing: gramsPerServing ? parseFloat(gramsPerServing) : undefined,
      calories: parseInt(calories) || 0,
      protein: parseFloat(protein) || 0,
      carbs: parseFloat(carbs) || 0,
      fat: parseFloat(fat) || 0,
      source: "custom",
    });

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    Alert.alert("Saved!", `${name} has been added to My Foods.`);
    navigation.goBack();
  };

  const handleSaveAndLogNow = async () => {
    if (!isValid) return;

    const newFood = await MyFoodsStorage.add({
      name: name.trim(),
      brand: brand.trim() || undefined,
      servingLabel: servingSize.trim(),
      gramsPerServing: gramsPerServing ? parseFloat(gramsPerServing) : undefined,
      calories: parseInt(calories) || 0,
      protein: parseFloat(protein) || 0,
      carbs: parseFloat(carbs) || 0,
      fat: parseFloat(fat) || 0,
      source: "custom",
    });

    await FoodStorage.addFoodLog({
      foodId: newFood.id,
      foodName: name.trim(),
      foodSource: "custom",
      quantity: 1,
      unit: "serving",
      mealType: passedMealType,
      calories: parseInt(calories) || 0,
      protein: parseFloat(protein) || 0,
      carbs: parseFloat(carbs) || 0,
      fat: parseFloat(fat) || 0,
      date: passedDate,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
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
            <ActivityIndicator size="large" color={theme.primary} />
            <AppText type="body" style={{ marginTop: Spacing.md }}>
              Loading camera...
            </AppText>
          </View>
        </View>
      );
    }

    if (!permission.granted) {
      return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
          <View style={[styles.centerContent, { paddingTop: headerHeight }]}>
            <View style={[styles.permissionIconCircle, { backgroundColor: theme.primary + "15" }]}>
              <Feather name="camera" size={32} color={theme.primary} />
            </View>
            <AppText type="sectionTitle" style={styles.permissionTitle}>
              Allow Camera Access
            </AppText>
            <AppText type="body" color="secondary" style={styles.permissionText}>
              Point your camera at a nutrition label and we'll read it for you.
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
                  testID="button-open-settings"
                >
                  Open Settings
                </AppButton>
              ) : (
                <AppText type="body" color="secondary" style={{ textAlign: "center" }}>
                  Camera access was denied. Please enable it in your browser settings to scan labels.
                </AppText>
              )
            ) : (
              <AppButton onPress={requestPermission} style={styles.permissionButton} testID="button-enable-camera">
                Allow Camera
              </AppButton>
            )}
            <AppButton
              variant="secondary"
              onPress={() => setMode("review")}
              style={styles.manualButton}
              testID="button-enter-manually"
            >
              Enter Manually Instead
            </AppButton>
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.container, { backgroundColor: "#000" }]}>
        <CameraView ref={cameraRef} style={styles.camera} facing="back">
          <View style={[styles.cameraOverlay, { paddingTop: headerHeight }]}>
            <View style={styles.topMask} />

            <View style={styles.middleRow}>
              <View style={styles.sideMask} />
              <View style={styles.frameContainer}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />
              </View>
              <View style={styles.sideMask} />
            </View>

            <View style={styles.bottomMask}>
              <AppText type="body" style={styles.scanHint}>
                Position the nutrition label within the frame
              </AppText>
              <AppText type="caption" style={styles.scanTip}>
                Fill the frame. Keep label flat. Good lighting.
              </AppText>
              <AppText type="caption" style={styles.scanTip}>
                Make sure the words and numbers are sharp, not blurry.
              </AppText>
            </View>
          </View>
        </CameraView>

        <View
          style={[
            styles.cameraControls,
            { paddingBottom: insets.bottom + Spacing.lg, backgroundColor: "#000" },
          ]}
        >
          <Pressable
            onPress={handlePickFromGallery}
            style={[styles.sideButton, { backgroundColor: "rgba(255,255,255,0.15)" }]}
            disabled={scanning}
          >
            <Feather name="image" size={24} color="#fff" />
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
              style={[styles.captureButtonInner, { backgroundColor: theme.primary }]}
            />
          </Pressable>

          <Pressable
            onPress={() => setMode("review")}
            style={[styles.sideButton, { backgroundColor: "rgba(255,255,255,0.15)" }]}
          >
            <Feather name="edit-3" size={24} color="#fff" />
          </Pressable>
        </View>

        {scanning ? (
          <View style={styles.scanningOverlay}>
            <ActivityIndicator size="large" color="#fff" />
            <AppText type="sectionTitle" style={styles.scanningTitle}>
              Reading label...
            </AppText>
          </View>
        ) : null}
      </View>
    );
  }

  const isFieldMissing = (field: string) => missingFields.includes(field);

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
              Review Label
            </AppText>
            <AppText type="body" color="secondary">
              Verify and edit the scanned values
            </AppText>
          </View>
          <Pressable
            onPress={() => setMode("camera")}
            style={[styles.cameraIcon, { backgroundColor: theme.primary + "15" }]}
          >
            <Feather name="camera" size={22} color={theme.primary} />
          </Pressable>
        </View>

        {__DEV__ && debugInfo ? (
          <Pressable
            onPress={() => setShowDebug(!showDebug)}
            style={[styles.debugBox, { backgroundColor: theme.card }]}
          >
            <View style={styles.debugHeader}>
              <Feather name="code" size={14} color={theme.textSecondary} />
              <AppText type="caption" color="secondary" style={styles.debugTitle}>
                OCR Debug {showDebug ? "(tap to collapse)" : "(tap to expand)"}
              </AppText>
            </View>
            {showDebug ? (
              <View style={styles.debugContent}>
                <AppText type="caption" color="secondary">
                  Status: {debugInfo.ocrStatus}
                </AppText>
                <AppText type="caption" color="secondary">
                  Raw text length: {debugInfo.rawTextLength} chars
                </AppText>
                {debugInfo.rawTextPreview.length > 0 ? (
                  <AppText type="caption" color="secondary" style={styles.debugPreview}>
                    Preview: {debugInfo.rawTextPreview}
                    {debugInfo.rawTextLength > 200 ? "..." : ""}
                  </AppText>
                ) : null}
              </View>
            ) : null}
          </Pressable>
        ) : null}

        {ocrError ? (
          <View style={[styles.errorCard, { backgroundColor: theme.warning + "15" }]}>
            <Feather name="alert-circle" size={18} color={theme.warning} />
            <AppText type="body" style={[styles.errorText, { color: theme.warning }]}>
              {ocrError}
            </AppText>
          </View>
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
            label={`Calories *${isFieldMissing("calories") ? " (missing)" : ""}`}
            placeholder="e.g., 100"
            value={calories}
            onChangeText={setCalories}
            keyboardType="number-pad"
            containerStyle={styles.input}
          />

          <AppInput
            label={`Protein (g) *${isFieldMissing("protein") ? " (missing)" : ""}`}
            placeholder="e.g., 17"
            value={protein}
            onChangeText={setProtein}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />

          <AppInput
            label={`Carbs (g) *${isFieldMissing("carbs") ? " (missing)" : ""}`}
            placeholder="e.g., 6"
            value={carbs}
            onChangeText={setCarbs}
            keyboardType="decimal-pad"
            containerStyle={styles.input}
          />

          <AppInput
            label={`Fat (g) *${isFieldMissing("fat") ? " (missing)" : ""}`}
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
          onPress={handleSaveAndLogNow}
          disabled={!isValid}
          style={styles.primaryButton}
        >
          Save and Log Now
        </AppButton>
        <AppButton
          variant="secondary"
          onPress={handleSaveToMyFoods}
          disabled={!isValid}
          style={styles.secondaryButton}
        >
          Save to My Foods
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
  permissionIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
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
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
  },
  topMask: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  middleRow: {
    flexDirection: "row",
    height: FRAME_HEIGHT,
  },
  sideMask: {
    width: Spacing.xl,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  frameContainer: {
    width: FRAME_WIDTH,
    height: FRAME_HEIGHT,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 24,
    height: 24,
    borderColor: "#fff",
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 8,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 8,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 8,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 8,
  },
  bottomMask: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    paddingTop: Spacing.lg,
  },
  scanHint: {
    color: "#fff",
    textAlign: "center",
  },
  scanTip: {
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
    marginTop: Spacing.xs,
  },
  cameraControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  sideButton: {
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
  scanningOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.8)",
    alignItems: "center",
    justifyContent: "center",
  },
  scanningTitle: {
    color: "#fff",
    marginTop: Spacing.md,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.screenPadding,
    paddingBottom: 180,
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
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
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
    gap: Spacing.sm,
  },
  primaryButton: {
    width: "100%",
  },
  secondaryButton: {
    width: "100%",
  },
  debugBox: {
    marginBottom: Spacing.md,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: "rgba(128, 128, 128, 0.3)",
  },
  debugHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  debugTitle: {
    marginLeft: Spacing.xs,
  },
  debugContent: {
    marginTop: Spacing.xs,
  },
  debugPreview: {
    marginTop: Spacing.xs,
    fontFamily: "monospace",
    fontSize: 10,
  },
});
