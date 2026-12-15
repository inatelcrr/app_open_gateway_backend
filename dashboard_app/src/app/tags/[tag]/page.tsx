"use client";

import { use, useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Breadcrumbs,
  CircularProgress,
  Container,
  Link as MuiLink,
  Stack,
  Typography,
} from "@mui/material";
import NextLink from "next/link";
import { getTagAnalytics, getTagPhones } from "@/lib/dashboard-api";
import type {
  AnonymizedPhoneItem,
  TagAnalyticsResponse,
  TagPhonesResponse,
} from "@/types/dashboard";
import { TagKpis } from "@/components/TagKpis";
import { TagLeadsOverTime } from "@/components/TagLeadsOverTime";
import { BrazilChoropleth } from "@/components/BrazilChoropleth";
import { AnonymizedPhoneTable } from "@/components/AnonymizedPhoneTable";

interface TagDetailPageProps {
  params: Promise<{ tag: string }>;
}

export default function TagDetailPage({ params }: TagDetailPageProps) {
  const { tag: rawTag } = use(params);
  const tag = decodeURIComponent(rawTag);

  const [analytics, setAnalytics] = useState<TagAnalyticsResponse | null>(null);
  const [phones, setPhones] = useState<AnonymizedPhoneItem[]>([]);
  const [phonesCursor, setPhonesCursor] = useState<string | undefined>(undefined);
  const [phonesHasMore, setPhonesHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [analyticsData, phonesData]: [TagAnalyticsResponse, TagPhonesResponse] =
        await Promise.all([getTagAnalytics(tag), getTagPhones(tag, { limit: 20 })]);
      setAnalytics(analyticsData);
      setPhones(phonesData.items);
      setPhonesCursor(phonesData.cursor);
      setPhonesHasMore(phonesData.hasMore);
    } catch (err) {
      setError((err as Error).message || "Falha ao carregar os dados da campanha.");
    } finally {
      setLoading(false);
    }
  }, [tag]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadMorePhones = useCallback(async () => {
    if (!phonesCursor) {
      return;
    }
    setLoadingMore(true);
    try {
      const data = await getTagPhones(tag, { limit: 20, cursor: phonesCursor });
      setPhones((prev) => [...prev, ...data.items]);
      setPhonesCursor(data.cursor);
      setPhonesHasMore(data.hasMore);
    } catch (err) {
      setError((err as Error).message || "Falha ao carregar mais telefones.");
    } finally {
      setLoadingMore(false);
    }
  }, [tag, phonesCursor]);

  return (
    <Container maxWidth="lg">
      <Breadcrumbs sx={{ mb: 2 }}>
        <MuiLink component={NextLink} href="/" underline="hover" color="inherit">
          Campanhas
        </MuiLink>
        <Typography color="text.primary">{tag}</Typography>
      </Breadcrumbs>

      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        {tag}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : analytics ? (
        <Stack spacing={3}>
          {analytics.partial && (
            <Alert severity="warning">
              Os dados exibidos são parciais (limite de paginação atingido).
            </Alert>
          )}
          <TagKpis kpis={analytics.kpis} />
          <TagLeadsOverTime data={analytics.leadsOverTime} />
          <BrazilChoropleth geography={analytics.geography} />
          <AnonymizedPhoneTable
            items={phones}
            hasMore={phonesHasMore}
            loadingMore={loadingMore}
            onLoadMore={() => {
              void loadMorePhones();
            }}
          />
        </Stack>
      ) : null}
    </Container>
  );
}
