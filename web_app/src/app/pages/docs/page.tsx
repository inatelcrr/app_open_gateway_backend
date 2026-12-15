import { Box, Container, Paper, Link as MuiLink } from "@mui/material";
import Link from "next/link";
import CloudIcon from '@mui/icons-material/Cloud';
import ChipTitle from "@/app/ui/docs/chip-title";
import { DocSection, DocText, DocList } from "@/app/ui/docs/doc-section";
import Image from 'next/image';
import type { Metadata } from 'next';
import Head from 'next/head';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'Documentação - Open Gateway | xGMobile | Inatel';
  const description = 'Documentação das APIs do Open Gateway';
  const keywords = ['Open Gateway', 'xGMobile', 'Inatel', 'API', 'conformidade', 'prevenção de fraudes', 'onboarding', 'segurança', 'LGPD', 'telecomunicações', 'autorização', 'aplicações móveis', 'mobile'];
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/';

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
        "name": "Documentação do Open Gateway"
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
      name: "Documentação do Open Gateway",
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
        url: 'https://inatel.br/xgmobile/opengateway/doc-open-gateway.png',
        width: 1200,
        height: 630,
        alt: 'Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/doc-open-gateway.png'],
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
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="APIs do Open Gateway" subtitle="Documentação" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocText>
              O <strong>Open Gateway</strong> é uma iniciativa global da GSMA que padroniza o acesso a capacidades das redes de telecomunicações 
              por meio de <strong>APIs abertas</strong>. A proposta é permitir que desenvolvedores e empresas integrem, de forma simples e segura, 
              funcionalidades da rede das operadoras, como verificação de número, localização, identidade e segurança, diretamente em suas aplicações 
              e serviços digitais. <br /> <br />

              Por meio dessas APIs, aplicações podem utilizar dados e capacidades da infraestrutura das operadoras sem precisar integrar individualmente 
              com cada rede, promovendo interoperabilidade, inovação e novos serviços digitais em diferentes setores, como fintechs, e-commerce, mobilidade 
              e segurança digital. <br />
            </DocText>

            <Box sx={{ textAlign: "center", my: 4 }}>
              <Image
                src="/doc-open-gateway.png"
                alt="Documentação do Open Gateway"
                width={600}
                height={600}
                priority
                style={{
                  width: '100%',
                  maxWidth: '600px',
                  height: 'auto',
                  borderRadius: '8px'
                }}
              />
            </Box>
            
            <DocText>
              O Open Gateway traz as seguintes funcionalidades das operadoras aos desenvolvedores de software:
            </DocText>

            <DocSection icon={<CloudIcon sx={{ mr: 1, color: "#1976d2" }} />} title="APIs">
              <DocList>
                <li><strong><MuiLink component={Link} href="/pages/docs/authorization-code-flow" target="_blank" underline="hover" color="primary">
                  Authorization Code Flow
                </MuiLink></strong>: Fluxo de autorização para que aplicações de frontend acessem as APIs do Open Gateway;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/ciba-flow" target="_blank" underline="hover" color="primary">
                  Ciba Flow
                </MuiLink></strong>: Fluxo de autorização para que aplicações de frontend acessem as APIs do Open Gateway;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/age-verification" target="_blank" underline="hover" color="primary">
                  Age Verification
                </MuiLink></strong>: Verifica a idade de um usuário pelos dados cadastrados na operadora;</li>

                {/* TODO: when this API becomes stable, enable this link again */}
                {/* <li><strong><MuiLink component={Link} href="/pages/docs/device-connectivity-status" target="_blank" underline="hover" color="primary">
                  Device Connectivity Status
                </MuiLink></strong>: Verifica a conectividade e disponibilidade de dispositivos que estão conectados a uma rede móvel;</li> */}

                <li><strong><MuiLink component={Link} href="/pages/docs/device-location-verification" target="_blank" underline="hover" color="primary">
                  Device Location Verification
                </MuiLink></strong>: Verifica se um dispositivo móvel está localizado dentro de uma área geográfica;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/device-roaming-status" target="_blank" underline="hover" color="primary">
                  Device Roaming Status
                </MuiLink></strong>: Verifica se um dispositivo móvel está localizado em outro país ou sob cobertura de rede de outra operadora;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">
                  Device Swap
                </MuiLink></strong>: Verifica se houve troca recente de um dado número de telefone para um outro dispositivo móvel, por exemplo com a troca do cartão SIM;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/know-your-customer-match" target="_blank" underline="hover" color="primary">
                  Know Your Customer Match
                </MuiLink></strong>: Verifica a veracidade de dados informados pelo usuário em comparação aos dados cadastrados previamente na operadora;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/most-frequent-location" target="_blank" underline="hover" color="primary">
                  Most Frequent Location
                </MuiLink></strong>: Verifica a frequência da presença de um dispositivo em uma determinada localidade ou CEP.</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">
                  Number Verification
                </MuiLink></strong>: Verifica se o número de telefone informado pelo usuário corresponde com o que está acessando a rede de dados da operadora;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/scam-signal" target="_blank" underline="hover" color="primary">
                  Scam Signal
                </MuiLink></strong>: Verifica se o usuário está sob risco de golpe, verificando se ele está em uma chamada telefônica;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">
                  SIM Swap
                </MuiLink></strong>: Verifica se houve troca recente de cartão SIM para um dado número de telefone;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/sms-2fa" target="_blank" underline="hover" color="primary">
                  SMS 2FA
                </MuiLink></strong>: Envia código OTP por SMS e pode ser utilizada para verificar a posse e existência de um número de telefone;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/telco-index" target="_blank" underline="hover" color="primary">
                  Telco Index
                </MuiLink></strong>: Fornece score financeiro baseado em dados cadastrais da operadora, para possíveis análises de crédito;</li>

                <li><strong><MuiLink component={Link} href="/pages/docs/tenure" target="_blank" underline="hover" color="primary">
                  Tenure
                </MuiLink></strong>: Verifica o tempo de utilização de uma linha telefônica associada a um usuário.</li>

              </DocList>
            </DocSection>
          </Paper>
        </Container>
      </main>
    </>
  );
}