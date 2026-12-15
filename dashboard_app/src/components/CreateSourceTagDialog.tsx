"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Link,
  TextField,
  Typography,
} from "@mui/material";
import QRCode from "qrcode";
import { createSourceTag } from "@/lib/dashboard-api";

const TAG_PATTERN = /^[A-Z0-9_]{1,64}$/;
const DEMO1_BASE_URL = process.env.NEXT_PUBLIC_DEMO1_BASE_URL ?? "";

interface CreateSourceTagDialogProps {
  open: boolean;
  // When set, the dialog is in "show QR for an existing tag" mode (regenerable, read-only tag).
  existingTag?: string;
  onClose: () => void;
  onCreated: (tag: string) => void;
}

function buildDemo1Url(tag: string): string {
  return `${DEMO1_BASE_URL}/pages/demo/demo1?sourcetag=${encodeURIComponent(tag)}`;
}

export function CreateSourceTagDialog({
  open,
  existingTag,
  onClose,
  onCreated,
}: CreateSourceTagDialogProps) {
  const [tag, setTag] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [qrTag, setQrTag] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const isExistingMode = Boolean(existingTag);
  const activeTag = qrTag ?? existingTag ?? null;

  useEffect(() => {
    if (!open) {
      setTag("");
      setError(null);
      setSubmitting(false);
      setQrTag(null);
      setQrDataUrl(null);
    }
  }, [open]);

  // Regenerable QR: (re)render whenever the active tag changes while the dialog is open.
  useEffect(() => {
    if (!open || !activeTag) {
      return;
    }
    let cancelled = false;
    void QRCode.toDataURL(buildDemo1Url(activeTag), { width: 240, margin: 1 }).then((dataUrl) => {
      if (!cancelled) {
        setQrDataUrl(dataUrl);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, activeTag]);

  async function handleCreate(): Promise<void> {
    const normalized = tag.trim();
    if (!TAG_PATTERN.test(normalized)) {
      setError("Use apenas letras maiúsculas, números e underscore (1 a 64 caracteres).");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await createSourceTag(normalized);
      setQrTag(created.tag);
      onCreated(created.tag);
    } catch (err) {
      const apiError = err as Error & { errorCode?: string };
      if (apiError.errorCode === "TAG_EXISTS") {
        setError("Essa campanha já existe.");
      } else {
        setError(apiError.message || "Falha ao criar a campanha.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{isExistingMode ? `QR Code — ${existingTag}` : "Nova campanha"}</DialogTitle>
      <DialogContent>
        {!isExistingMode && !activeTag && (
          <>
            <DialogContentText sx={{ mb: 2 }}>
              Será gerado um QR Code apontando para a página
              de demonstração pública com a campanha como parâmetro.
            </DialogContentText>
            <TextField
              autoFocus
              fullWidth
              label="Campanha"
              value={tag}
              onChange={(event) => setTag(event.target.value.toUpperCase())}
              disabled={submitting}
              inputProps={{ maxLength: 64 }}
            />
          </>
        )}

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}

        {activeTag && (
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrDataUrl} alt={`QR Code da campanha ${activeTag}`} width={240} height={240} />
            ) : (
              <CircularProgress />
            )}
            <Typography variant="body2" sx={{ wordBreak: "break-all", textAlign: "center" }}>
              <Link href={buildDemo1Url(activeTag)} target="_blank" rel="noopener noreferrer">
                {buildDemo1Url(activeTag)}
              </Link>
            </Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
        {!isExistingMode && !activeTag && (
          <Button variant="contained" onClick={handleCreate} disabled={submitting}>
            {submitting ? "Criando..." : "Criar"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
