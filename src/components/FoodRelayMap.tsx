import React from 'react';
import { View, Text, StyleSheet, Platform, Image } from 'react-native';
import { colors } from '../theme/colors';
import { Ionicons } from '@expo/vector-icons';

interface MapCoordinate {
  latitude: number;
  longitude: number;
}

interface FoodRelayMapProps {
  kitchenCoord?: MapCoordinate;
  kitchenName?: string;
  dropCoord?: MapCoordinate;
  dropAddress?: string;
  partnerCoord?: MapCoordinate;
  partnerHeading?: number;
  partnerName?: string;
  partnerVehicle?: string;
  style?: any;
}

export const FoodRelayMap: React.FC<FoodRelayMapProps> = ({
  kitchenCoord = { latitude: 12.9784, longitude: 77.6408 },
  kitchenName = 'Home Kitchen',
  dropCoord = { latitude: 12.9716, longitude: 77.6350 },
  dropAddress = 'Delivery Address',
  partnerCoord,
  partnerHeading = 0,
  partnerName = 'Delivery Partner',
  partnerVehicle = 'Bike',
  style,
}) => {
  // Check if we can safely render native MapView
  if (Platform.OS !== 'web') {
    try {
      const MapViewModule = require('react-native-maps');
      const MapView = MapViewModule.default || MapViewModule;
      const { Marker, Polyline } = MapViewModule;

      const initialLat = partnerCoord?.latitude || kitchenCoord.latitude;
      const initialLng = partnerCoord?.longitude || kitchenCoord.longitude;

      return (
        <View style={[styles.mapContainer, style]}>
          <MapView
            style={StyleSheet.absoluteFill}
            initialRegion={{
              latitude: initialLat,
              longitude: initialLng,
              latitudeDelta: 0.035,
              longitudeDelta: 0.035,
            }}
            showsUserLocation={false}
            showsCompass={true}
          >
            {/* Kitchen Marker */}
            {kitchenCoord && (
              <Marker
                coordinate={kitchenCoord}
                title={kitchenName}
                description="Verified Home Kitchen Pickup"
              >
                <View style={styles.kitchenMarker}>
                  <Ionicons name="restaurant" size={16} color="#FFFFFF" />
                </View>
              </Marker>
            )}

            {/* Customer Drop Marker */}
            {dropCoord && (
              <Marker
                coordinate={dropCoord}
                title="Customer Drop"
                description={dropAddress}
              >
                <View style={styles.dropMarker}>
                  <Ionicons name="home" size={16} color="#FFFFFF" />
                </View>
              </Marker>
            )}

            {/* Delivery Partner Live Moving Marker */}
            {partnerCoord && (
              <Marker
                coordinate={partnerCoord}
                title={partnerName}
                description={`Delivering on ${partnerVehicle}`}
                anchor={{ x: 0.5, y: 0.5 }}
              >
                <View style={[styles.partnerMarker, { transform: [{ rotate: `${partnerHeading}deg` }] }]}>
                  <Ionicons
                    name={partnerVehicle === 'Cycle' ? 'bicycle' : 'speedometer-outline'}
                    size={18}
                    color="#FFFFFF"
                  />
                </View>
              </Marker>
            )}

            {/* Polyline Route */}
            {kitchenCoord && dropCoord && (
              <Polyline
                coordinates={[
                  kitchenCoord,
                  partnerCoord || kitchenCoord,
                  dropCoord,
                ]}
                strokeColor={colors.green.primary}
                strokeWidth={3}
                lineDashPattern={[5, 5]}
              />
            )}
          </MapView>
        </View>
      );
    } catch (e) {
      // Fallback if native module not ready
    }
  }

  // Fallback for Web or restricted environments
  return (
    <View style={[styles.fallbackContainer, style]}>
      {/* Route grid background */}
      <View style={styles.gridOverlay}>
        <View style={styles.gridLineHorizontal} />
        <View style={styles.gridLineHorizontal} />
        <View style={styles.gridLineVertical} />
        <View style={styles.gridLineVertical} />
      </View>

      {/* Simulated Live Route Points */}
      <View style={styles.fallbackRoute}>
        {/* Kitchen Marker */}
        <View style={styles.fallbackStop}>
          <View style={styles.kitchenMarker}>
            <Ionicons name="restaurant" size={16} color="#FFFFFF" />
          </View>
          <Text style={styles.fallbackLabel}>{kitchenName}</Text>
          <Text style={styles.fallbackSub}>Pickup</Text>
        </View>

        {/* Live Partner Icon */}
        <View style={styles.fallbackMiddle}>
          <View style={styles.dottedPath} />
          <View style={[styles.partnerMarker, styles.partnerPulse]}>
            <Ionicons
              name={partnerVehicle === 'Cycle' ? 'bicycle' : 'speedometer-outline'}
              size={18}
              color="#FFFFFF"
            />
          </View>
          <Text style={styles.partnerNameLabel}>
            {partnerName} ({partnerVehicle})
          </Text>
        </View>

        {/* Drop Marker */}
        <View style={styles.fallbackStop}>
          <View style={styles.dropMarker}>
            <Ionicons name="home" size={16} color="#FFFFFF" />
          </View>
          <Text style={styles.fallbackLabel} numberOfLines={1}>
            {dropAddress}
          </Text>
          <Text style={styles.fallbackSub}>Drop-off</Text>
        </View>
      </View>

      <View style={styles.gpsLivePill}>
        <View style={styles.greenPulseDot} />
        <Text style={styles.gpsLiveText}>GPS Route Active</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  mapContainer: {
    width: '100%',
    height: 240,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: colors.cream.border,
  },
  kitchenMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.terracotta.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  dropMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.green.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  partnerMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0284C7',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  partnerPulse: {
    marginBottom: 4,
  },
  partnerNameLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284C7',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  fallbackContainer: {
    width: '100%',
    height: 220,
    backgroundColor: '#F0FDF4',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  gridOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-around',
  },
  gridLineHorizontal: {
    height: 1,
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    width: '100%',
  },
  gridLineVertical: {
    width: 1,
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    height: '100%',
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
  },
  fallbackRoute: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    zIndex: 2,
    paddingHorizontal: 8,
  },
  fallbackStop: {
    alignItems: 'center',
    width: 90,
  },
  fallbackLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.primary,
    marginTop: 6,
    textAlign: 'center',
  },
  fallbackSub: {
    fontSize: 10,
    color: colors.text.muted,
  },
  fallbackMiddle: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  dottedPath: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    height: 2,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: colors.green.primary,
    zIndex: -1,
  },
  gpsLivePill: {
    position: 'absolute',
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  greenPulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#16A34A',
  },
  gpsLiveText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16A34A',
  },
});
