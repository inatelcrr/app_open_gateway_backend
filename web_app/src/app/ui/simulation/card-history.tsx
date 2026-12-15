import { 
  Card, 
  CardContent, 
  Typography,
  Box,
  useTheme,
  Avatar,
  useMediaQuery,
  Link,
} from '@mui/material';
import PixIcon from "@mui/icons-material/Pix";

interface CardHistoryProps {
    notification: string;
    generalHistory: string;
    showIcon?: boolean;
    title: string;
}

export default function CardHistory(props: CardHistoryProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  return (
        <Card 
            sx={{ 
            boxShadow: theme.shadows[8],
            borderRadius: 2,
            mb: 4,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white'
            }}>
            <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                    {props.showIcon && (
                        <Avatar sx={{ bgcolor: "rgba(255,255,255,0.2)", width: 60, height: 60 }}>
                            <PixIcon sx={{ fontSize: 33 }} />
                        </Avatar>
                    )}
                    <Box>
                        <Typography variant="h4" sx={{ fontWeight: "bold", fontSize: isMobile ? 20 : 30 }}>
                            {props.title}
                        </Typography>
                    </Box>
                </Box>

                <Box sx={{mb:2}}>
                    <Typography variant="body1" sx={{ mt: 1, opacity: 0.9, fontSize: isMobile ? 14 : 16 }}>
                        {props.notification}
                    </Typography>
                    <Typography variant="body1" sx={{ mt: 1, opacity: 0.9, fontSize: isMobile ? 14 : 16 }}>
                        {props.generalHistory}
                    </Typography>
                </Box>
            </CardContent>
        </Card>
  );
}