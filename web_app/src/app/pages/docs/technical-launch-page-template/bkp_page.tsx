import { Box, Container, Typography, Paper, Chip, Divider } from "@mui/material";
import { CheckCircle, Info, Code as CodeIcon } from "@mui/icons-material";
import ChipUnderConstruction from "@/app/ui/docs/chip-under-construction";

export default function DeviceRoamingStatusPage() {
  
  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }}>
        {/* Header */}
        <Box sx={{ mb: 6 }}>
          <ChipUnderConstruction />
          <Chip label="Documentação de API" color="primary" sx={{ mb: 2 }} />
          <Typography variant="h2" component="h1" sx={{ 
            fontSize: { xs: "2rem", md: "3rem" },
            fontWeight: 700,
            mb: 2,
            color: "#1a1a1a"
          }}>
            Device Roaming Status
          </Typography>
          <Typography variant="h6" sx={{ 
            color: "#666",
            fontSize: { xs: "1rem", md: "1.25rem" },
            lineHeight: 1.6
          }}>
            Verifique se um dispositivo está em roaming ou na rede doméstica
          </Typography>
        </Box>

        {/* Overview Section */}
        <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }}>
          <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
            <Info sx={{ mr: 1, color: "#1976d2" }} />
            <Typography variant="h5" sx={{ fontWeight: 600 }}>Visão Geral</Typography>
          </Box>
          <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444" }}>
            A API Device Roaming Status permite que aplicações verifiquem se um dispositivo móvel está atualmente em roaming 
            (fora de sua rede doméstica) ou conectado à sua rede doméstica. Esta informação é útil para:
          </Typography>
          <Box component="ul" sx={{ pl: 3, "& li": { mb: 1, color: "#444" } }}>
            <li>Otimizar custos de dados em aplicações móveis</li>
            <li>Ajustar qualidade de serviço baseado na conectividade</li>
            <li>Fornecer alertas ao usuário sobre uso de dados em roaming</li>
            <li>Implementar políticas de segurança baseadas em localização</li>
          </Box>
        </Paper>

        {/* Features */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>Recursos Principais</Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" }, gap: 3 }}>
            {[
              { title: "Verificação em Tempo Real", desc: "Consulta instantânea do status de roaming do dispositivo" },
              { title: "Identificação por MSISDN", desc: "Utilize o número de telefone para identificar o dispositivo" },
              { title: "Resposta Simples", desc: "Retorna true/false indicando se está em roaming" },
              { title: "Baixa Latência", desc: "Respostas rápidas para integração em tempo real" }
            ].map((feature, idx) => (
              <Paper key={idx} elevation={0} sx={{ p: 3, borderRadius: 2, border: "1px solid #e0e0e0", transition: "all 0.3s", "&:hover": { boxShadow: 3 } }}>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 1 }}>
                  <CheckCircle sx={{ color: "#4caf50", mr: 1, mt: 0.5 }} />
                  <Typography variant="h6" sx={{ fontWeight: 600, fontSize: "1.1rem" }}>{feature.title}</Typography>
                </Box>
                <Typography sx={{ color: "#666", pl: 4 }}>{feature.desc}</Typography>
              </Paper>
            ))}
          </Box>
        </Box>

        <Divider sx={{ my: 5 }} />

        {/* API Endpoint */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>Endpoint da API</Typography>
          <Paper elevation={0} sx={{ p: 3, bgcolor: "#f5f5f5", borderRadius: 2, border: "1px solid #e0e0e0" }}>
            <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
              <CodeIcon sx={{ mr: 1, color: "#666" }} />
              <Typography variant="subtitle2" sx={{ color: "#666", fontWeight: 600 }}>POST</Typography>
            </Box>
            <Typography sx={{ 
              fontFamily: "monospace", 
              fontSize: { xs: "0.85rem", md: "1rem" },
              wordBreak: "break-all",
              color: "#1976d2",
              fontWeight: 500
            }}>
              /device-roaming-status/v0/retrieve
            </Typography>
          </Paper>
        </Box>

        {/* Request Example */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>Exemplo de Requisição</Typography>
          <Paper elevation={0} sx={{ overflow: "hidden", borderRadius: 2, border: "1px solid #e0e0e0" }}>
            <Box sx={{ bgcolor: "#263238", p: 2 }}>
              <Typography sx={{ color: "#aed581", fontFamily: "monospace", fontSize: "0.875rem" }}>JSON</Typography>
            </Box>
            <Box sx={{ bgcolor: "#2e3440", p: { xs: 2, md: 3 }, overflowX: "auto" }}>
              <pre style={{ margin: 0, color: "#d8dee9", fontFamily: "monospace", fontSize: "0.875rem" }}>
{`{
  "device": {
    "phoneNumber": "+5511999999999"
  }
}`}
              </pre>
            </Box>
          </Paper>
        </Box>

        {/* Response Example */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>Exemplo de Resposta</Typography>
          <Paper elevation={0} sx={{ overflow: "hidden", borderRadius: 2, border: "1px solid #e0e0e0" }}>
            <Box sx={{ bgcolor: "#263238", p: 2 }}>
              <Typography sx={{ color: "#aed581", fontFamily: "monospace", fontSize: "0.875rem" }}>JSON</Typography>
            </Box>
            <Box sx={{ bgcolor: "#2e3440", p: { xs: 2, md: 3 }, overflowX: "auto" }}>
              <pre style={{ margin: 0, color: "#d8dee9", fontFamily: "monospace", fontSize: "0.875rem" }}>
{`{
  "roaming": true,
  "countryCode": 55,
  "countryName": "Brazil"
}`}
              </pre>
            </Box>
          </Paper>
        </Box>

        {/* Parameters */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>Parâmetros</Typography>
          <Paper elevation={0} sx={{ overflow: "hidden", borderRadius: 2, border: "1px solid #e0e0e0" }}>
            <Box sx={{ overflowX: "auto" }}>
              <Box sx={{ minWidth: 600 }}>
                <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr 2fr", bgcolor: "#f5f5f5", p: 2, fontWeight: 600, borderBottom: "1px solid #e0e0e0" }}>
                  <Typography sx={{ fontWeight: 600 }}>Campo</Typography>
                  <Typography sx={{ fontWeight: 600 }}>Tipo</Typography>
                  <Typography sx={{ fontWeight: 600 }}>Descrição</Typography>
                </Box>
                <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr 2fr", p: 2, borderBottom: "1px solid #f0f0f0" }}>
                  <Typography sx={{ fontFamily: "monospace", color: "#1976d2" }}>phoneNumber</Typography>
                  <Typography sx={{ color: "#666" }}>string</Typography>
                  <Typography sx={{ color: "#444" }}>Número de telefone no formato E.164</Typography>
                </Box>
              </Box>
            </Box>
          </Paper>
        </Box>

        {/* Use Cases */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>Casos de Uso</Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {[
              { title: "Aplicativos de Streaming", desc: "Ajustar qualidade de vídeo automaticamente quando o usuário está em roaming para economizar dados" },
              { title: "Apps de Viagem", desc: "Alertar usuários sobre custos adicionais de roaming e sugerir alternativas como Wi-Fi" },
              { title: "Serviços Financeiros", desc: "Implementar verificações de segurança adicionais para transações realizadas em roaming" },
              { title: "IoT e M2M", desc: "Otimizar comunicação de dispositivos IoT baseado no status de roaming" }
            ].map((useCase, idx) => (
              <Paper key={idx} elevation={0} sx={{ p: 3, borderRadius: 2, border: "1px solid #e0e0e0" }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, fontSize: "1.1rem" }}>{useCase.title}</Typography>
                <Typography sx={{ color: "#666", lineHeight: 1.7 }}>{useCase.desc}</Typography>
              </Paper>
            ))}
          </Box>
        </Box>

        {/* Footer Note */}
        <Paper elevation={0} sx={{ p: 3, bgcolor: "#e3f2fd", borderRadius: 2, border: "1px solid #90caf9" }}>
          <Typography sx={{ color: "#1565c0", fontWeight: 500 }}>
            📘 Essa API faz parte do ecossistema Open Gateway e segue os padrões CAMARA Project para interoperabilidade entre operadoras.
          </Typography>
        </Paper>
      </Container>
    </main>
  );
}
