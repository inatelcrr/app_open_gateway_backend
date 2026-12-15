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
  const title = 'Know Your Customer Match - Open Gateway | xGMobile | Inatel';
  const description = 'Documentação da API Know Your Customer Match (KYC Match) do Open Gateway. Valida se as informações fornecidas por um usuário correspondem aos dados verificados pela operadora móvel, sem expor dados sensíveis. Ideal para verificação de identidade, prevenção de fraudes e onboarding seguro.';
  const keywords = ['Know Your Customer', 'KYC Match', 'KYC', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'verificação de identidade', 'validação de dados', 'conformidade', 'prevenção de fraudes', 'onboarding', 'segurança', 'LGPD', 'telecomunicações', 'autenticação'];
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/know-your-customer-match';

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
        "name": "Know Your Customer Match"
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
      name: "Know Your Customer Match API",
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
        url: 'https://inatel.br/xgmobile/opengateway/kyc-match.png',
        width: 1200,
        height: 630,
        alt: 'Know Your Customer Match API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/kyc-match.png'],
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

export default function KnowYourCustomerMatchPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/know-your-customer-match" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="Know Your Customer Match" subtitle="Verifica dados do usuário com base no cadastro da operadora" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API Know Your Customer Match</strong> permite validar se as informações fornecidas por um usuário correspondem aos dados já <strong>verificados 
                e mantidos pela operadora de redes móveis (MNO).</strong> <br />
                A comparação é feita de forma segura, sem expor dados pessoais sensíveis, retornando apenas o resultado da verificação (compatível ou não). 

                Essa API pode ser utilizada em um cenário de e-commerce, no qual um usuário deseja se cadastrar como vendedor. No momento do cadastro, 
                caso o processo esteja sendo realizado por meio de um aplicativo para smartphone via rede móvel, o dispositivo acessa o Open Gateway 
                via <MuiLink component={Link} href="/pages/docs/authorization-code-flow" target="_blank" underline="hover" color="primary">
                  Authorization Code Flow
                </MuiLink> e prossegue com o processo de cadastro e validação dos documentos, conferido pela aplicação de backend. Se o Open Gateway validar os dados
                informados, a plataforma de e-commerce (backend) autoriza o cadastro e o usuário está apto a vender na plataforma.
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/kyc-match-figure-1.png"
                  alt="Diagrama ilustrando o processo de verificação de identidade através da API Know Your Customer Match via Authorization Code Flow"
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

              <DocText>
                Caso o mesmo cenário esteja sendo realizado por meio de um navegador web em 
                um computador, a plataforma de e-commerce (backend) poderia acessar o Open Gateway via <MuiLink component={Link} href="/pages/docs/ciba-flow" 
                target="_blank" underline="hover" color="primary">
                  Ciba Flow
                </MuiLink> e prosseguir com o processo de cadastro e validação dos documentos pelo backend. Se o Open Gateway validar os dados
                informados, o backend autoriza o cadastro e o usuário está apto a vender na plataforma.
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/kyc-match-figure-2.png"
                  alt="Diagrama ilustrando o processo de verificação de identidade através da API Know Your Customer Match via Ciba Flow"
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

              <DocText>
                Essa API é especialmente útil para casos onde é necessário validar dados cadastrais do usuário.
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/kyc-match-use-cases.png"
                  alt="Casos de uso da API Know Your Customer Match"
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
                A API Know Your Customer Match pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">Number Verification</MuiLink>: confirme que o número de telefone pertence ao usuário antes de validar seus dados cadastrais, garantindo que a verificação KYC está sendo feita para o titular correto da linha;</li>
                <li><MuiLink component={Link} href="/pages/docs/age-verification" target="_blank" underline="hover" color="primary">Age Verification</MuiLink>: complemente a validação de identidade com a verificação de idade do usuário, assegurando que ele atende aos requisitos etários exigidos pela plataforma durante o processo de cadastro;</li>
                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: detecte se houve troca recente de cartão SIM antes de validar os dados do usuário, prevenindo fraudes em que um atacante tenta se cadastrar utilizando uma linha recém-sequestrada;</li>
                <li><MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">Device Swap</MuiLink>: verifique se o dispositivo associado à linha foi trocado recentemente, adicionando uma camada extra de segurança ao processo de validação de identidade antes de autorizar operações sensíveis.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Verificação de identidade de usuários</strong> em processos de cadastro e recertificação periódica;</li>
                <li><strong>Conformidade regulatória (KYC)</strong> em setores como bancos, fintechs e serviços financeiros;</li>
                <li><strong>Validação de contas</strong> durante criação ou atualização de perfis;</li>
                <li><strong>Prevenção a fraudes</strong>, identificando inconsistências nos dados informados;</li>
                <li><strong>E-commerce</strong>, garantindo maior segurança em transações e cadastros de clientes.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Validação confiável sem fricção para o usuário</strong>, dispensando processos invasivos;</li>
                <li><strong>Redução de fraudes</strong>, incluindo uso de identidades sintéticas ou inconsistentes;</li>
                <li><strong>Melhoria na taxa de conversão</strong> e qualidade do onboarding;</li>
                <li><strong>Menos erros de cadastro</strong>, ao usar dados previamente verificados pela MNO;</li>
                <li><strong>Eficiência operacional e redução de custos</strong> para empresas que consomem a API.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                A API Know Your Customer Match é ideal para empresas que precisam <strong>confirmar a veracidade de dados de 
                usuários</strong> sem comprometer a experiência digital. <br />
                Ao utilizar informações já validadas pelas operadoras móveis, a solução entrega <strong>mais segurança, melhor conformidade 
                regulatória e maior eficiência operacional</strong>, tudo isso sem a necessidade de coletar ou expor dados pessoais sensíveis.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="Know Your Customer Match" />
          
        </Container>
      </main>
    </>
  );
}