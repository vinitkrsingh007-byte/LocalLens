import { MotionConfig } from 'motion/react';
import AppRoutes from './routes/AppRoutes';
import ToastViewport from './components/ToastViewport';
import { ToastProvider } from './hooks/useToast';
import { AuthProvider } from './hooks/useAuth';
import { LocalLensProvider } from './hooks/useLocalLensState';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <LocalLensProvider>
            <AppRoutes />
            <ToastViewport />
          </LocalLensProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
