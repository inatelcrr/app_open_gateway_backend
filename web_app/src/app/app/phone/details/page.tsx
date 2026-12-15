'use client';

import { Box, useMediaQuery, useTheme } from '@mui/material';
import VerificationCard from '@/app/ui/phone/verification-card';
import MessageVerificationCard from '@/app/ui/phone/message-verification-card';
import DetailsCard from '@/app/ui/phone/details-card';
import DetailsHeader from '@/app/ui/phone/phone-details-header';
import { useEffect, useState, useCallback, useMemo } from 'react';
import LoadingSpinner from '@/app/ui/shared/loading-spinner-component';
import { Operation } from '@/interfaces/operation-model';
import { useUserContext } from '@/services/authenticator/user-provider';
import { getOperations } from '@/services/operations-service';

interface PagedLogData {
  items: Operation[];
  nextToken: string | null;
}

export default function PhoneDetails() {
  const userContext = useUserContext();
  
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [pagedData, setPagedData] = useState<PagedLogData>({ items: [], nextToken: null });

  const [filteredData, setFilteredData] = useState<Operation[]>([]);

  const [loading, setLoading] = useState(false);
  const [limit, setLimit] = useState(10);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [pageHistory, setPageHistory] = useState<string[]>([]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('all');
 
  //TODO: feature-651 - as informações de cada operação estão diferentes, dependendo de qual fluxo foi realizado. Acho que estão pegando de lugares ou tabelas diferentes.
  // TODO: Trabalhar posteriormente na aplicação de filtros
  const fetchOperationsWithLogs = useCallback(async (lastEvaluatedTimestamp?: number) => {
    if (!userContext.authUserInfo?.phoneNumber) {return [];}
    setLoading(true);

    try {
      const to = Date.now();
      const from = getTimeFilterDate(timeFilter)?.getTime() ?? new Date('2026-01-01').getTime();

      const page = await getOperations({
        limit,
        from,
        to,
        lastEvaluatedTimestamp,
      });

      let items = page.items;

      if (categoryFilter !== 'all') {
        items = items.filter(op => op.operationType === categoryFilter);
      }

      if (typeFilter !== 'all') {
        items = items.map(op => ({
          ...op,
          logs: op.logs.filter(log => log.type === typeFilter),
        })).filter(op => op.logs.length > 0);
      }

      setPagedData({ items, nextToken: page.lastEvaluatedTimestamp ? String(page.lastEvaluatedTimestamp) : null });
      setNextPageToken(page.lastEvaluatedTimestamp ? String(page.lastEvaluatedTimestamp) : null);

      return items;
    } catch (error) {
      console.error('Erro ao buscar operações:', error);
      return [];
    } finally {
      setLoading(false);
    }
  }, [userContext.authUserInfo?.phoneNumber, limit, categoryFilter, typeFilter, timeFilter]);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      const items = await fetchOperationsWithLogs(undefined);
    };

    loadData();
    setPageHistory([]);
    setCurrentPageIndex(0);
    setFilteredData([]);
    setNextPageToken(null);

    return () => { isMounted = false; };

  }, [fetchOperationsWithLogs]);

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
  };

  const currentOperations = pagedData.items;

  const latestVerifications = useMemo(() => {
    const allLogs = pagedData.items.flatMap(op => op.logs);

    const latest = (type: string) =>
      allLogs
        .filter(l => l.type === type)
        .sort((a, b) => (b.timestamp?.getTime() ?? 0) - (a.timestamp?.getTime() ?? 0))[0];

    const simSwap = latest('SIM_SWAP_CHECK');
    const deviceSwap = latest('DEVICE_SWAP_CHECK');
    const numberVerification = latest('NUMBER_VERIFICATION');

    return {
      simSwapStatus: simSwap?.isSimSwap,
      simSwapDate: simSwap?.timestamp ?? null,
      deviceSwapStatus: deviceSwap?.isDeviceSwap,
      deviceSwapDate: deviceSwap?.timestamp ?? null,
      numberVerificationStatus: numberVerification?.numberVerification,
      numberVerificationDate: numberVerification?.timestamp ?? null,
    };
  }, [pagedData.items]);

  const handleSearch = () => {
    setPageHistory([]);
    setCurrentPageIndex(0);
    setFilteredData([]);
    setNextPageToken(null);
    fetchOperationsWithLogs(undefined);
  }

  const handleClearFilters = () => {
    setCategoryFilter('all');
    setTypeFilter('all');
    setTimeFilter('all');
  }

  const goToNextPage = () => {
    if (nextPageToken) {
      setPageHistory(prev => [...prev.slice(0, currentPageIndex + 1), nextPageToken]);
      setCurrentPageIndex(prev => prev + 1);
      fetchOperationsWithLogs(Number(nextPageToken));
    }
  };

  const goToPreviousPage = () => {
    if (currentPageIndex > 0) {
      const prevIndex = currentPageIndex - 1;
      const prevToken = prevIndex === 0 ? undefined : Number(pageHistory[prevIndex - 1]);
      setCurrentPageIndex(prevIndex);
      fetchOperationsWithLogs(prevToken);
    }
  };

  const handleFilteredData = (filtered: Operation[]) => {
    setFilteredData(filtered);
  };

  const getTimeFilterDate = (timeFilter: string): Date | null => {
    if (timeFilter === 'all') {return null;}

    const now = new Date();
    const timeMap: { [key: string]: number } = {
      '1h': 1 * 60 * 60 * 1000,
      '2h': 2 * 60 * 60 * 1000,
      '3h': 3 * 60 * 60 * 1000,
      '1d': 1 * 24 * 60 * 60 * 1000,
      '2d': 2 * 24 * 60 * 60 * 1000,
      '3d': 3 * 24 * 60 * 60 * 1000
    };

    const milliseconds = timeMap[timeFilter];
    return milliseconds ? new Date(now.getTime() - milliseconds) : null;
  };

  return (
    <main>
      <DetailsHeader
        phoneNumber={userContext.authUserInfo?.phoneNumber || ""}
        mobileCarrier={userContext.authUserInfo?.mobileCarrier || ""}
      />

      <Box sx={{
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'center',
        mx: 'auto',
        gap: isMobile ? 2 : 5,
        p: isMobile ? 2 : 5
      }}>
        <VerificationCard
          simSwapStatus={userContext.authUserInfo?.isSimSwapValid}
          simSwapDate={latestVerifications.simSwapDate}
          deviceSwapStatus={userContext.authUserInfo?.isDeviceSwapValid}
          deviceSwapDate={latestVerifications.deviceSwapDate}
          numberVerificationStatus={userContext.authUserInfo?.isNumberVerificationValid}
          numberVerificationDate={latestVerifications.numberVerificationDate}
        />
        <MessageVerificationCard
          simSwapStatus={userContext.authUserInfo?.isSimSwapValid}
          deviceSwapStatus={userContext.authUserInfo?.isDeviceSwapValid}
          numberVerificationStatus={userContext.authUserInfo?.isNumberVerificationValid}
        />
      </Box>

      <DetailsCard
        operations={currentOperations}
        onFilterChange={handleFilteredData}
        limit={limit}
        setLimit={handleLimitChange}
        hasNextPage={!!nextPageToken}
        hasPreviousPage={currentPageIndex > 0}
        goToNextPage={goToNextPage}
        goToPreviousPage={goToPreviousPage}
        isLoading={loading}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        timeFilter={timeFilter}
        setTimeFilter={setTimeFilter}
        onSearch={handleSearch}
        onClearFilters={handleClearFilters}
      />

      <LoadingSpinner open={loading} />
    </main>
  );
}