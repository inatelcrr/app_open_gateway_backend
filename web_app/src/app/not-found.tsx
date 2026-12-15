"use client";

import { Box, Container, Typography, Button } from "@mui/material";
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import Link from 'next/link';

export default function NotFound() {

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
      <Container maxWidth="md">
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "100vh",
            textAlign: "center",
            gap: 3
          }}
        >
          <ErrorOutlineIcon sx={{ fontSize: 120, color: "#1976d2", opacity: 0.7 }} />
          
          <Typography variant="h1" sx={{ fontSize: { xs: "4rem", md: "6rem" }, fontWeight: 700, color: "#1976d2" }}>
            404
          </Typography>
          
          <Typography variant="h5" sx={{ fontWeight: 600, color: "#444" }}>
            Página não encontrada
          </Typography>
          
          <Typography sx={{ color: "#666", maxWidth: 500 }}>
            A página que você está procurando não existe ou foi movida.
          </Typography>
          
          <Button
            variant="contained"
            size="large"
            component={Link}
            href="/"
            sx={{ mt: 2, px: 4 }}
          >
            Voltar à Página Inicial
          </Button>
        </Box>
      </Container>
    </main>
  );
}