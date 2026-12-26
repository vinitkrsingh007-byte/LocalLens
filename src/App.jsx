import AppRoutes from './routes/AppRoutes';
import ToastViewport from './components/ToastViewport';
import { ToastProvider } from './hooks/useToast';
import { LocalLensProvider } from './hooks/useLocalLensState';

export default function App() {
  return (
    <ToastProvider>
      <LocalLensProvider>
        <AppRoutes />
        <ToastViewport />
      </LocalLensProvider>
    </ToastProvider>
  );
}
