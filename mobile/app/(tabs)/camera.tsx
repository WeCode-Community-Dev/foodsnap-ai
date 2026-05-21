import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Linking,
  Alert,
  Dimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { analyzeFood } from '../../src/api/food';

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [selectedMealType, setSelectedMealType] = useState<MealType>('lunch');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const cameraRef = useRef<CameraView | null>(null);

  // Auto-detect meal type on mount based on local time
  useEffect(() => {
    const hours = new Date().getHours();
    if (hours < 11) {
      setSelectedMealType('breakfast');
    } else if (hours >= 11 && hours < 14) {
      setSelectedMealType('lunch');
    } else if (hours >= 14 && hours < 17) {
      setSelectedMealType('snack');
    } else {
      setSelectedMealType('dinner');
    }
  }, []);

  // Timer for loading text transitions during analysis
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (analyzing) {
      setElapsedTime(0);
      interval = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [analyzing]);

  const getLoadingText = () => {
    if (elapsedTime < 3) return 'Analyzing your meal...';
    if (elapsedTime < 6) return 'Identifying food items...';
    return 'Looking up nutrition data...';
  };

  if (!permission) {
    // Camera permissions are still loading
    return <View style={styles.blackScreen} />;
  }

  if (!permission.granted) {
    // Camera permissions are not granted yet
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.emoji}>📷</Text>
        <Text style={styles.permissionTitle}>Camera Permission Required</Text>
        <Text style={styles.permissionDescription}>
          FoodSnap AI needs camera access to photograph your meals for automatic nutrition analysis.
        </Text>
        <TouchableOpacity style={styles.primaryButton} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.secondaryButton, { marginTop: 12 }]} 
          onPress={() => Linking.openSettings()}
        >
          <Text style={styles.secondaryButtonText}>Open System Settings</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleCapture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.7,
          skipProcessing: false,
        });
        if (photo?.uri) {
          setPhotoUri(photo.uri);
        }
      } catch (error) {
        console.error('Error taking photo:', error);
        Alert.alert('Error', 'Failed to take photo. Please try again.');
      }
    }
  };

  const handlePickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Denied', 'You need to grant photo gallery access to pick images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to select image from gallery.');
    }
  };

  const handleUsePhoto = async () => {
    if (!photoUri) return;
    
    setAnalyzing(true);
    try {
      const result = await analyzeFood(photoUri, selectedMealType);
      setAnalyzing(false);
      setPhotoUri(null);
      // Navigate to results screen with parsed JSON string
      router.push({
        pathname: '/results',
        params: { data: JSON.stringify(result) },
      });
    } catch (error: any) {
      setAnalyzing(false);
      Alert.alert(
        'Analysis Failed',
        error.message || 'Something went wrong while analyzing your meal. Please try again.'
      );
    }
  };

  const handleRetake = () => {
    setPhotoUri(null);
  };

  // Rendering STATE 2: Photo Preview/Analyzing
  if (photoUri) {
    return (
      <View style={styles.container}>
        <Image source={{ uri: photoUri }} style={styles.fullScreenImage} />
        
        {analyzing ? (
          <View style={styles.overlayContainer}>
            <ActivityIndicator size="large" color="#2E7D32" />
            <Text style={styles.loadingText}>{getLoadingText()}</Text>
            <Text style={styles.loadingTimer}>{elapsedTime}s elapsed</Text>
          </View>
        ) : (
          <View style={styles.previewActionContainer}>
            <View style={styles.previewHeader}>
              <Text style={styles.previewHeaderText}>Verify Meal Photo</Text>
            </View>
            <View style={styles.previewButtonRow}>
              <TouchableOpacity style={styles.previewSecondaryButton} onPress={handleRetake}>
                <Text style={styles.previewSecondaryButtonText}>Retake</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.previewPrimaryButton} onPress={handleUsePhoto}>
                <Text style={styles.previewPrimaryButtonText}>Use Photo</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  }

  // Rendering STATE 1: Ready to Snap
  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} ref={cameraRef} facing="back">
        {/* Overlay top bar instructions */}
        <View style={styles.cameraHeader}>
          <Text style={styles.cameraTitle}>Snap Your Meal</Text>
          <Text style={styles.cameraSubtitle}>Center food in the frame for best results</Text>
        </View>

        {/* Bottom controls overlay */}
        <View style={styles.bottomControlsContainer}>
          {/* Meal type selection chips */}
          <View style={styles.chipsContainer}>
            {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.chip,
                  selectedMealType === type && styles.activeChip,
                ]}
                onPress={() => setSelectedMealType(type)}
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedMealType === type && styles.activeChipText,
                  ]}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Snap trigger & Gallery picker row */}
          <View style={styles.shutterContainer}>
            <View style={styles.shutterPlaceholder} />
            
            <TouchableOpacity style={styles.shutterButton} onPress={handleCapture}>
              <View style={styles.shutterInner} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.galleryButton} onPress={handlePickImage}>
              <Text style={styles.galleryIcon}>🖼️</Text>
              <Text style={styles.galleryText}>Gallery</Text>
            </TouchableOpacity>
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  blackScreen: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cameraHeader: {
    paddingTop: 50,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  cameraTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  cameraSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginTop: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  bottomControlsContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingBottom: 30,
    paddingTop: 15,
  },
  chipsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  activeChip: {
    backgroundColor: '#2E7D32',
    borderColor: '#2E7D32',
  },
  chipText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  activeChipText: {
    color: '#fff',
  },
  shutterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
  },
  shutterPlaceholder: {
    width: 60,
  },
  shutterButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
  },
  galleryButton: {
    width: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  galleryText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    textAlign: 'center',
  },
  loadingTimer: {
    color: '#aaa',
    fontSize: 14,
    marginTop: 8,
  },
  previewActionContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingBottom: 40,
    paddingTop: 20,
    paddingHorizontal: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  previewHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  previewHeaderText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  previewButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  previewSecondaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    marginRight: 10,
  },
  previewSecondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  previewPrimaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#2E7D32',
    alignItems: 'center',
    marginLeft: 10,
  },
  previewPrimaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 30,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 20,
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionDescription: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  primaryButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#ccc',
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
