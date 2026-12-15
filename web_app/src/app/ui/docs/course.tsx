import { Link, Paper, Typography } from "@mui/material";

export default function CourseCourse({ content }: { content: string }) {
    return (
        <Paper 
          elevation={3} 
          sx={{ 
            p: { xs: 3, md: 4 }, 
            mb: 4, 
            borderRadius: 2, 
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            color: "white",
            textAlign: "center"
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>
            📚 {`Quer aprender mais sobre ${content}`}
          </Typography>
          <Typography sx={{ mb: 3, lineHeight: 1.8, opacity: 0.95 }}>
            Acesse nosso curso de capacitação completo sobre Open Gateway e domine esta tecnologia!
          </Typography>
          <Link 
            href="/pages/course" 
            underline="none"
            sx={{
              display: "inline-block",
              px: 4,
              py: 1.5,
              backgroundColor: "white",
              color: "#667eea",
              borderRadius: 2,
              fontWeight: 600,
              transition: "transform 0.2s",
              "&:hover": {
                transform: "scale(1.05)",
                boxShadow: "0 4px 12px rgba(0,0,0,0.2)"
              }
            }}
          >
            Acessar Curso de Capacitação →
          </Link>
        </Paper>
    );
}