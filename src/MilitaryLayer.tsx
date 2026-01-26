// ---- IMPORTY ----
import { useEffect, useMemo, useRef, useState } from "react";
import { GeoJSON, useMap } from "react-leaflet";
import axios from "axios";
import osmtogeojson from "osmtogeojson";
import L from "leaflet";

import Legend from "./components/Legend/Legend";
import StyleControls from "./components/StyleControls/StyleControls";
import type { LayerStyle } from "./components/StyleControls/StyleControls";
import "./MilitaryLayer.css";

// ---- TYPY ----
type MilitaryType =
  | "barracks"
  | "naval_base"
  | "airfield"
  | "training_area"
  | "range"
  | "primary"
  | "office"
  | "danger_area"
  | "shelter"
  | "bunker";

type GeoJSONData = GeoJSON.FeatureCollection;

// ---- LISTA TYPÓW ----
const MILITARY_TYPES: MilitaryType[] = [
  "barracks",
  "naval_base",
  "airfield",
  "training_area",
  "range",
  "primary",
  "office",
  "danger_area",
  "shelter",
  "bunker",
];

// ---- ETYKIETY ----
const MILITARY_LABELS: Record<MilitaryType, string> = {
  barracks: "Koszary",
  naval_base: "Baza morska",
  airfield: "Lotnisko wojskowe",
  training_area: "Poligon",
  range: "Strzelnica",
  primary: "Obiekt główny",
  office: "Biuro",
  danger_area: "Strefa niebezpieczna",
  shelter: "Schron",
  bunker: "Bunkier",
};

