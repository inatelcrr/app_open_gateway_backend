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
  const title = 'SIM Swap - Open Gateway | xGMobile | Inatel'
  const description = 'Documentação da API SIM Swap do Open Gateway. Monitora e detecta alterações no cartão SIM associado a um número móvel, com notificações em tempo real. Ideal para prevenção de fraudes, proteção contra sequestro de contas, validação de transações e segurança em autenticação móvel.'
  const keywords = ['SIM Swap', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'troca de SIM', 'cartão SIM', 'prevenção de fraudes', 'sequestro de conta', 'account takeover', 'segurança', 'autenticação móvel', 'SMS OTP', 'telecomunicações', 'antifraude', 'LGPD']
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/sim-swap'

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
        "name": "SIM Swap"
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
      name: "SIM Swap API",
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
        url: 'https://inatel.br/xgmobile/opengateway/sim-swap.png',
        width: 1200,
        height: 630,
        alt: 'SIM Swap API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/sim-swap.png'],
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

export default function SimSwapPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/sim-swap" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="SIM Swap" subtitle="Verifica se um número de telefone trocou de cartão SIM" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API SIM Swap</strong> é um serviço que informa alterações no cartão SIM associado a um número móvel. Ela permite 
                identificar se houve uma troca recente de SIM, retornando a data e hora da última mudança ou uma resposta simples (sim/não) 
                para um período definido, como as últimas 24 horas. <br /> <br /> 

                Essa API pode ser utilizada em um cenário de transferência bancária, como por exemplo o PIX. No momento da transferência, a
                instituição financeira acessa o Open Gateway via <MuiLink component={Link} href="/pages/docs/ciba-flow" 
                target="_blank" underline="hover" color="primary">
                  Ciba Flow
                </MuiLink> verificando se houve troca recente de cartão SIM, e tomando a decisão com base na resposta da última troca, autorizando ou não a transferência. 
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/sim-swap.png"
                  alt="Diagrama ilustrando o processo de monitoramento de troca de SIM e notificações em tempo real através da API SIM Swap"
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
                A API SIM Swap pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">Device Swap</MuiLink>: combine a detecção de troca de SIM com a detecção de troca de dispositivo, identificando cenários de fraude em que tanto o cartão SIM quanto o aparelho foram alterados simultaneamente;</li>
                <li><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">Number Verification</MuiLink>: confirme que o número de telefone pertence ao usuário antes de verificar o histórico de troca de SIM, garantindo que a consulta está sendo feita para o titular correto da linha;</li>
                <li><MuiLink component={Link} href="/pages/docs/scam-signal" target="_blank" underline="hover" color="primary">Scam Signal</MuiLink>: além de detectar a troca de SIM, verifique se o usuário está sob influência de um golpe em andamento, reforçando a proteção em transações financeiras sensíveis;</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Prevenção a fraudes no setor bancário:</strong> Instituições financeiras podem consultar a API ao detectar 
                transações suspeitas, utilizando a informação de troca de cartão SIM, como insumo para motores de risco e tomada de decisão;</li>
                <li><strong>Detecção antecipada de fraudes:</strong> Padrões anômalos ou múltiplas notificações de troca de cartão SIM podem 
                indicar tentativas de fraude antes mesmo da ocorrência de um incidente;</li>
                <li><strong>Proteção de redefinição de senha:</strong> Serviços de e-commerce, redes sociais e plataformas digitais 
                podem validar se houve troca recente de cartão SIM, antes de permitir a redefinição de credenciais via SMS OTP;</li>
                <li><strong>Prevenção de sequestro de contas (Account Takeover):</strong> A identificação de uma troca de SIM recente 
                pode acionar camadas adicionais de autenticação ou bloqueios preventivos;</li>
                <li><strong>Validação de transações sensíveis:</strong> Reforço de segurança em operações críticas que utilizam o 
                número móvel como fator de autenticação.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Redução de fraudes:</strong> Identifica tentativas de troca não autorizada de cartão SIM. Essa uma técnica comum em 
                fraudes de sequestro de conta;</li>
                <li><strong>Camada adicional de segurança:</strong> Garante maior confiabilidade na autenticação baseada em número de telefone;</li>
                <li><strong>Integração simples com sistemas de risco:</strong> Fácil incorporação em fluxos existentes de prevenção a fraudes 
                e análise de comportamento;</li>
                <li><strong>Eficiência operacional:</strong> Diminui perdas financeiras e custos associados a incidentes de segurança;</li>
                <li><strong>Melhoria na experiência do usuário:</strong> Aumenta a confiança do cliente sem introduzir fricção excessiva nos fluxos.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                A API SIM Swap é fundamental para aplicações que precisam validar a integridade da identidade do usuário, baseada no número de telefone móvel.
                Por meio de consultas simples é possível detectar trocas suspeitas de cartão SIM e acionar medidas 
                preventivas, antes que fraudes sejam consumadas. <br /> <br />
                Esse modelo garante segurança adicional em processos críticos, conformidade regulatória e uma experiência de autenticação 
                mais confiável, protegendo tanto a empresa quanto o usuário final.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="SIM Swap" />
        </Container>
      </main>
    </>
  );
}