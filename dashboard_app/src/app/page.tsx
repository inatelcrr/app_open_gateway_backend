"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { listSourceTags } from "@/lib/dashboard-api";
import type { SourceTagItem } from "@/types/dashboard";
import { SourceTagList } from "@/components/SourceTagList";
import { CreateSourceTagDialog } from "@/components/CreateSourceTagDialog";

export default function HomePage() {
  const [items, setItems] = useState<SourceTagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [qrTag, setQrTag] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listSourceTags({ limit: 50 });
      setItems(response.items);
    } catch (err) {
      setError((err as Error).message || "Falha ao carregar as campanhas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Container maxWidth="md">
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1">
          Campanhas
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
          Campanha
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <SourceTagList items={items} onShowQr={setQrTag} />
      )}

      <CreateSourceTagDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          void load();
        }}
      />

      <CreateSourceTagDialog
        open={qrTag !== null}
        existingTag={qrTag ?? undefined}
        onClose={() => setQrTag(null)}
        onCreated={() => undefined}
      />
    </Container>
  );
}
