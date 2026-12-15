import { Box, Typography } from "@mui/material";
import { ReactNode } from "react";

interface DocSectionProps {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}

export function DocSection({ icon, title, children }: DocSectionProps) {
  return (
    <section>
      <Box sx={{ display: "flex", alignItems: "center", mb: 2, mt: 2 }}>
        {icon}
        <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>{title}</Typography>
      </Box>
      {children}
    </section>
  );
}

export function DocText({ children }: { children: ReactNode }) {
  return (
    <Typography component="div" sx={{ mb: 2, lineHeight: 1.8, color: "#444" }}>
      {children}
    </Typography>
  );
}

export function DocList({ children }: { children: ReactNode }) {
  return (
    <Box component="ul" sx={{ pl: 3, "& li": { mb: 1, color: "#444" } }}>
      {children}
    </Box>
  );
}
