import { Platform } from 'react-native';

export const API_BASE_URL = __DEV__ 
  ? (Platform.OS === 'web'
      ? "http://localhost:8000"
      : "http://YOUR_LOCAL_IP:8000") // Replace YOUR_LOCAL_IP with your machine's local network IP (e.g., 192.168.1.5) for physical mobile testing
  : "https://foodsnap-ai-ces3.onrender.com";
