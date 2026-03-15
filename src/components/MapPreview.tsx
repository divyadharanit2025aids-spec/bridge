import { MapPin } from 'lucide-react';

interface MapPreviewProps {
  lat: number;
  lng: number;
  height?: number;
  clickable?: boolean;
}

export const MapPreview = ({ lat, lng, height = 200, clickable = false }: MapPreviewProps) => {
  if (!lat || !lng || lat === 0 || lng === 0) {
    return (
      <div className="w-full rounded-xl flex flex-col items-center justify-center border-2 border-dashed border-border bg-muted/50" style={{ height }}>
        <div className="p-3 bg-card rounded-full shadow-sm mb-2">
          <MapPin className="text-muted-foreground" size={24} />
        </div>
        <p className="text-sm text-muted-foreground font-medium">📍 Use GPS or search address</p>
      </div>
    );
  }

  const iframe = (
    <iframe
      width="100%"
      height={height}
      style={{ border: 0, borderRadius: '12px' }}
      src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.01},${lng + 0.01},${lat + 0.01}&layer=mapnik&marker=${lat},${lng}`}
      title="Issue Location"
    />
  );

  if (clickable) {
    return (
      <a href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`} target="_blank" rel="noopener noreferrer">
        {iframe}
      </a>
    );
  }

  return iframe;
};
