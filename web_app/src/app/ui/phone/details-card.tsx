import { Box, Button, FormControl, InputLabel, MenuItem, Paper, Select, Typography, useMediaQuery, useTheme } from "@mui/material";
import FiltersMenu from "./filters-menu";
import GroupedOperationsTable from "./grouped-operations-table";
import { Operation } from "@/interfaces/operation-model";

interface DetailsCardProps {
    operations: Operation[];
    onFilterChange: (filtered: Operation[]) => void;
    limit: number;
    setLimit: (limit: number) => void;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    goToNextPage: () => void;
    goToPreviousPage: () => void;
    isLoading: boolean;
    categoryFilter: string;
    setCategoryFilter: (category: string) => void;
    typeFilter: string;
    setTypeFilter: (type: string) => void;
    timeFilter: string;
    setTimeFilter: (time: string) => void;
    onSearch: () => void;
    onClearFilters: () => void;
}

export default function DetailsCard({
    operations,
    limit, 
    setLimit, 
    hasNextPage, 
    hasPreviousPage, 
    goToNextPage, 
    goToPreviousPage,
    isLoading,
    categoryFilter,     
    setCategoryFilter,   
    typeFilter,          
    setTypeFilter,       
    timeFilter,          
    setTimeFilter, 
    onSearch,
    onClearFilters
}: DetailsCardProps) {

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    return (
        <Box sx={{p: isMobile ? 2 : 5}}>
            <Paper sx={{ p: isMobile ? 2 : 4}}>
                <Box sx={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: isMobile ? 'flex-start' : 'center', 
                    mb: 3,
                    flexDirection: isMobile ? 'column' : 'row',
                    gap: isMobile ? 2 : 0
                }}>
                    <Typography variant={isMobile ? "h5" : "h4"} component="h4">
                        Detalhes: ({operations.length} eventos)
                    </Typography>

                    {/*<Box sx={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: 2, 
                        mt: isMobile ? 0 : 2,
                        flexDirection: isMobile ? 'column' : 'row',
                        width: isMobile ? '100%' : 'auto'
                    }}>
                        <FiltersMenu
                            categoryFilter={categoryFilter}
                            setCategoryFilter={setCategoryFilter}
                            typeFilter={typeFilter}
                            setTypeFilter={setTypeFilter}
                            timeFilter={timeFilter}
                            setTimeFilter={setTimeFilter}
                        />
                        
                        <Button 
                            variant="contained" 
                            onClick={onSearch}
                            disabled={isLoading}
                        >
                            Buscar
                        </Button>
                        <Button 
                            variant="outlined" 
                            onClick={onClearFilters}
                            disabled={isLoading}
                        >
                            Limpar Filtros
                        </Button>
                    </Box> */}
                </Box>

                <GroupedOperationsTable operations={operations} />

                <Box sx={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    mt: 3, 
                    p: 2,
                    flexDirection: isMobile ? 'column' : 'row',
                    gap: isMobile ? 2 : 0
                }}>
                    <FormControl variant="standard" sx={{ minWidth: isMobile ? '100%' : 120 }}>
                        <InputLabel>Linhas por página</InputLabel>
                        <Select
                            value={limit.toString()}
                            onChange={(e) => setLimit(parseInt(e.target.value, 10))}
                            label="Linhas por página"
                        >
                            <MenuItem value={5}>5</MenuItem>
                            <MenuItem value={10}>10</MenuItem>
                            <MenuItem value={20}>20</MenuItem>
                            <MenuItem value={50}>50</MenuItem>
                        </Select>
                    </FormControl>
                    
                    <Box sx={{ display: 'flex', gap: 1, width: isMobile ? '100%' : 'auto' }}>
                        <Button
                            onClick={goToPreviousPage}
                            disabled={!hasPreviousPage || isLoading}
                            variant="outlined"
                            fullWidth={isMobile}
                        >
                            Anterior
                        </Button>
                        <Button
                            onClick={goToNextPage}
                            disabled={!hasNextPage || isLoading}
                            variant="outlined"
                            fullWidth={isMobile}
                        >
                            Próxima
                        </Button>
                    </Box>
                </Box>

            </Paper>
        </Box>
    );
}