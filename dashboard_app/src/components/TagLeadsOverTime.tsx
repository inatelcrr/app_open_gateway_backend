"use client";

import { Paper, Typography } from "@mui/material";
import { LineChart } from "@mui/x-charts/LineChart";
import type { LeadsOverTimePoint } from "@/types/dashboard";

interface TagLeadsOverTimeProps {
  data: LeadsOverTimePoint[];
}

function epochDayToDate(epochDay: number): Date {
  return new Date(epochDay * 24 * 60 * 60 * 1000);
}

export function TagLeadsOverTime({ data }: TagLeadsOverTimeProps) {
  const sorted = [...data].sort((a, b) => a.bucket - b.bucket);
  const xLabels = sorted.map((point) => epochDayToDate(point.bucket));
  const counts = sorted.map((point) => point.count);

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Leads ao longo do tempo
      </Typography>
      {sorted.length === 0 ? (
        <Typography color="text.secondary">Sem dados no período.</Typography>
      ) : (
        <LineChart
          height={300}
          xAxis={[
            {
              data: xLabels,
              scaleType: "time",
              valueFormatter: (value: Date) => value.toLocaleDateString("pt-BR"),
            },
          ]}
          series={[{ data: counts, label: "Leads", area: true }]}
        />
      )}
    </Paper>
  );
}
