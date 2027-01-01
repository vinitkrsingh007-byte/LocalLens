import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

/**
 * Check current location permission state ('granted' | 'denied' | 'prompt' | 'unknown').
 */
export async function checkLocationPermission() {
  try {
    if (Capacitor.isNativePlatform()) {
      const status = await Geolocation.checkPermissions();
      if (status.location === 'granted' || status.coarseLocation === 'granted') {
        return 'granted';
      }
      if (status.location === 'denied' && status.coarseLocation === 'denied') {
        return 'denied';
      }
      return 'prompt';
    }
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      const res = await navigator.permissions.query({ name: 'geolocation' });
      return res.state; // 'granted' | 'denied' | 'prompt'
    }
  } catch {
    // Fallback to unknown
  }
  return 'prompt';
}

/**
 * Prompt for runtime location permission (native Android dialog on Capacitor)
 * and return { lat, lng }. Throws a friendly Error if denied or unavailable.
 */
export async function requestAndGetLocation() {
  if (Capacitor.isNativePlatform()) {
    const perms = await Geolocation.checkPermissions();
    let granted = perms.location === 'granted' || perms.coarseLocation === 'granted';
    if (!granted) {
      const requested = await Geolocation.requestPermissions({
        permissions: ['location', 'coarseLocation'],
      });
      granted = requested.location === 'granted' || requested.coarseLocation === 'granted';
    }
    if (!granted) {
      const err = new Error('Location permission denied. You can enter your city or PIN instead.');
      err.code = 'PERMISSION_DENIED';
      throw err;
    }
    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: 12000,
      maximumAge: 60000,
    });
    return {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
    };
  }

  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GPS location is not supported on this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }),
      (geoErr) => {
        if (geoErr?.code === 1) {
          const err = new Error('Location permission denied. Enter your city or PIN instead.');
          err.code = 'PERMISSION_DENIED';
          reject(err);
        } else {
          reject(new Error('Could not detect GPS location. Check that Location/GPS is turned on.'));
        }
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
    );
  });
}
