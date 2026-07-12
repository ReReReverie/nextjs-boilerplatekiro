"use client";

import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { reverseGeocode, GeocodingResult } from "./lib/geocode";

const MapView = lazy(() => import("./components/MapView"));

type AppState = "loading" | "success" | "error";

interface LocationData {
  lat: number;
  lng: number;
  address: GeocodingResult | null;
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to fallback
    }
  }

  // Fallback for older browsers
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand("copy");
    document.body.removeChild(textarea);
    return success;
  } catch {
    return false;
  }
}

export default function Home() {
  const [state, setState] = useState<AppState>("loading");
  const [location, setLocation] = useState<LocationData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [errorType, setErrorType] = useState<
    "permission" | "timeout" | "geocoding" | "general"
  >("general");
  const [addressCopied, setAddressCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const fetchLocation = useCallback(() => {
    setState("loading");
    setErrorMessage("");

    if (!navigator.geolocation) {
      setState("error");
      setErrorType("general");
      setErrorMessage(
        "Geolocation is not supported by your browser. Please try a modern browser."
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const address = await reverseGeocode(latitude, longitude);
          setLocation({ lat: latitude, lng: longitude, address });
          setState("success");
        } catch {
          // Geocoding failed, show raw coordinates as fallback
          setLocation({ lat: latitude, lng: longitude, address: null });
          setState("success");
        }
      },
      (error) => {
        setState("error");
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setErrorType("permission");
            setErrorMessage(
              "Location permission was denied. To enable location access, go to your browser settings, find site permissions, and allow location access for this site. Then refresh the page."
            );
            break;
          case error.TIMEOUT:
            setErrorType("timeout");
            setErrorMessage(
              "Location request timed out. This can happen with weak GPS signals or slow connections."
            );
            break;
          default:
            setErrorType("general");
            setErrorMessage(
              "Unable to determine your location. Please ensure location services are enabled on your device and try again."
            );
            break;
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      }
    );
  }, []);

  useEffect(() => {
    fetchLocation();
  }, [fetchLocation]);

  const handleCopyAddress = async () => {
    if (!location) return;

    const text =
      location.address?.displayAddress ||
      `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`;

    const success = await copyToClipboard(text);
    if (success) {
      setAddressCopied(true);
      setTimeout(() => setAddressCopied(false), 2000);
    }
  };

  const handleShareLink = async () => {
    if (!location) return;

    const link = `https://www.google.com/maps?q=${location.lat},${location.lng}`;

    const success = await copyToClipboard(link);
    if (success) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  return (
    <div className="flex flex-1 flex-col min-h-screen bg-geo-dark">
      {/* Header */}
      <header className="w-full border-b border-green-800/50 bg-geo-dark px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-white sm:text-xl">
                Where Am I?
              </h1>
              <p className="text-xs text-green-400/80">Instant Location Finder</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
            <span className="text-xs text-green-400">Live</span>
          </div>
        </div>
      </header>

      {/* Main Content - Two Column Layout */}
      <main className="flex flex-1 flex-col lg:flex-row overflow-hidden">
        {/* Left Side - Map */}
        <aside className="w-full lg:w-1/2 xl:w-3/5 h-[40vh] lg:h-auto p-3 lg:p-4">
          {state === "success" && location ? (
            <Suspense
              fallback={
                <div className="h-full w-full rounded-xl bg-geo-card border-2 border-green-600/30 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="h-8 w-8 animate-spin rounded-full border-3 border-green-500 border-t-transparent" />
                    <p className="text-sm text-green-400">Loading map...</p>
                  </div>
                </div>
              }
            >
              <MapView lat={location.lat} lng={location.lng} />
            </Suspense>
          ) : (
            <div className="h-full w-full rounded-xl bg-geo-card border-2 border-green-600/30 flex items-center justify-center min-h-[300px]">
              {state === "loading" ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="h-8 w-8 animate-spin rounded-full border-3 border-green-500 border-t-transparent" />
                  <p className="text-sm text-green-400">Locating you on the map...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 text-center px-4">
                  <div className="h-12 w-12 rounded-full bg-red-900/50 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400">
                      <circle cx="12" cy="12" r="10"/>
                      <line x1="15" y1="9" x2="9" y2="15"/>
                      <line x1="9" y1="9" x2="15" y2="15"/>
                    </svg>
                  </div>
                  <p className="text-sm text-red-300">Map unavailable</p>
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Right Side - Location Info */}
        <section className="w-full lg:w-1/2 xl:w-2/5 flex flex-col px-4 py-6 lg:py-8 lg:px-8 overflow-y-auto">
          {/* Loading State */}
          {state === "loading" && (
            <div
              aria-label="Loading location"
              className="flex flex-1 flex-col items-center justify-center gap-4"
            >
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-green-600 border-t-transparent" />
              <p className="text-lg text-green-300">
                Finding your location...
              </p>
              <p className="text-sm text-zinc-400">
                Please allow location access when prompted.
              </p>
            </div>
          )}

          {/* Success State */}
          {state === "success" && location && (
            <div
              aria-label="Location result"
              className="flex flex-col gap-5"
            >
              {/* Location Card */}
              <article className="rounded-xl border border-green-700/40 bg-geo-card p-5 sm:p-6 shadow-lg shadow-green-900/10">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-2 w-2 rounded-full bg-green-500"></div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-green-400">
                    Your Location
                  </h2>
                </div>
                {location.address ? (
                  <div>
                    <p className="text-xl font-semibold leading-tight text-white sm:text-2xl">
                      {location.address.displayAddress}
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="mb-2 text-xs text-amber-400">
                      Could not resolve address. Showing raw coordinates:
                    </p>
                    <p className="font-mono text-xl font-semibold leading-tight text-white sm:text-2xl">
                      {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                    </p>
                  </div>
                )}
                <div className="mt-3 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-zinc-500">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="2" y1="12" x2="22" y2="12"/>
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                  </svg>
                  <p className="font-mono text-sm text-zinc-400">
                    {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                  </p>
                </div>
              </article>

              {/* Action Buttons */}
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={handleCopyAddress}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 px-4 text-sm font-medium text-white transition-all hover:bg-green-500 active:scale-95"
                >
                  {addressCopied ? (
                    <span>Copied!</span>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
                      </svg>
                      Copy Address
                    </>
                  )}
                </button>

                <button
                  onClick={handleShareLink}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-green-700/60 bg-geo-card px-4 text-sm font-medium text-green-300 transition-all hover:bg-green-900/30 active:scale-95"
                >
                  {linkCopied ? (
                    <span className="text-green-400">Copied!</span>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                      </svg>
                      Share Link
                    </>
                  )}
                </button>

                <button
                  onClick={fetchLocation}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-red-700/60 bg-geo-card px-4 text-sm font-medium text-red-300 transition-all hover:bg-red-900/30 active:scale-95"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/>
                    <path d="M21 3v5h-5"/>
                  </svg>
                  Refresh
                </button>
              </div>
            </div>
          )}

          {/* Error State */}
          {state === "error" && (
            <div
              aria-label="Location error"
              className="flex flex-1 flex-col items-center justify-center gap-5"
            >
              <div className="rounded-xl border border-red-700/50 bg-red-950/40 p-5 text-center sm:p-6 w-full">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-900/60">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-red-400"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                </div>
                <h2 className="mb-2 text-lg font-semibold text-red-200">
                  {errorType === "permission" && "Location Access Denied"}
                  {errorType === "timeout" && "Request Timed Out"}
                  {errorType === "general" && "Location Unavailable"}
                </h2>
                <p className="text-sm leading-relaxed text-red-300/80">
                  {errorMessage}
                </p>
              </div>

              {(errorType === "timeout" || errorType === "general") && (
                <button
                  onClick={fetchLocation}
                  className="flex h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-6 text-sm font-medium text-white transition-all hover:bg-red-500 active:scale-95"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/>
                    <path d="M21 3v5h-5"/>
                  </svg>
                  Try Again
                </button>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-green-800/30 bg-geo-dark px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <p className="text-xs text-zinc-500">
            Location data by OpenStreetMap Nominatim
          </p>
          <div className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500"></span>
            <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
