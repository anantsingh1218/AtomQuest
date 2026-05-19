import './globals.css';
import { AppProvider } from '@/context/AppContext';

export const metadata = {
  title: 'AtomQuest — Goal Setting & Tracking Portal',
  description: 'Enterprise goal management platform for setting, tracking, and achieving organizational objectives with real-time visibility and accountability.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AppProvider>
          {children}
        </AppProvider>
      </body>
    </html>
  );
}
