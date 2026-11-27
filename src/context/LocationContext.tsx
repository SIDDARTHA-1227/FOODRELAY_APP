import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';

const LOCATION_STORAGE_KEY = '@foodrelay_location_data_v1';
const HAS_PROMPTED_STORAGE_KEY = '@foodrelay_has_prompted_location_v1';

// Default central reference point (Bengaluru)
export const DEFAULT_COORDS = {
  latitude: 12.9716,
  longitude: 77.5946,
  areaName: 'Indiranagar',
  city: 'Bengaluru',
  formattedAddress: '12th Main, HAL 2nd Stage, Indiranagar, Bengaluru - 560038',
};

interface LocationContextType {
  latitude: number;
  longitude: number;
  areaName: string;
  city: string;
  formattedAddress: string;
  permissionStatus: Location.PermissionStatus | 'undetermined';
  isLoading: boolean;
  hasPromptedPermission: boolean;
  isExplanationModalVisible: boolean;
  isManualModalVisible: boolean;
  detectLocation: () => Promise<boolean>;
  setManualLocation: (
    address: string,
    area?: string,
    city?: string,
    lat?: number,
    lng?: number
  ) => Promise<void>;
  openExplanationModal: () => void;
  closeExplanationModal: () => void;
  openManualModal: () => void;
  closeManualModal: () => void;
}

const LocationContext = createContext<LocationContextType>({} as LocationContextType);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, updateProfileLocation } = useAuth();

  const [latitude, setLatitude] = useState<number>(DEFAULT_COORDS.latitude);
  const [longitude, setLongitude] = useState<number>(DEFAULT_COORDS.longitude);
  const [areaName, setAreaName] = useState<string>(DEFAULT_COORDS.areaName);
  const [city, setCity] = useState<string>(DEFAULT_COORDS.city);
  const [formattedAddress, setFormattedAddress] = useState<string>(DEFAULT_COORDS.formattedAddress);
  const [permissionStatus, setPermissionStatus] = useState<Location.PermissionStatus | 'undetermined'>('undetermined');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [hasPromptedPermission, setHasPromptedPermission] = useState<boolean>(false);
  const [isExplanationModalVisible, setIsExplanationModalVisible] = useState<boolean>(false);
  const [isManualModalVisible, setIsManualModalVisible] = useState<boolean>(false);

  // 1. Load saved location and prompt flag from storage on mount
  useEffect(() => {
    const initializeLocation = async () => {
      try {
        const [savedLocStr, hasPromptedStr] = await Promise.all([
          AsyncStorage.getItem(LOCATION_STORAGE_KEY),
          AsyncStorage.getItem(HAS_PROMPTED_STORAGE_KEY),
        ]);

        if (hasPromptedStr) {
          setHasPromptedPermission(true);
        }

        if (savedLocStr) {
          const loc = JSON.parse(savedLocStr);
          if (loc.latitude && loc.longitude) {
            setLatitude(loc.latitude);
            setLongitude(loc.longitude);
          }
          if (loc.areaName) setAreaName(loc.areaName);
          if (loc.city) setCity(loc.city);
          if (loc.formattedAddress) setFormattedAddress(loc.formattedAddress);
        }

        // Check if permission was already granted previously
        const perm = await Location.getForegroundPermissionsAsync();
        setPermissionStatus(perm.status);

        // If not prompted yet, show the friendly explanation on first customer launch
        if (!hasPromptedStr && perm.status !== 'granted') {
          setIsExplanationModalVisible(true);
        }
      } catch (err) {
        console.warn('Location initialization error:', err);
      }
    };

    initializeLocation();
  }, []);

  // 2. Save location changes to storage
  const persistLocation = async (
    lat: number,
    lng: number,
    area: string,
    cityName: string,
    address: string
  ) => {
    try {
      await AsyncStorage.setItem(
        LOCATION_STORAGE_KEY,
        JSON.stringify({
          latitude: lat,
          longitude: lng,
          areaName: area,
          city: cityName,
          formattedAddress: address,
        })
      );
    } catch (e) {
      console.warn('Failed to persist location:', e);
    }
  };

  // 3. Detect current location using expo-location
  const detectLocation = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    setIsExplanationModalVisible(false);

    try {
      // Mark that user was prompted
      await AsyncStorage.setItem(HAS_PROMPTED_STORAGE_KEY, 'true');
      setHasPromptedPermission(true);

      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionStatus(status);

      if (status !== 'granted') {
        // Permission denied -> show manual address picker
        setIsLoading(false);
        setIsManualModalVisible(true);
        return false;
      }

      // Get current position
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude: lat, longitude: lng } = position.coords;
      setLatitude(lat);
      setLongitude(lng);

      // Reverse geocode to get human-readable neighborhood/area & city
      const reverseList = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng,
      });

      let detectedArea = 'Neighborhood Kitchen';
      let detectedCity = 'Bengaluru';
      let fullAddr = '';

      if (reverseList && reverseList.length > 0) {
        const item = reverseList[0];
        detectedArea = item.district || item.subregion || item.name || item.street || 'Bengaluru';
        detectedCity = item.city || item.region || 'Bengaluru';

        const parts = [
          item.name,
          item.street,
          item.district || item.subregion,
          item.city,
          item.postalCode,
        ].filter(Boolean);

        fullAddr = parts.length > 0 ? parts.join(', ') : `${detectedArea}, ${detectedCity}`;
      } else {
        fullAddr = `${detectedArea}, ${detectedCity}`;
      }

      setAreaName(detectedArea);
      setCity(detectedCity);
      setFormattedAddress(fullAddr);

      await persistLocation(lat, lng, detectedArea, detectedCity, fullAddr);
      await updateProfileLocation(lat, lng, fullAddr, detectedArea, detectedCity);
      setIsLoading(false);
      return true;
    } catch (err) {
      console.warn('Location detection failed:', err);
      setIsLoading(false);
      setIsManualModalVisible(true);
      return false;
    }
  }, []);

  // 4. Manually set location/address
  const setManualLocation = async (
    address: string,
    area?: string,
    cityName?: string,
    lat?: number,
    lng?: number
  ) => {
    const finalArea = area || address.split(',')[0] || 'Bengaluru';
    const finalCity = cityName || 'Bengaluru';
    const finalLat = lat || latitude || DEFAULT_COORDS.latitude;
    const finalLng = lng || longitude || DEFAULT_COORDS.longitude;

    setFormattedAddress(address);
    setAreaName(finalArea);
    setCity(finalCity);
    setLatitude(finalLat);
    setLongitude(finalLng);

    setIsManualModalVisible(false);
    await persistLocation(finalLat, finalLng, finalArea, finalCity, address);
    await updateProfileLocation(finalLat, finalLng, address, finalArea, finalCity);
  };

  return (
    <LocationContext.Provider
      value={{
        latitude,
        longitude,
        areaName,
        city,
        formattedAddress,
        permissionStatus,
        isLoading,
        hasPromptedPermission,
        isExplanationModalVisible,
        isManualModalVisible,
        detectLocation,
        setManualLocation,
        openExplanationModal: () => setIsExplanationModalVisible(true),
        closeExplanationModal: () => setIsExplanationModalVisible(false),
        openManualModal: () => setIsManualModalVisible(true),
        closeManualModal: () => setIsManualModalVisible(false),
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => useContext(LocationContext);
