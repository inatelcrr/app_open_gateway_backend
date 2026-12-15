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
  const title = 'Device Swap - Open Gateway | xGMobile | Inatel';
  const description = 'Documentação da API Device Swap do Open Gateway. Detecta em tempo real quando um cartão SIM é transferido para um novo dispositivo, permitindo identificação de trocas de aparelho. Ideal para prevenção de fraudes, segurança de contas, conformidade regulatória e proteção contra sequestro de conta (SIM swap).';
  const keywords = ['Device Swap', 'SIM Swap', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'troca de dispositivo', 'cartão SIM', 'segurança', 'prevenção de fraudes', 'sequestro de conta', 'autenticação', 'rede móvel', 'telecomunicações', 'conformidade', 'LGPD'];
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/device-swap';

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
        "name": "Device Swap"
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
      name: "Device Swap API",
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
        url: 'https://inatel.br/xgmobile/opengateway/device-swap.png',
        width: 1200,
        height: 630,
        alt: 'Device Swap API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/device-swap.png'],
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

export default function DeviceSwapPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/device-swap" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="Device Swap" subtitle="Verifica se um cartão SIM foi transferido de um dispositivo para outro" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API Device Swap</strong> permite identificar se um número de telefone teve seu cartão SIM 
                utilizado em um <strong>novo aparelho</strong>. A solução oferece informações confiáveis sobre quando a troca de dispositivo foi realizada, 
                ajudando empresas a aumentar a segurança, reduzir fraudes e atender exigências regulatórias. <br /> <br />

                Essa API pode ser utilizada em um cenário de transferência bancária, como por exemplo o PIX. No momento da transferência a
                instituição financeira acessa o Open Gateway via <MuiLink component={Link} href="/pages/docs/ciba-flow" 
                target="_blank" underline="hover" color="primary">
                  Ciba Flow
                </MuiLink> verificando se houve troca recente de dispositivo e tomando a decisão com base na resposta sobre a autorização ou 
                a negação da transferência. 
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/device-swap.png"
                  alt="Diagrama ilustrando o processo de detecção de troca de aparelho através da API Device Swap"
                  width={400}
                  height={400}
                  priority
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
                A API Device Swap pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: combine a detecção de troca de dispositivo com a detecção de troca de cartão SIM, identificando cenários de fraude em que tanto o cartão SIM quanto o aparelho foram alterados simultaneamente;</li>
                <li><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">Number Verification</MuiLink>: confirme que o número de telefone pertence ao usuário antes de avaliar a troca de dispositivo, evitando consultas com linhas de terceiros;</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Bancos e serviços financeiros:</strong> Detectar trocas de aparelho antes de autorizar transações sensíveis, exigindo 
                autenticação adicional quando necessário;</li>
                <li><strong>Plataformas digitais:</strong> Proteger contas de usuários ao solicitar revalidação de identidade após mudança de dispositivo;</li>
                <li><strong>Varejo:</strong> Identificar mudanças de aparelho para oferecer planos, acessórios ou campanhas personalizadas;</li>
                <li><strong>Empresas com linhas corporativas:</strong> Monitorar se os cartões SIM estão sendo usados apenas em dispositivos autorizados;</li>
                <li><strong>Conformidade regulatória:</strong> Registrar e acompanhar eventos de troca de dispositivo para atender normas de segurança 
                e privacidade;</li>
                <li><strong>Serviços por assinatura:</strong> Receber alertas sobre trocas de dispositivos para ações preventivas em tempo real.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li>Detecção rápida de uso não autorizado do cartão SIM em novos dispositivos;</li>
                <li>Redução de fraudes relacionadas a sequestro de conta e engenharia social;</li>
                <li>Apoio a processos de conformidade e auditoria;</li>
                <li>Melhor adaptação de aplicações quando o usuário troca de aparelho;</li>
                <li>Geração de insights para análises operacionais e estratégicas.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                Em muitos fluxos, <strong>a troca de aparelho é um dos principais sinais de comprometimento de conta</strong>, especialmente 
                quando combinada com redefinições de senha, transações financeiras ou alterações cadastrais. Sem essa visibilidade, empresas ficam 
                dependentes apenas de credenciais ou OTPs, que podem ser explorados em ataques sofisticados. <br /> <br />

                A <strong>API Device Swap</strong> permite <strong>identificar esse evento crítico no momento em que ele ocorre</strong>, possibilitando 
                que sistemas reajam dinamicamente exigindo autenticação adicional, bloqueando ações sensíveis ou monitorando comportamentos suspeitos. 
                Isso reduz significativamente o risco de fraudes, melhora a tomada de decisão e fortalece a confiança na identidade móvel do usuário, 
                tudo de forma transparente e escalável.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="Device Swap" />
          
        </Container>
      </main>
    </>
  );
}