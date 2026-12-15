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
  const title = 'Device Roaming Status - Open Gateway | xGMobile | Inatel';
  const description = 'Documentação da API Device Roaming Status do Open Gateway. Identifica se um dispositivo móvel está em roaming e em qual país está conectado, usando dados da rede da operadora. Ideal para prevenção de fraudes, restrições territoriais de conteúdo, conformidade regulatória e publicidade geolocalizada.';
  const keywords = ['Device Roaming Status', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'roaming', 'roaming internacional', 'rede móvel', 'operadora', 'prevenção de fraudes', 'geolocalização', 'país', 'telecomunicações', 'segurança', 'conformidade regulatória', 'rede estrangeira'];
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/device-roaming-status';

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
        "name": "Device Roaming Status"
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
      name: "Device Roaming Status API",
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
        url: 'https://inatel.br/xgmobile/opengateway/device-roaming-status.png',
        width: 1200,
        height: 630,
        alt: 'Device Roaming Status API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/device-roaming-status.png'],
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

export default function DeviceRoamingStatusPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/device-roaming-status" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="Device Roaming Status" subtitle="Verifica se um dispositivo está ou não conectado na rede da operadora de registro" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API Device Roaming Status</strong> permite identificar se um dispositivo móvel está operando em <strong>roaming</strong>. 
                O status roaming pode indicar se o usuário está em um país diferente do qual se origina ou se está em um mesmo país, mas sob a 
                cobertura de uma operadora diferente da contratada por ele. <br />
                Com base em informações da rede da operadora, a API fornece visibilidade em tempo real sobre a região onde o dispositivo está, 
                sem depender de dados de GPS ou ações do usuário. <br /><br />

                Essa API pode ser utilizada em um cenário de plataforma de streaming de filmes, onde o catálogo de filmes disponíveis varia conforme 
                as restrições do país. No exemplo, um usuário italiano deseja acessar o catálogo de filmes em sua plataforma de streaming. A plataforma
                acessa o Open Gateway via <MuiLink component={Link} href="/pages/docs/ciba-flow" 
                target="_blank" underline="hover" color="primary">
                  Ciba Flow
                </MuiLink> verificando o status de roaming do dispositivo e identifica que o usuário está no Brasil, mostrando o catálogo de filmes 
                disponíveis.
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/device-roaming-status.png"
                  alt="Diagrama ilustrando o processo de verificação do status de roaming de um dispositivo móvel através da API Device Roaming Status"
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
                A API Device Roaming Status pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/device-location-verification" target="_blank" underline="hover" color="primary">Device Location Verification</MuiLink>: após identificar que o dispositivo está em roaming, valide a localização exata do usuário para garantir que ele está de fato no país indicado pela rede;</li>
                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: detecte se houve troca recente de cartão SIM antes de confiar no status de roaming, prevenindo fraudes em que um atacante utiliza um cartão SIM clonado em outro país;</li>
                <li><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">Number Verification</MuiLink>: confirme que o número de telefone pertence ao usuário antes de verificar o status de roaming, evitando consultas com linhas de terceiros;</li>
                <li><MuiLink component={Link} href="/pages/docs/most-frequent-location" target="_blank" underline="hover" color="primary">Most Frequent Location</MuiLink>: compare o status de roaming com a localização mais frequente do usuário para identificar padrões atípicos que possam indicar uso indevido da linha.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Prevenção a fraudes:</strong> Instituições financeiras podem verificar se o acesso ou a transação ocorre em um país 
                esperado, acionando alertas em casos suspeitos;</li>
                <li><strong>Restrições territoriais de conteúdo:</strong> Plataformas de streaming podem bloquear ou liberar conteúdos conforme 
                o país onde o dispositivo está conectado;</li>
                <li><strong>Publicidade geolocalizada:</strong> Anunciantes garantem que campanhas sejam exibidas apenas em regiões ou países 
                específicos;</li>
                <li><strong>Conformidade regulatória:</strong> Validação de operações de acordo com regras específicas de cada país;</li>
                <li><strong>Evite tarifas de roaming inesperadas:</strong> É possível monitorar em tempo real o status de roaming do SIM, ajudando 
                a evitar cobranças inesperadas e a controlar melhor os custos de dados durante viagens.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Status de roaming em tempo real</strong>, incluindo identificação do país;</li>
                <li><strong>Maior segurança</strong>, ao detectar acessos ou transações fora do padrão esperado;</li>
                <li><strong>Suporte a regras geográficas</strong>, sem depender de localização do dispositivo;</li>
                <li><strong>Apoio à conformidade regulatória</strong> em ambientes multinacionais;</li>
                <li><strong>Integração simples</strong>, baseada em dados confiáveis da rede móvel.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                A API Device Roaming Status oferece uma forma confiável e eficiente de <strong>validar a localização geográfica de um dispositivo móvel</strong>, 
                utilizando informações da própria rede da operadora.
                Ela ajuda empresas a <strong>reduzir fraudes, aplicar restrições territoriais e cumprir regulações</strong>, tudo isso sem impactar a 
                experiência do usuário ou exigir permissões adicionais no dispositivo.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="Device Roaming Status" />
          
        </Container>
      </main>
    </>
  );
}