// ---- KOMPONENT MilitaryOSMLayer ----
export default function MilitaryOSMLayer() {
  const [militaryType, setMilitaryType] = useState<MilitaryType>("naval_base");

  // tryb: jedna warstwa vs wszystkie naraz
  const [showAll, setShowAll] = useState(false);

  // dane:
  // - gdy showAll=false: trzymamy "singleData"
  // - gdy showAll=true: trzymamy mapę type -> data
  const [singleData, setSingleData] = useState<GeoJSONData | null>(null);
  const [dataByType, setDataByType] = useState<Record<MilitaryType, GeoJSONData | null>>(() => {
    const initial = {} as Record<MilitaryType, GeoJSONData | null>;
    MILITARY_TYPES.forEach((t) => (initial[t] = null));
    return initial;
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // styl warstwy (sterowany z UI)
  const [layerStyle, setLayerStyle] = useState<LayerStyle>({
    color: "#ff0000",
    weight: 6,
    fillOpacity: 0.45,
  });

  // ref do GeoJSON (dla trybu pojedynczego dopasujemy bounds)
  const layerRef = useRef<L.GeoJSON | null>(null);
  const map = useMap();

  // ---- FUNKCJA POBIERANIA DANYCH ----
  const fetchData = async (type: MilitaryType) => {
    const query = `
      [out:json][timeout:60];
      area["ISO3166-1"="PL"]->.a;
      (
        way["military"="${type}"](area.a);
        relation["military"="${type}"](area.a);
      );
      out geom;
    `;
    const requestUrl =
      "https://overpass.kumi.systems/api/interpreter?data=" +
      encodeURIComponent(query);

    const res = await axios.get(requestUrl);
    console.log(type, res.data);
    return osmtogeojson(res.data) as GeoJSONData;
  };

  // ---- POBIERANIE: SINGLE / ALL ----
  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError(null);

      try {
        if (!showAll) {
          setSingleData(null);
          const geo = await fetchData(militaryType);
          setSingleData(geo);
        } else {
          // wszystkie warstwy naraz
          // (prosto: Promise.all)
          const entries = await Promise.all(
            MILITARY_TYPES.map(async (t) => {
              const geo = await fetchData(t);
              return [t, geo] as const;
            })
          );

          const next = {} as Record<MilitaryType, GeoJSONData | null>;
          MILITARY_TYPES.forEach((t) => (next[t] = null));
          entries.forEach(([t, geo]) => (next[t] = geo));
          setDataByType(next);
        }
      } catch (e) {
        console.error("Błąd Overpass:", e);
        setError("Nie udało się pobrać danych");
        setSingleData(null);
        // w trybie all czyścimy mapę
        setDataByType((prev) => {
          const cleared = { ...prev };
          MILITARY_TYPES.forEach((t) => (cleared[t] = null));
          return cleared;
        });
      } finally {
        setLoading(false);
      }
    };

    run();
    // zależności: po zmianie typu (w single) lub showAll
  }, [militaryType, showAll]);

  // ---- Dopasowanie widoku mapy (tylko dla single) ----
  useEffect(() => {
    if (showAll) return;
    if (!singleData || !layerRef.current) return;

    const bounds = layerRef.current.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { animate: false });
    }
  }, [singleData, map, showAll]);

  // ---- Licznik do legendy ----
  const legendLabel = useMemo(() => {
    if (showAll) return "Wszystkie warstwy";
    return MILITARY_LABELS[militaryType];
  }, [showAll, militaryType]);

  const legendCount = useMemo(() => {
    if (!showAll) return singleData?.features?.length ?? 0;

    // suma wszystkich features
    return MILITARY_TYPES.reduce((sum, t) => {
      const d = dataByType[t];
      return sum + (d?.features?.length ?? 0);
    }, 0);
  }, [showAll, singleData, dataByType]);

  // ---- Styl dla GeoJSON (z suwaków) ----
  const geoJsonStyle = useMemo(
    () => () => ({
      color: layerStyle.color,
      weight: layerStyle.weight,
      opacity: 1,
      fillColor: layerStyle.color,
      fillOpacity: layerStyle.fillOpacity,
    }),
    [layerStyle]
  );

  return (
    <>
      {/* ---- LOADER ---- */}
      {loading && (
        <div className="mil-loader">
          Ładowanie: {showAll ? "Wszystkie warstwy" : MILITARY_LABELS[militaryType]}
        </div>
      )}

      {/* ---- ERROR ---- */}
      {error && <div className="mil-error">{error}</div>}

      {/* ---- PANEL PRZYCISKÓW ---- */}
      <div className="mil-panel">
        <div className="mil-panel__title">Typ obiektu wojskowego:</div>

        {MILITARY_TYPES.map((type) => (
          <button
            key={type}
            title={MILITARY_LABELS[type]}
            onClick={() => {
              setShowAll(false);     // gdy klikniesz typ, wracasz do single
              setMilitaryType(type);
            }}
            className={
              !showAll && type === militaryType
                ? "mil-btn mil-btn--active"
                : "mil-btn"
            }
          >
            {MILITARY_LABELS[type] || type}
          </button>
        ))}

        {/* ---- PRZYCISK: POKAŻ WSZYSTKIE ---- */}
        <button
          title="Pokaż wszystkie warstwy naraz"
          onClick={() => setShowAll(true)}
          className={showAll ? "mil-btn mil-btn--active" : "mil-btn"}
        >
          Pokaż wszystkie
        </button>
      </div>

      {/* ---- LEGENDA ---- */}
      <Legend label={legendLabel} count={legendCount} />

      {/* ---- STYLE CONTROLS ---- */}
      <StyleControls style={layerStyle} onChange={setLayerStyle} />

      {/* ---- WARSTWY GEOJSON ---- */}
      {!showAll && singleData && (
        <GeoJSON
          key={militaryType}
          data={singleData}
          ref={layerRef}
          style={geoJsonStyle}
        />
      )}

      {showAll &&
        MILITARY_TYPES.map((t) => {
          const d = dataByType[t];
          if (!d) return null;
          return (
            <GeoJSON
              key={t}
              data={d}
              style={geoJsonStyle}
            />
          );
        })}
    </>
  );
}
