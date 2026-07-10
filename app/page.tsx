"use client";

import { useState, useEffect, useCallback } from "react";
import { reverseGeocode, GeocodingResult } from "./lib/geocode";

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
          setErrorType("geocoding");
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
    <div className="flex flex-1 flex-col min-h-screen bg-background text-foreground">
      <header className="w-full border-b border-black/10 dark:border-white/10 px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-xl font-bold sm:text-2xl">Where Am I?</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Instant Location Finder
          </p>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-2xl">
          {/* Loading State */}
          {state === "loading" && (
            <section
              aria-label="Loading location"
              className="flex flex-col items-center justify-center gap-4 py-16"
            >
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-zinc-800 dark:border-zinc-700 dark:border-t-zinc-200" />
              <p className="text-lg text-zinc-600 dark:text-zinc-400">
                Finding your location...
              </p>
              <p className="text-sm text-zinc-400 dark:text-zinc-500">
                Please allow location access when prompted.
              </p>
            </section>
          )}

          {/* Success State */}
          {state === "success" && location && (
            <section aria-label="Location result" className="flex flex-col gap-6">
              <article className="rounded-xl border border-black/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-zinc-900 sm:p-8">
                <h2 className="mb-1 text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Your Location
                </h2>
                {location.address ? (
                  <div className="mt-3">
                    <p className="text-2xl font-semibold leading-tight text-zinc-900 dark:text-zinc-100 sm:text-3xl">
                      {location.address.displayAddress}
                    </p>
                  </div>
                ) : (
                  <div className="mt-3">
                    <p className="text-sm text-amber-600 dark:text-amber-400 mb-2">
                      Could not resolve address. Showing raw coordinates:
                    </p>
                    <p className="text-2xl font-semibold leading-tight text-zinc-900 dark:text-zinc-100 sm:text-3xl font-mono">
                      {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                    </p>
                  </div>
                )}
                <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400 font-mono">
                  {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                </p>
              </article>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={handleCopyAddress}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
                >
                  {addressCopied ? (
                    <span className="text-green-300 dark:text-green-700">
                      Copied!
                    </span>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect
                          width="14"
                          height="14"
                          x="8"
                          y="8"
                          rx="2"
                          ry="2"
                        />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </svg>
                      Copy Address
                    </>
                  )}
                </button>

                <button
                  onClick={handleShareLink}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-zinc-200 px-5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  {linkCopied ? (
                    <span className="text-green-600 dark:text-green-400">
                      Copied!
                    </span>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      </svg>
                      Share Link
                    </>
                  )}
                </button>

                <button
                  onClick={fetchLocation}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-zinc-200 px-5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                    <path d="M21 3v5h-5" />
                  </svg>
                  Refresh
                </button>
              </div>
            </section>
          )}

          {/* Error State */}
          {state === "error" && (
            <section
              aria-label="Location error"
              className="flex flex-col items-center gap-6 py-12"
            >
              <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-800/50 dark:bg-red-900/20 sm:p-8">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/50">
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
                    className="text-red-600 dark:text-red-400"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </div>
                <h2 className="mb-2 text-lg font-semibold text-red-800 dark:text-red-200">
                  {errorType === "permission" && "Location Access Denied"}
                  {errorType === "timeout" && "Request Timed Out"}
                  {errorType === "general" && "Location Unavailable"}
                </h2>
                <p className="text-sm leading-relaxed text-red-700 dark:text-red-300">
                  {errorMessage}
                </p>
              </div>

              {(errorType === "timeout" || errorType === "general") && (
                <button
                  onClick={fetchLocation}
                  className="flex h-12 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-6 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                    <path d="M21 3v5h-5" />
                  </svg>
                  Try Again
                </button>
              )}
            </section>
          )}
        </div>
      </main>

      <footer className="w-full border-t border-black/10 px-4 py-4 dark:border-white/10 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs text-zinc-400 dark:text-zinc-500">
            Location data provided by OpenStreetMap Nominatim
          </p>
        </div>
      </footer>
    </div>
  );
}
