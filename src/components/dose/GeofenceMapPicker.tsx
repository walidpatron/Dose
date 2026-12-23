import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Crosshair, Loader2, MapPin } from 'lucide-react';
import type { GeofenceRadiusM } from '../../types/dose';

interface GeofenceMapPickerProps {
  latitude: number;
  longitude: number;
  radiusMeters: GeofenceRadiusM;
  onChangeCoords: (lat: number, lng: number) => void;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';

function getZoomForRadius(radius: GeofenceRadiusM): number {
  if (radius <= 100) return 17;
  if (radius <= 250) return 16;
  if (radius <= 500) return 15;
  if (radius <= 1000) return 14;
  return 13;
}

interface CircleInstance {
  setCenter: (center: { lat: number; lng: number }) => void;
  setRadius: (radius: number) => void;
  setMap: (map: unknown) => void;
}

function RadiusCircleOverlay({
  lat,
  lng,
  radiusMeters,
}: {
  lat: number;
  lng: number;
  radiusMeters: number;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const circleRef = useRef<CircleInstance | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (!circleRef.current) {
      circleRef.current = new mapsLib.Circle({
        map,
        center: { lat, lng },
        radius: radiusMeters,
        strokeColor: '#D4AF37',
        strokeOpacity: 0.95,
        strokeWeight: 2,
        fillColor: '#D4AF37',
        fillOpacity: 0.18,
        clickable: false,
      });
    } else {
      circleRef.current.setCenter({ lat, lng });
      circleRef.current.setRadius(radiusMeters);
      circleRef.current.setMap(map);
    }
  }, [map, mapsLib, lat, lng, radiusMeters]);

  useEffect(() => {
    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, []);

  return null;
}

function MapAutoPanner({ lat, lng, zoom }: { lat: number; lng: number; zoom: number }) {
  const map = useMap();
  const prevZoomRef = useRef<number>(zoom);

  useEffect(() => {
    if (!map) return;
    map.panTo({ lat, lng });
    if (prevZoomRef.current !== zoom) {
      map.setZoom(zoom);
      prevZoomRef.current = zoom;
    }
  }, [map, lat, lng, zoom]);

  return null;
}

export function GeofenceMapPicker({
  latitude,
  longitude,
  radiusMeters,
  onChangeCoords,
}: GeofenceMapPickerProps) {
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [mapLoadError, setMapLoadError] = useState<string | null>(null);

  const safeLat = Number.isFinite(latitude) ? latitude : 36.7538;
  const safeLng = Number.isFinite(longitude) ? longitude : 3.0588;
  const zoom = getZoomForRadius(radiusMeters);

  const handleLocateMe = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocError('المتصفح لا يدعم تحديد الموقع الجغرافي.');
      return;
    }
    setLocating(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChangeCoords(
          Number(pos.coords.latitude.toFixed(6)),
          Number(pos.coords.longitude.toFixed(6)),
        );
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocError('تم رفض صلاحية الموقع. يمكنك الضغط على الخريطة أو إدخال الإحداثيات يدوياً.');
        } else {
          setLocError('تعذّر جلب الموقع الحالي. يرجى تحديد موقع المحل من الخريطة.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 },
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600 dark:text-[#A0A5B8] flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
          <span>اضغط على الخريطة أو اسحب العلامة لتحديد موقع المحل ونطاق {radiusMeters} متر</span>
        </p>
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold cursor-pointer disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Crosshair className="w-3.5 h-3.5" />
          )}
          <span>{locating ? 'جاري التحديد...' : 'موقعي الحالي'}</span>
        </button>
      </div>

      {locError && (
        <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
          {locError}
        </p>
      )}

      {!MAPS_API_KEY || mapLoadError ? (
        <div className="rounded-2xl bg-slate-100 dark:bg-[#12141D] border border-dashed border-[#D4AF37]/40 p-6 text-center space-y-2">
          <MapPin className="w-7 h-7 text-[#D4AF37] mx-auto opacity-80" />
          <p className="text-xs font-bold text-slate-800 dark:text-[#F8F9FA]">
            {mapLoadError
              ? 'تعذّر تحميل خريطة Google Maps حالياً'
              : 'مفتاح خريطة Google Maps غير مضبوط في بيئة التشغيل'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
            يمكنك إدخال خط العرض (Latitude) وخط الطول (Longitude) يدوياً أو استخدام زر «موقعي الحالي».
          </p>
        </div>
      ) : (
        <div className="relative h-72 sm:h-80 w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-white/15 bg-slate-900">
          <APIProvider
            apiKey={MAPS_API_KEY}
            libraries={['marker', 'maps']}
            language="ar"
            region="DZ"
            onError={() => setMapLoadError('MAP_LOAD_FAILED')}
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              defaultCenter={{ lat: safeLat, lng: safeLng }}
              defaultZoom={zoom}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              fullscreenControl={false}
              onClick={(ev) => {
                const ll = ev.detail.latLng;
                if (!ll) return;
                onChangeCoords(Number(ll.lat.toFixed(6)), Number(ll.lng.toFixed(6)));
              }}
              style={{ width: '100%', height: '100%' }}
            >
              <MapAutoPanner lat={safeLat} lng={safeLng} zoom={zoom} />
              <RadiusCircleOverlay lat={safeLat} lng={safeLng} radiusMeters={radiusMeters} />
              <AdvancedMarker
                position={{ lat: safeLat, lng: safeLng }}
                draggable
                title="موقع محل العطور"
                onDragEnd={(e) => {
                  const ll = e.latLng;
                  if (!ll) return;
                  onChangeCoords(Number(ll.lat().toFixed(6)), Number(ll.lng().toFixed(6)));
                }}
              >
                <Pin
                  background="#D4AF37"
                  borderColor="#12141D"
                  glyphColor="#12141D"
                  scale={1.2}
                />
              </AdvancedMarker>
            </GoogleMap>
          </APIProvider>
        </div>
      )}
    </div>
  );
}
