import { Injectable } from '@angular/core';
import { Haptics } from '@capacitor/haptics';

@Injectable({ providedIn: 'root' })
export class HapticsService {
  async wrong(): Promise<void> {
    try {
      await Haptics.vibrate({ duration: 180 });
    } catch (error) {
      console.warn('Vibration is not available on this device.', error);
    }
  }
}
