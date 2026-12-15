import { 
  Card, 
  CardContent, 
  Typography,
  Box,
  useTheme,
  useMediaQuery,
  Link,
} from '@mui/material';

interface ApiLink {
  name: string;
  url: string;
  description: string;
}

interface CardApisProps {
    apis?: ApiLink[];
}

export default function CardApis(props: CardApisProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  return (
        <Card 
            sx={{ 
            boxShadow: theme.shadows[8],
            borderRadius: 2,
            mt: 4,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white'
            }}>
            <CardContent>
                {props.apis && props.apis.length > 0 && (
                    <Box>
                        <Typography variant="h6" sx={{ fontWeight: 'bold', fontSize: isMobile ? 16 : 20, mb: 1 }}>
                            APIs Open Gateway utilizadas:
                        </Typography>
                        <Box sx={{ display: "flex", flexDirection: isMobile ? "column" : "row", justifyContent: "space-between", gap: isMobile ? 0.5 : 4 }}>
                            {isMobile
                                ? props.apis.map((api) => (
                                    <Link key={api.name} href={api.url} target="_blank" rel="noopener" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
                                        <strong>• {api.name}:</strong> {api.description}
                                    </Link>
                                ))
                                : Array.from({ length: Math.ceil(props.apis.length / 2) }, (_, col) =>
                                    props.apis!.slice(col * 2, col * 2 + 2)
                                ).map((colApis, col) => (
                                    <Box key={col} sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                        {colApis.map((api) => (
                                            <Link key={api.name} href={api.url} target="_blank" rel="noopener" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: 16 }}>
                                                <strong>• {api.name}:</strong> {api.description}
                                            </Link>
                                        ))}
                                    </Box>
                                ))
                            }
                        </Box>
                    </Box>
                )}
            </CardContent>
        </Card>
  );
}