import { Box, Chip, Typography } from "@mui/material";

export default function ChipTitlePromotion({ title, subtitle }: { title: string; subtitle: string }) {
    return (
        <Box sx={{ mb: 6 }}>
            <Typography variant="h2" component="h1" sx={{ 
                fontSize: { xs: "2rem", md: "3rem" },
                fontWeight: 700,
                mb: 2,
                color: "#1a1a1a"
            }}>
                {title}
            </Typography>
            <Typography variant="h6" sx={{ 
                color: "#667",
                fontSize: { xs: "1rem", md: "1.25rem" },
                lineHeight: 1.6
            }}>
                {subtitle}
            </Typography>
        </Box>
    );
}