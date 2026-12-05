"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { AttributionControl, CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";

// Official NYC DEP stormwater flood map tiles (moderate flood, current sea levels), published by NYC Emergency Management.
const FLOOD_TILES =
  "https://tiles.arcgis.com/tiles/8cuieNI8NbqQZQVJ/arcgis/rest/services/DEP_Stormwater_Flood_Moderate_SLR_2020s/MapServer/tile/{z}/{y}/{x}";
// Esri World Light Gray Canvas: keyless, muted, so the flood overlay stands out.
const BASEMAP_TILES =
  "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";

// The flood tiles only draw from zoom 13, so the idle view opens there, over southeast Queens.
const START_CENTER: [number, number] = [40.705, -73.79];
const START_ZOOM = 13;
const DETAIL_ZOOM = 16;

type Props = {
  point: { lat: number; lon: number } | null;
  pending: boolean;
  onPick: (lat: number, lon: number) => void;
};

function ClickToCheck({ onPick }: { onPick: Props["onPick"] }) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

// MapContainer doesn't pass ARIA props through, so name the focusable map container directly.
function MapAccessibility() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    el.setAttribute("role", "application");
    el.setAttribute("aria-roledescription", "map");
    el.setAttribute(
      "aria-label",
      "Flood map. Arrow keys pan, plus and minus zoom. Use the address search to check a place by keyboard.",
    );
  }, [map]);
  return null;
}

function FollowPoint({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  useEffect(() => {
    const zoom = Math.max(map.getZoom(), DETAIL_ZOOM);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) map.setView([lat, lon], zoom);
    else map.flyTo([lat, lon], zoom, { duration: 0.8 });
  }, [map, lat, lon]);
  return null;
}

export default function FloodMap({ point, pending, onPick }: Props) {
  return (
    <MapContainer
      center={START_CENTER}
      zoom={START_ZOOM}
      minZoom={12}
      maxZoom={19}
      attributionControl={false}
      className="h-full w-full cursor-crosshair"
    >
      <TileLayer url={BASEMAP_TILES} maxNativeZoom={16} attribution="&copy; Esri, HERE, Garmin, OpenStreetMap" />
      <TileLayer url={FLOOD_TILES} minNativeZoom={13} maxNativeZoom={19} attribution="Flood areas: NYC DEP" />
      <AttributionControl prefix={false} position="bottomright" />
      <MapAccessibility />
      <ClickToCheck onPick={onPick} />
      {point && (
        <>
          <FollowPoint lat={point.lat} lon={point.lon} />
          {/* A ring, not a filled dot, so the flooding under the point stays visible. */}
          <CircleMarker
            center={[point.lat, point.lon]}
            radius={14}
            interactive={false}
            pathOptions={{ color: "#ffffff", weight: 8, fillOpacity: 0 }}
          />
          <CircleMarker
            center={[point.lat, point.lon]}
            radius={14}
            interactive={false}
            pathOptions={{ color: "#0f172a", weight: 4, fillOpacity: 0, dashArray: pending ? "6 5" : undefined }}
          />
        </>
      )}
    </MapContainer>
  );
}
