"use client";

import {
  Box,
  Button,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { AnonymizedPhoneItem } from "@/types/dashboard";

interface AnonymizedPhoneTableProps {
  items: AnonymizedPhoneItem[];
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
}

export function AnonymizedPhoneTable({
  items,
  hasMore,
  loadingMore,
  onLoadMore,
}: AnonymizedPhoneTableProps) {
  return (
    <Paper variant="outlined">
      <Box sx={{ p: 2 }}>
        <Typography variant="h6">Telefones (anonimizados)</Typography>
      </Box>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Telefone</TableCell>
              <TableCell>DDD</TableCell>
              <TableCell>UF</TableCell>
              <TableCell>Área</TableCell>
              <TableCell>Opt-in</TableCell>
              <TableCell>Atualizado em</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <Typography color="text.secondary">Nenhum telefone encontrado.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              items.map((item, index) => (
                <TableRow key={`${item.maskedPhone}-${index}`}>
                  <TableCell>{item.maskedPhone}</TableCell>
                  <TableCell>{item.ddd ?? "-"}</TableCell>
                  <TableCell>{item.uf ?? "-"}</TableCell>
                  <TableCell>{item.callingArea ?? "-"}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={item.optIn ? "success" : "default"}
                      label={item.optIn ? "Sim" : "Não"}
                    />
                  </TableCell>
                  <TableCell>{new Date(item.updatedAt).toLocaleString("pt-BR")}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {hasMore && (
        <Box sx={{ p: 2, display: "flex", justifyContent: "center" }}>
          <Button onClick={onLoadMore} disabled={loadingMore}>
            {loadingMore ? "Carregando..." : "Carregar mais"}
          </Button>
        </Box>
      )}
    </Paper>
  );
}
