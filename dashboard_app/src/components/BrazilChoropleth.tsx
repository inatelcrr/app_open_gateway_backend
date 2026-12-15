"use client";

import { useMemo, useState } from "react";
import { Box, Paper, Stack, Typography } from "@mui/material";
import { BarChart } from "@mui/x-charts/BarChart";
import brStates from "@/../public/geo/br-states.json";
import type { TagGeography } from "@/types/dashboard";

// Minimal GeoJSON typing for the bundled Brazil UF file (no external geo dependency — R23).
type Ring = [number, number][];
interface GeoFeature {
  type: "Feature";
  properties: { uf: string; nome: string };
  geometry:
    | { type: "Polygon"; coordinates: Ring[] }
    | { type: "MultiPolygon"; coordinates: Ring[][] };
}
interface GeoCollection {
  type: "FeatureCollection";
  features: GeoFeature[];
}

const COLLECTION = brStates as unknown as GeoCollection;
const WIDTH = 460;
const HEIGHT = 460;
const PADDING = 12;

interface BrazilChoroplethProps {
  geography: TagGeography;
}

function polygonsOf(feature: GeoFeature): Ring[][] {
  if (feature.geometry.type === "Polygon") {
    return [feature.geometry.coordinates];
  }
  return feature.geometry.coordinates;
}

function computeBounds(): { minX: number; maxX: number; minY: number; maxY: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const feature of COLLECTION.features) {
    for (const polygon of polygonsOf(feature)) {
      for (const ring of polygon) {
        for (const [lon, lat] of ring) {
          if (lon < minX) {
            minX = lon;
          }
          if (lon > maxX) {
            maxX = lon;
          }
          if (lat < minY) {
            minY = lat;
          }
          if (lat > maxY) {
            maxY = lat;
          }
        }
      }
    }
  }
  return { minX, maxX, minY, maxY };
}

// Choose a sequential blue scale for the count on a given UF.
function colorFor(count: number, max: number): string {
  if (max <= 0 || count <= 0) {
    return "#e0e0e0";
  }
  const intensity = count / max;
  const light = 90 - Math.round(intensity * 55); // 90% -> 35%
  return `hsl(211, 80%, ${light}%)`;
}

export function BrazilChoropleth({ geography }: BrazilChoroplethProps) {
  const [selectedUf, setSelectedUf] = useState<string | null>(null);

  const bounds = useMemo(computeBounds, []);

  const maxStateCount = useMemo(
    () => Math.max(0, ...Object.values(geography.byState)),
    [geography.byState],
  );

  const scaleX = (lon: number): number =>
    PADDING + ((lon - bounds.minX) / (bounds.maxX - bounds.minX)) * (WIDTH - 2 * PADDING);
  // Latitude grows north, SVG y grows down -> invert.
  const scaleY = (lat: number): number =>
    PADDING + ((bounds.maxY - lat) / (bounds.maxY - bounds.minY)) * (HEIGHT - 2 * PADDING);

  const paths = useMemo(() => {
    return COLLECTION.features.map((feature) => {
      const d = polygonsOf(feature)
        .map((polygon) =>
          polygon
            .map(
              (ring) =>
                "M" +
                ring.map(([lon, lat]) => `${scaleX(lon).toFixed(2)},${scaleY(lat).toFixed(2)}`).join("L") +
                "Z",
            )
            .join(" "),
        )
        .join(" ");
      return { uf: feature.properties.uf, nome: feature.properties.nome, d };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds]);

  const dddRows = useMemo(() => {
    if (!selectedUf) {
      return [];
    }
    return Object.entries(geography.byDdd)
      .filter(([, info]) => info.uf === selectedUf)
      .map(([ddd, info]) => ({ ddd, count: info.count, callingArea: info.callingArea ?? "" }))
      .sort((a, b) => b.count - a.count);
  }, [selectedUf, geography.byDdd]);

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Distribuição geográfica
      </Typography>
      <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
        <Box sx={{ flex: "0 0 auto" }}>
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            width="100%"
            style={{ maxWidth: WIDTH, height: "auto" }}
            role="img"
            aria-label="Mapa do Brasil por estado"
          >
            {paths.map((path) => {
              const count = geography.byState[path.uf] ?? 0;
              const isSelected = selectedUf === path.uf;
              return (
                <path
                  key={path.uf}
                  d={path.d}
                  fill={colorFor(count, maxStateCount)}
                  stroke={isSelected ? "#0d47a1" : "#ffffff"}
                  strokeWidth={isSelected ? 2 : 0.6}
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelectedUf(isSelected ? null : path.uf)}
                >
                  <title>{`${path.nome} (${path.uf}): ${count}`}</title>
                </path>
              );
            })}
          </svg>
          {geography.unknown > 0 && (
            <Typography variant="caption" color="text.secondary">
              {geography.unknown} lead(s) sem localização identificada.
            </Typography>
          )}
        </Box>

        <Box sx={{ flex: "1 1 auto", minWidth: 0 }}>
          {selectedUf ? (
            <>
              <Typography variant="subtitle1" gutterBottom>
                DDDs de {selectedUf}
              </Typography>
              {dddRows.length === 0 ? (
                <Typography color="text.secondary">Sem leads para este estado.</Typography>
              ) : (
                <BarChart
                  height={300}
                  xAxis={[{ data: dddRows.map((row) => row.ddd), scaleType: "band", label: "DDD" }]}
                  series={[{ data: dddRows.map((row) => row.count), label: "Leads" }]}
                />
              )}
            </>
          ) : (
            <Typography color="text.secondary" sx={{ mt: 2 }}>
              Selecione um estado no mapa para ver a distribuição por DDD.
            </Typography>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}
