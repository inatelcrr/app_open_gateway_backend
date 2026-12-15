import { Box, Container, Paper, Link as MuiLink } from "@mui/material";
import Link from "next/link";
import PublicIcon from '@mui/icons-material/Public';
import ApiIcon from '@mui/icons-material/Api';
import PersonIcon from '@mui/icons-material/Person';
import StarRateIcon from '@mui/icons-material/StarRate';
import QuestionMarkIcon from '@mui/icons-material/QuestionMark';
import ChipTitle from "@/app/ui/docs/chip-title";
import Course from "@/app/ui/docs/course";
import { DocSection, DocText, DocList } from "@/app/ui/docs/doc-section";
import Image from 'next/image';
import type { Metadata } from 'next';
import Head from 'next/head';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'Scam Signal - Open Gateway | xGMobile | Inatel';
  const description = 'Documentação da API Scam Signal do Open Gateway. Detecta indícios de golpes de falsificação de identidade em tempo real usando sinais da rede móvel. Ideal para prevenção de fraudes APP (Authorized Push Payment), engenharia social, golpes bancários e proteção de transações financeiras.';
  const keywords = ['Scam Signal', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'prevenção de fraudes', 'APP fraud', 'Authorized Push Payment', 'engenharia social', 'golpes', 'segurança', 'fraude bancária', 'antifraude', 'rede móvel', 'telecomunicações', 'LGPD'];
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/scam-signal';

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://inatel.br/xgmobile/opengateway"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Docs",
        "item": "https://inatel.br/xgmobile/opengateway/pages/docs"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": "Scam Signal"
      }
    ]
  };

  const techArticleSchema = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    name: title,
    description: description,
    author: {
      "@type": "Organization",
      name: publisher,
      url: 'https://inatel.br',
    },
    publisher: {
      "@type": "Organization",
      name: publisher,
      url: 'https://inatel.br',
    },
    url: url,
    datePublished: new Date().toISOString().split('T')[0],
    dateModified: new Date().toISOString().split('T')[0],
    about: {
      "@type": "SoftwareApplication",
      name: "Scam Signal API",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "All"
    },
    keywords: keywords.join(', '),
    inLanguage: "pt-BR"
  };

  return {
    title: title,
    description: description,
    keywords: keywords,
    authors: [{ name: 'xGMobile | Inatel' }],
    creator: 'xGMobile | Inatel',
    publisher: publisher,
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      url: url,
      title: title,
      description: description,
      siteName: 'Open Gateway | xGMobile',
      images: [{
        url: 'https://inatel.br/xgmobile/opengateway/scam-signal.png',
        width: 1200,
        height: 630,
        alt: 'Scam Signal API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/scam-signal.png'],
      creator: '@inatel'
    },
    alternates: {
      canonical: url,
      languages: {
        'pt-BR': url
      }
    },
    other: {
      "application/ld+json": JSON.stringify([techArticleSchema, breadcrumbSchema]),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export default function ScamSignalPage() {

  return (
    <>
      <Head>
          <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/scam-signal" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="Scam Signal" subtitle="Verifica se um número de telefone está em uma chamada telefônica" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API Scam Signal</strong> permite que aplicações detectem indícios de golpes, por exemplo em transações financeiras, verificando se um número está em chamada telefônica. <br />

                A solução é especialmente eficaz contra <strong>Authorized Push Payment (APP) fraud</strong>, quando a vítima é induzida a realizar 
                transferências voluntárias para fraudadores que se passam por bancos, autoridades, fornecedores ou contatos pessoais. <br />
                
                Essa a API fornece indicadores de atividade suspeita no momento da transação, permitindo que sistemas 
                antifraude ajam imediatamente para proteger o usuário. <br /> <br />

                Essa API pode ser utilizada em um cenário de instituição financeira, onde o usuário estando sob uma tentativa de golpe, tenta fazer 
                uma transferência bancária. No momento da transferência, a plataforma da instituição financeira acessa o Open Gateway via <MuiLink 
                component={Link} href="/pages/docs/ciba-flow" target="_blank" underline="hover" color="primary"> Ciba Flow </MuiLink> e consulta se
                o usuário está em chamada telefônica ou não. Se não estiver, a plataforma permite a transferência.
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/scam-signal.png"
                  alt="Diagrama ilustrando o processo de detecção de golpes de falsificação de identidade em tempo real utilizando sinais da rede móvel."
                  width={400}
                  height={400}
                  style={{
                    width: '100%',
                    maxWidth: '400px',
                    height: 'auto',
                    borderRadius: '8px'
                  }}
                />
              </Box>
            </DocSection>

            <DocSection icon={<ApiIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Utilização com outras APIs">
              <DocText>
                A API Scam Signal pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: além de verificar se o usuário está em chamada suspeita, detecte se houve troca recente de cartão SIM, identificando cenários em que o fraudador sequestrou a linha antes de aplicar o golpe;</li>
                <li><MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">Device Swap</MuiLink>: verifique se o dispositivo associado à linha foi trocado recentemente, reforçando a detecção de fraude quando combinado com sinais de golpe em andamento;</li>
                <li><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">Number Verification</MuiLink>: confirme que o número de telefone pertence ao usuário que está realizando a transação, evitando que terceiros utilizem linhas alheias para executar operações fraudulentas.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Prevenção de golpes em transferências bancárias:</strong> Verificação em tempo real durante transações de alto valor 
                ou fora do padrão de comportamento do cliente;</li>
                <li><strong>Bloqueio preventivo de pagamentos:</strong> Interrupção de transações suspeitas com redirecionamento para fluxos 
                adicionais de verificação;</li>
                <li><strong>Proteção de fintechs e plataformas de pagamento:</strong> Identificação de possíveis tentativas de engenharia social 
                durante operações financeiras;</li>
                <li><strong>Integração com sistemas antifraude:</strong> Enriquecimento de modelos de risco com informações da rede móvel e ativação 
                de alertas automáticos ou autenticações adicionais quando há indícios de fraude ativa.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Redução significativa de fraudes em tempo real</strong>, incluindo golpes de engenharia social;</li>
                <li><strong>Melhoria na precisão dos modelos antifraude</strong>, com diminuição de falsos positivos;</li>
                <li><strong>Resposta imediata a fraudes em andamento</strong>, permitindo ações dinâmicas de proteção;</li>
                <li><strong>Eficiência operacional</strong>, reduzindo perdas financeiras e custos associados a investigações.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                Golpes de engenharia social, como o APP fraud, exploram o fator humano e muitas vezes não são detectados por sistemas tradicionais 
                baseados apenas em comportamento transacional. No momento em que a vítima está sob pressão do fraudador, a transação pode parecer 
                legítima sob a ótica de padrões históricos. <br /> <br />
                A API Scam Signal adiciona um novo nível de inteligência ao incorporar informações da rede móvel em tempo real, permitindo identificar 
                se o usuário está potencialmente sob influência de um golpe no momento da operação. Isso possibilita interromper a fraude antes da 
                conclusão da transação, protegendo clientes, reduzindo perdas financeiras e fortalecendo a confiança no serviço.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="Scam Signal" />
          
        </Container>
      </main>
    </>
  );
}