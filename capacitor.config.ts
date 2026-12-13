import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'cl.ipss.moviles.evu3.taskmaster',
  appName: 'TaskMaster Pro EVU3',
  webDir: 'www',
  server: {
    androidScheme: 'https',
    cleartext: false
  },
  plugins: {
    Camera: {
      presentationStyle: 'fullscreen'
    },
    Geolocation: {
      enableHighAccuracy: true
    },
    Preferences: {
      group: 'TaskMasterSecureVault'
    }
  }
};

export default config;
