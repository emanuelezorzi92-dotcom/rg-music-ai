import './styles.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'RG Music AI',
  description: 'Assistente musicale per ginnastica ritmica'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
