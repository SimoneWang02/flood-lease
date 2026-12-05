"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import { AttributionControl, Circle, CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";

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
// /api/risk checks the rain layer within 30 m of the point; the ring shows exactly that area.
const CHECK_RADIUS_M = 30;

type Point = { lat: number; lon: number };
type Props = {
  point: Point | null;
  pending: boolean;
  onPick: (lat: number, lon: number) => void;
};

function ClickToCheck({ onClick }: { onClick: (p: Point) => void }) {
  useMapEvents({
    click(e) {
      onClick({ lat: Number(e.latlng.lat.toFixed(6)), lon: Number(e.latlng.lng.toFixed(6)) });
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
      "Heavy-rain flood map. Arrow keys pan, plus and minus zoom. Use the address search to check a place by keyboard.",
    );
  }, [map]);
  return null;
}

function FollowPoint({ lat, lon }: Point) {
  const map = useMap();
  useEffect(() => {
    const zoom = Math.max(map.getZoom(), DETAIL_ZOOM);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) map.setView([lat, lon], zoom);
    else map.flyTo([lat, lon], zoom, { duration: 0.8 });
  }, [map, lat, lon]);
  return null;
}

// A hollow ring the size of the area checked, so the flooding under it stays visible.
function Ring({ center, dashed }: { center: Point; dashed?: boolean }) {
  const c: [number, number] = [center.lat, center.lon];
  return (
    <>
      <Circle center={c} radius={CHECK_RADIUS_M} interactive={false} pathOptions={{ color: "#fff", weight: 7, fillOpacity: 0 }} />
      <Circle
        center={c}
        radius={CHECK_RADIUS_M}
        interactive={false}
        pathOptions={{ color: "#17201c", weight: 3, fillOpacity: 0, dashArray: dashed ? "6 5" : undefined }}
      />
      <CircleMarker center={c} radius={2.5} interactive={false} pathOptions={{ color: "#17201c", weight: 0, fillOpacity: 1 }} />
    </>
  );
}

export default function FloodMap({ point, pending, onPick }: Props) {
  // On touch screens a tap only proposes a spot, so a stray tap can't replace the result, and
  // one-finger swipes scroll the page instead of the map. This component renders only in the browser.
  const [touch] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  const [proposed, setProposed] = useState<Point | null>(null);
  // One finger scrolls the page; Leaflet's pinch handler still moves the map with two fingers. Say so
  // when someone tries to drag with one.
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (!hint) return;
    const t = window.setTimeout(() => setHint(false), 1800);
    return () => window.clearTimeout(t);
  }, [hint]);

  return (
    <div
      className="relative h-full w-full"
      onTouchMove={touch ? (e) => e.touches.length === 1 && setHint(true) : undefined}
    >
      <MapContainer
        center={START_CENTER}
        zoom={START_ZOOM}
        minZoom={12}
        maxZoom={19}
        dragging={!touch}
        attributionControl={false}
        className="h-full w-full cursor-crosshair"
      >
        <TileLayer url={BASEMAP_TILES} maxNativeZoom={16} attribution="&copy; Esri, HERE, Garmin, OpenStreetMap" />
        <TileLayer url={FLOOD_TILES} minNativeZoom={13} maxNativeZoom={19} attribution="Flood areas: NYC DEP" />
        <AttributionControl prefix={false} position="bottomright" />
        <MapAccessibility />
        <ClickToCheck onClick={(p) => (touch ? setProposed(p) : onPick(p.lat, p.lon))} />
        {point && (
          <>
            <FollowPoint lat={point.lat} lon={point.lon} />
            <Ring center={point} dashed={pending} />
          </>
        )}
        {proposed && <Ring center={proposed} dashed />}
      </MapContainer>

      {hint && !proposed && (
        <p
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1000] grid place-items-center bg-ink/55 px-6 text-center font-bold text-white"
        >
          Use two fingers to move the map. Tap to pick a spot.
        </p>
      )}

      {proposed && (
        <div className="absolute inset-x-3 bottom-8 z-[1000] flex gap-2">
          <button
            type="button"
            onClick={() => {
              onPick(proposed.lat, proposed.lon);
              setProposed(null);
            }}
            className="flex-1 rounded-md bg-ink px-4 py-3 font-bold text-white"
          >
            Check this spot
          </button>
          <button
            type="button"
            onClick={() => setProposed(null)}
            className="rounded-md border-2 border-ink bg-white px-4 py-3 font-bold text-ink"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
