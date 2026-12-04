import { Button, colors, Icon, radius, spacing, Text, TextField } from '@hungerly/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { isValidPoint, type MapPoint } from './location';

interface LocationPickerProps {
  latitude: number | null;
  longitude: number | null;
  onChange: (point: MapPoint) => void;
  suggestedQuery: string;
  errorText?: string;
  onInteractionChange?: (active: boolean) => void;
}

/**
 * Web build of the location step. react-native-maps has no web implementation (importing it crashes the web
 * bundle), so on web the owner uses the browser's location or types the coordinates (e.g. copied from a map site).
 * Same props and result as the native picker.
 */
export function LocationPicker({ latitude, longitude, onChange, errorText }: LocationPickerProps) {
  const [lat, setLat] = useState(latitude === null ? '' : String(latitude));
  const [lng, setLng] = useState(longitude === null ? '' : String(longitude));
  const [locating, setLocating] = useState(false);
  const [hint, setHint] = useState('');
  const selected = isValidPoint({ latitude, longitude }) ? { latitude: latitude as number, longitude: longitude as number } : null;

  const apply = (nextLat: string, nextLng: string) => {
    const point = { latitude: Number(nextLat), longitude: Number(nextLng) };
    if (nextLat.trim() && nextLng.trim() && isValidPoint(point)) onChange(point);
  };

  const useDevice = () => {
    if (!('geolocation' in navigator)) {
      setHint('This browser cannot share its location. Type the coordinates instead.');
      return;
    }
    setLocating(true);
    setHint('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const nextLat = pos.coords.latitude.toFixed(6);
        const nextLng = pos.coords.longitude.toFixed(6);
        setLat(nextLat);
        setLng(nextLng);
        apply(nextLat, nextLng);
      },
      () => {
        setLocating(false);
        setHint('Location access was denied. Type the coordinates instead.');
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <View style={styles.container}>
      <Button label="Use this device's location" icon="locate-outline" variant="outline" onPress={useDevice} loading={locating} fullWidth />
      <View style={[styles.row, errorText ? styles.rowError : null]}>
        <View style={styles.flex}>
          <TextField
            label="Latitude"
            value={lat}
            onChangeText={(v) => { setLat(v); apply(v, lng); }}
            placeholder="18.5362"
            keyboardType="decimal-pad"
          />
        </View>
        <View style={styles.flex}>
          <TextField
            label="Longitude"
            value={lng}
            onChangeText={(v) => { setLng(v); apply(lat, v); }}
            placeholder="73.8939"
            keyboardType="decimal-pad"
          />
        </View>
      </View>
      {hint ? <Text variant="bodySmall" color="error">{hint}</Text> : null}
      {selected ? (
        <View style={styles.selectedRow}>
          <Icon name="location" color="success" size="sm" />
          <Text variant="bodySmall" color="success">
            Pinned at {selected.latitude.toFixed(6)}, {selected.longitude.toFixed(6)}
          </Text>
        </View>
      ) : (
        <Text variant="bodySmall" color={errorText ? 'error' : 'textSecondary'}>
          {errorText ?? 'Use your location while at the restaurant, or enter its coordinates.'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, borderRadius: radius.md },
  rowError: { borderWidth: 1, borderColor: colors.error, padding: spacing.xs },
  flex: { flex: 1 },
  selectedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
