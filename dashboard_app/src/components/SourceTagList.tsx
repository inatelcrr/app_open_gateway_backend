"use client";

import {
  Box,
  Button,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Typography,
} from "@mui/material";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import NextLink from "next/link";
import type { SourceTagItem } from "@/types/dashboard";

interface SourceTagListProps {
  items: SourceTagItem[];
  onShowQr: (tag: string) => void;
}

export function SourceTagList({ items, onShowQr }: SourceTagListProps) {
  if (items.length === 0) {
    return (
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography color="text.secondary">Nenhuma campanha cadastrada ainda.</Typography>
      </Paper>
    );
  }

  return (
    <Paper variant="outlined">
      <List disablePadding>
        {items.map((item) => (
          <ListItemButton
            key={item.tag}
            component={NextLink}
            href={`/tags/${encodeURIComponent(item.tag)}`}
            divider
          >
            <ListItemText
              primary={item.tag}
              secondary={`Criada em ${new Date(item.createdAt).toLocaleString("pt-BR")}`}
            />
            <Box onClick={(event) => event.preventDefault()}>
              <Button
                startIcon={<QrCode2Icon />}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onShowQr(item.tag);
                }}
              >
                QR Code
              </Button>
            </Box>
          </ListItemButton>
        ))}
      </List>
    </Paper>
  );
}
