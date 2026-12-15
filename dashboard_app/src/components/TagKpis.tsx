"use client";

import { Box, Card, CardContent, Typography } from "@mui/material";
import type { TagKpisData } from "@/types/dashboard";

interface TagKpisProps {
  kpis: TagKpisData;
}

interface KpiCardProps {
  label: string;
  value: string;
}

function KpiCard({ label, value }: KpiCardProps) {
  return (
    <Card variant="outlined" sx={{ flex: "1 1 180px", minWidth: 180 }}>
      <CardContent>
        <Typography variant="overline" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h4">{value}</Typography>
      </CardContent>
    </Card>
  );
}

export function TagKpis({ kpis }: TagKpisProps) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
      <KpiCard label="Total de leads" value={kpis.totalLeads.toLocaleString("pt-BR")} />
      <KpiCard label="Opt-ins" value={kpis.optInCount.toLocaleString("pt-BR")} />
      <KpiCard
        label="Taxa de opt-in"
        value={`${(kpis.optInRate * 100).toFixed(1)}%`}
      />
      <KpiCard label="Novos no período" value={kpis.newInWindow.toLocaleString("pt-BR")} />
    </Box>
  );
}
