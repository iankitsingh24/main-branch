import './globals.css';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export const metadata = {
  title: {
    default: 'Apna Store — Shop Quality Products Online',
    template: '%s | Apna Store',
  },
  description: 'Apna Store — Your one-stop shop for Men, Women & Kids fashion, electronics and more. Fast delivery across India. COD & UPI accepted.',
  keywords: ['online shopping', 'fashion', 'clothing', 'electronics', 'apna store', 'india', 'COD', 'UPI'],
  openGraph: {
    title: 'Apna Store — Shop Quality Products Online',
    description: 'Your one-stop shop for Men, Women & Kids fashion, electronics and more. Fast delivery across India.',
    siteName: 'Apna Store',
    type: 'website',
    locale: 'en_IN',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <CartProvider>
            <Navbar />
            {children}
            <Footer />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
