import { Box, FormControl, InputLabel, MenuItem, Select, useMediaQuery, useTheme } from "@mui/material";
import { OperationTypeEnum } from "@/types/operation-type-enum";

interface FiltersMenuProps {
    categoryFilter: string;
    setCategoryFilter: (category: string) => void;
    typeFilter: string;
    setTypeFilter: (type: string) => void;
    timeFilter: string;
    setTimeFilter: (time: string) => void;
}

export default function FiltersMenu({
    categoryFilter,
    setCategoryFilter,
    timeFilter,
    setTimeFilter
}: FiltersMenuProps) {
    const translateCategory = (category: OperationTypeEnum) => {
        switch (category) {
            case OperationTypeEnum.PHONE_NUMBER_ASSOCIATION:
                return 'Associação de número';
            case OperationTypeEnum.SIGNIN:
                return 'Autenticação';
            case OperationTypeEnum.SIGNUP:
                return 'Cadastro';
            case OperationTypeEnum.PHONE_NUMBER_VERIFICATION:
                return 'Verificação';
            case OperationTypeEnum.KYC_MATCH:
                return 'Validação de Cadastro';
            case OperationTypeEnum.DEMO1:
                return 'Demonstração';
            case OperationTypeEnum.PIX_TRANSFER:
                return "Simulação PIX";
            case OperationTypeEnum.RIDE_SHARING:
                return "Carona compartilhada"
            case OperationTypeEnum.OTHER:
                return 'Outras';
            default:
                return category;
        }
    };

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    return (
        <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: isMobile ? 1 : 3,
            flexDirection: isMobile ? 'column' : 'row',
            width: isMobile ? '100%' : 'auto'
        }}>
            <FormControl sx={{ minWidth: isMobile ? '100%' : 200 }}>
                <InputLabel>Tipo</InputLabel>
                <Select
                    value={categoryFilter}
                    label="Tipo"
                    onChange={(e) => setCategoryFilter(e.target.value)}
                >
                    <MenuItem value="all">Todas</MenuItem>
                    {Object.values(OperationTypeEnum).map(category => (
                        <MenuItem key={category} value={category}>
                            {translateCategory(category)}
                        </MenuItem>
                    ))}
                </Select>
            </FormControl>

            <FormControl sx={{ minWidth: isMobile ? '100%' : 200 }}>
                <InputLabel>Período</InputLabel>
                <Select
                    value={timeFilter}
                    label="Período"
                    onChange={(e) => setTimeFilter(e.target.value)}
                >
                    <MenuItem value="all">Completo</MenuItem>
                    <MenuItem value="1h">Última 1 hora</MenuItem>
                    <MenuItem value="2h">Últimas 2 horas</MenuItem>
                    <MenuItem value="3h">Últimas 3 horas</MenuItem>
                    <MenuItem value="1d">Último 1 dia</MenuItem>
                    <MenuItem value="2d">Últimos 2 dias</MenuItem>
                    <MenuItem value="3d">Últimos 3 dias</MenuItem>
                </Select>
            </FormControl>
        </Box>
    );
}
