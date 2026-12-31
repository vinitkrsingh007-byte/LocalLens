import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function PublicLayout({
  children,
  locationLabel,
  onLocationChange,
  onCoordsChange,
  coords,
}) {
  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal">
      <Navbar
        locationLabel={locationLabel}
        onLocationChange={onLocationChange}
        onCoordsChange={onCoordsChange}
        coords={coords}
      />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
