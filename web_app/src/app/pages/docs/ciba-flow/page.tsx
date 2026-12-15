import { Box, Container, Paper, Link as MuiLink } from "@mui/material";
import Link from "next/link";
import PublicIcon from '@mui/icons-material/Public';
import PersonIcon from '@mui/icons-material/Person';
import StarRateIcon from '@mui/icons-material/StarRate';
import QuestionMarkIcon from '@mui/icons-material/QuestionMark';
import ChipTitle from "@/app/ui/docs/chip-title";
import ApiIcon from '@mui/icons-material/Api';
import AuthFlow from "@/app/ui/docs/auth-flow";
import Course from "@/app/ui/docs/course";
import { DocSection, DocText, DocList } from "@/app/ui/docs/doc-section";
import Image from 'next/image';
import type { Metadata } from 'next';
import Head from 'next/head';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'CIBA Flow - Open Gateway | xGMobile | Inatel';
  const description = 'Documentação do fluxo CIBA (Client-Initiated Backchannel Authentication) do Open Gateway. Implementa autenticação backend-to-backend usando OIDC CIBA para integrações server-to-server sem interação do usuário, ideal para automações, IoT e processos assíncronos que consomem APIs do Open Gateway de forma segura e em conformidade regulatória.';
  const keywords = ['CIBA', 'Client-Initiated Backchannel Authentication', 'OIDC CIBA', 'Open Gateway', 'xGMobile', 'Inatel', 'autenticação backend', 'server-to-server', 'API', 'OAuth 2.0', 'OpenID Connect', 'automação', 'IoT', 'integração', 'segurança', 'backend flow', 'LGPD'];
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/ciba-flow';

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
        "name": "CIBA Flow"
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
      name: "CIBA Flow",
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
        url: 'https://inatel.br/xgmobile/opengateway/ciba.png',
        width: 1200,
        height: 630,
        alt: 'CIBA Flow | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/ciba.png'],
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
  
export default function CibaFlowPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/ciba-flow" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="CIBA Flow" subtitle="Fluxo de autenticação CIBA" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <AuthFlow />
              <DocText>
                <strong>Fluxo de Autorização de Backend</strong> <br /> <br />
                O fluxo de autorização de backend é utilizado quando a aplicação precisa consumir APIs do Open Gateway 
                <strong> sem interação direta do usuário final</strong>. Esse modelo é ideal para integrações server-to-server, IoT, automações 
                ou processos executados exclusivamente no backend de uma aplicação.
                A autorização segue o padrão <strong> OIDC CIBA (Client-Initiated Backchannel Authentication)</strong>, garantindo segurança, 
                rastreabilidade e conformidade regulatória. <br /> <br />

                O diagrama a seguir ilustra um caso de operação iniciada pelo <strong>backend</strong>. <br />
                Nesse fluxo, o backend inicia o processo solicitando ao <strong>Open Gateway</strong> um <strong>código de autorização
                </strong> (auth_req_id), enviando o <strong>número de telefone do usuário ou do dispositivo IoT</strong> e o <strong>escopo da operação desejada</strong>.
                <br />
                Após receber a solicitação, o <strong>Open Gateway</strong> realiza as validações necessárias e retorna um <strong>código de autorização
                </strong> (auth_req_id) único, que identifica a requisição de autorização. <br />
                De posse desse identificador, o backend realiza uma nova requisição ao <strong>Open Gateway</strong> para obter o <strong>token de acesso
                </strong>, enviando o <strong>código de autorização</strong> (auth_req_id) previamente recebido. <br />
                O <strong>Open Gateway</strong> valida então o <strong>código de autorização</strong> (auth_req_id) e verifica se o consentimento do usuário 
                foi concedido para a operação solicitada. Caso a autorização tenha sido aprovada, o Open Gateway retorna o <strong>token de acesso</strong>. 
                Com esse token, o backend passa a estar autorizado a consumir a <strong>API correspondente ao escopo solicitado</strong>, permitindo a 
                execução da operação desejada.
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/ciba.png"
                  alt="Diagrama ilustrando o processo de autorização de backend através do CIBA Flow"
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

            <DocSection icon={<ApiIcon sx={{ mr: 1, color: "#1976d2" }} />} title="APIs Compatíveis">
              <DocText>
                Muitas APIs do Open Gateway podem ser iniciadas a partir do CIBA Flow, como por exemplo 
                <MuiLink component={Link} href="/pages/docs/sms-2fa" target="_blank" underline="hover" color="primary"> SMS-2FA</MuiLink>, 
                <MuiLink component={Link} href="/pages/docs/device-location-verification" target="_blank" underline="hover" 
                color="primary"> Device Location Verification</MuiLink>, 
                <MuiLink 
                component={Link} href="/pages/docs/scam-signal" target="_blank" underline="hover" color="primary"> Scam Signal </MuiLink> 
                entre outras. <br />
              </DocText>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li>Processos backend que consomem APIs do Open Gateway automaticamente;</li>
                <li>Integrações entre sistemas sem interface humana;</li>
                <li>Validações ou verificações executadas por serviços executados na aplicação de backend;</li>
                <li>Fluxos assíncronos iniciados pelo servidor;</li>
                <li>Aplicações que não dependem de ações do usuário final ou não são iniciadas no frontend da aplicação.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Autorização sem dependência de frontend</strong>, ideal para ambientes server-side;</li>
                <li><strong>Maior controle e automação</strong> dos fluxos de integração;</li>
                <li><strong>Adoção de padrão OIDC CIBA</strong>, reconhecido e seguro;</li>
                <li><strong>Redução de complexidade</strong> em aplicações sem interface de usuário;</li>
                <li><strong>Conformidade com normas de segurança e privacidade.</strong></li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                O fluxo de autorização de backend permite que aplicações acessem APIs do Open Gateway de forma segura mesmo quando não há interação do usuário. <br />
                Ao utilizar o padrão OIDC CIBA, o processo garante que o usuário final seja corretamente identificado como assinante da operadora, mantendo altos 
                níveis de segurança, auditabilidade e aderência regulatória. <br />
              </DocText>
            </DocSection>

          </Paper>

          <Course content="CIBA Flow" />
          
        </Container>
      </main>
    </>
  );
}