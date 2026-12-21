"use client";

import { useEffect, useRef, useState } from "react";

const DEFAULT_CENTER = [20.5937, 78.9629];
const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

export default function RestaurantLocationPicker({ latitude, longitude, onChange }) {
  const mapElement = useRef(null);
  const mapInstance = useRef(null);
  const markerInstance = useRef(null);
  const onChangeRef = useRef(onChange);
  const locationRef = useRef({ latitude, longitude });
  const [error, setError] = useState("");

  useEffect(() => {
    onChangeRef.current = onChange;
    locationRef.current = { latitude, longitude };
  }, [onChange, latitude, longitude]);

  useEffect(() => {
    let cancelled = false;
    const loadMap = async () => {
      try {
        if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
          const stylesheet = document.createElement("link");
          stylesheet.rel = "stylesheet";
          stylesheet.href = LEAFLET_CSS;
          document.head.appendChild(stylesheet);
        }
        if (!window.L) {
          await new Promise((resolve, reject) => {
            const existing = document.querySelector(`script[src="${LEAFLET_JS}"]`);
            if (existing) {
              existing.addEventListener("load", resolve, { once: true });
              existing.addEventListener("error", reject, { once: true });
              if (window.L) resolve();
              return;
            }
            const script = document.createElement("script");
            script.src = LEAFLET_JS;
            script.onload = resolve;
            script.onerror = reject;
            document.body.appendChild(script);
          });
        }
        if (cancelled || !mapElement.current || mapInstance.current) return;

        const L = window.L;
        const currentLocation = locationRef.current;
        const hasLocation = Number.isFinite(Number(currentLocation.latitude)) && currentLocation.latitude !== "" && Number.isFinite(Number(currentLocation.longitude)) && currentLocation.longitude !== "";
        const center = hasLocation ? [Number(currentLocation.latitude), Number(currentLocation.longitude)] : DEFAULT_CENTER;
        const map = L.map(mapElement.current).setView(center, hasLocation ? 16 : 5);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);
        mapInstance.current = map;

        if (hasLocation) {
          markerInstance.current = L.marker(center, { draggable: true }).addTo(map);
          markerInstance.current.on("dragend", (event) => {
            const point = event.target.getLatLng();
            onChangeRef.current(point.lat, point.lng);
          });
        }
        map.on("click", (event) => {
          const point = event.latlng;
          if (!markerInstance.current) markerInstance.current = L.marker(point, { draggable: true }).addTo(map);
          else markerInstance.current.setLatLng(point);
          markerInstance.current.off("dragend").on("dragend", (dragEvent) => {
            const nextPoint = dragEvent.target.getLatLng();
            onChangeRef.current(nextPoint.lat, nextPoint.lng);
          });
          onChangeRef.current(point.lat, point.lng);
        });
      } catch {
        if (!cancelled) setError("Map could not load. You can still enter latitude and longitude below.");
      }
    };

    loadMap();
    return () => {
      cancelled = true;
      mapInstance.current?.remove();
      mapInstance.current = null;
      markerInstance.current = null;
    };
  }, []);

  useEffect(() => {
    const hasLocation = Number.isFinite(Number(latitude)) && latitude !== "" && Number.isFinite(Number(longitude)) && longitude !== "";
    if (!mapInstance.current || !hasLocation) return;
    const point = [Number(latitude), Number(longitude)];
    if (!markerInstance.current) markerInstance.current = window.L.marker(point, { draggable: true }).addTo(mapInstance.current);
    else markerInstance.current.setLatLng(point);
    markerInstance.current.off("dragend").on("dragend", (event) => {
      const nextPoint = event.target.getLatLng();
      onChangeRef.current(nextPoint.lat, nextPoint.lng);
    });
    mapInstance.current.setView(point, Math.max(mapInstance.current.getZoom(), 16));
  }, [latitude, longitude]);

  const useCurrentLocation = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("This device does not support location access.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude: nextLatitude, longitude: nextLongitude } = position.coords;
        onChange(nextLatitude, nextLongitude);
        mapInstance.current?.setView([nextLatitude, nextLongitude], 18);
      },
      () => setError("Location access was not available. You can choose a point on the map."),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  return <div>
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-[#73746a]">Click the map or drag the pin to set the restaurant location.</p><button type="button" onClick={useCurrentLocation} className="rounded-lg border border-[#e5dfd4] px-3 py-2 text-xs font-bold text-[#56584e] hover:border-[#e9582a]">Use my current location</button></div>
    <div ref={mapElement} className="h-72 w-full overflow-hidden rounded-xl border border-[#e5dfd4] bg-[#f1ece2]" aria-label="Choose restaurant location on map" />
    {error && <p role="status" className="mt-2 text-xs text-amber-700">{error}</p>}
    <p className="mt-2 text-xs text-[#89877e]">Map tiles &copy; OpenStreetMap contributors.</p>
  </div>;
}
