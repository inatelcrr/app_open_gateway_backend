import { Box, Container, Paper, Link as MuiLink } from "@mui/material";
import Link from "next/link";
import PublicIcon from '@mui/icons-material/Public';
import PersonIcon from '@mui/icons-material/Person';
import StarRateIcon from '@mui/icons-material/StarRate';
import QuestionMarkIcon from '@mui/icons-material/QuestionMark';
import ApiIcon from '@mui/icons-material/Api';
import ChipTitle from "@/app/ui/docs/chip-title";
import AuthFlow from "@/app/ui/docs/auth-flow";
import Course from "@/app/ui/docs/course";
import { DocSection, DocText, DocList } from "@/app/ui/docs/doc-section";
import Image from 'next/image';
import type { Metadata } from 'next';
import Head from 'next/head';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'Authorization Code Flow - Open Gateway | xGMobile | Inatel';
  const description = 'Documentação do fluxo de autorização Authorization Code Flow do Open Gateway. Implementa o padrão OAuth 2.0 e OpenID Connect (OIDC) para autenticação segura de usuários através da rede móvel, permitindo que aplicações web e mobile identifiquem assinantes de forma padronizada e em conformidade com regulamentações de proteção de dados.';
  const keywords = ['Authorization Code Flow', 'OAuth 2.0', 'OpenID Connect', 'OIDC', 'Open Gateway', 'xGMobile', 'Inatel', 'autenticação', 'autorização', 'fluxo de código', 'API', 'segurança', 'token de acesso', 'identificação de usuário', 'rede móvel', 'LGPD'];
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/authorization-code-flow';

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
        "name": "Authorization Code Flow"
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
      name: "Authorization Code Flow",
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
        url: 'https://inatel.br/xgmobile/opengateway/authentication.png',
        width: 1200,
        height: 630,
        alt: 'Authorization Code Flow | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/authentication.png'],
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

export default function AuthorizationCodeFlowPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/authorization-code-flow" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="Authorization Code Flow" subtitle="Fluxo de autorização para que aplicações de frontend acessem as APIs do Open Gateway" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <AuthFlow />
              <DocText>
                <strong>Fluxo de Autorização de Frontend</strong> <br /> <br />
                O fluxo de autorização de frontend é utilizado em uma aplicação que possui <strong>interação humana</strong>, e as funcionalidades 
                do Open Gateway são solicitadas a partir da ação do usuário final.
                Nesse modelo, o componente frontend, executado no dispositivo do usuário, inicia o processo de autorização seguindo o <strong>fluxo de 
                Authorization Code do OpenID Connect (OIDC)</strong>, garantindo identificação segura do assinante pela operadora. <br /><br />

                O diagrama a seguir ilustra um caso de operação iniciada pelo <strong>frontend</strong>, seja ele uma aplicação <strong>web ou 
                mobile</strong>. <br />
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>              
                <Image
                  src="/authorization.png"
                  alt="Diagrama ilustrando o processo de autorização de frontend através do Authorization Code Flow"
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
                Nos passos <strong>1 e 2</strong>, é gerado um <strong>ID de transação</strong>, que não está necessariamente relacionado ao fluxo <strong>
                Authorization Code Flow</strong> em si, mas que pode ser utilizado para que a aplicação de backend abra um processo em sincronia com a aplicação de frontend. Esse identificador é gerado pelo próprio sistema da aplicação 
                e tem como objetivo rastrear uma operação específica da regra de negócio, como por exemplo uma redefinição de senha em uma plataforma 
                de streaming, uma transação bancária ou qualquer outro processo interno do sistema. <br />
                No fluxo apresentado, o <strong>frontend</strong> inicia a operação solicitando ao <strong>backend</strong> a execução de uma determinada 
                ação, informando também o <strong>número de telefone do usuário</strong>. Em resposta, o backend gera e retorna um <strong>ID de transação
                </strong>, que será utilizado para correlacionar todas as etapas do processo. <br />
                De posse desse identificador, o frontend solicita ao <strong>Open Gateway</strong> um <strong>código de autorização</strong>, enviando 
                o <strong>ID da transação</strong>, o <strong>número de telefone</strong>, o <strong>escopo da operação desejada</strong> e uma <strong>
                URL de callback</strong>, que será utilizada para receber o código de autorização e dar continuidade ao fluxo da aplicação. <br />
                O <strong>Open Gateway</strong> então retorna o <strong>código de autorização</strong> ao frontend. Em seguida, o frontend encaminha ao 
                backend, definido pela URL de callback, o código de autorização, juntamente com o ID da transação. <br />
                Com base no <strong>ID de transação</strong>, o backend identifica qual operação foi originalmente solicitada pelo frontend. Em seguida, 
                utilizando o <strong>código de autorização</strong>, o backend realiza a requisição ao <strong>Open Gateway</strong> para obter um <strong>
                token de acesso</strong>. <br />
                Após o retorno do <strong>token de acesso</strong>, o backend passa a estar autorizado a consumir as APIs do <strong>Open Gateway
                </strong> correspondentes ao <strong>escopo solicitado</strong>, permitindo a execução da operação desejada com o usuário devidamente 
                identificado e com a aplicação autorizada. <br />
              </DocText>

            </DocSection>

            <DocSection icon={<ApiIcon sx={{ mr: 1, color: "#1976d2" }} />} title="APIs Compatíveis">
              <DocText>
                Muitas APIs do Open Gateway podem ser iniciadas a partir do Authorization Code Flow, como por exemplo 
                <MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary"> Number 
                Verification</MuiLink>,
                <MuiLink component={Link} href="/pages/docs/device-location-verification" target="_blank" underline="hover" color="primary"> Device 
                Location Verification</MuiLink>, entre outras. <br />
              </DocText>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li>Aplicações web ou mobile com interação direta do usuário;</li>
                <li>Soluções que dependem da identificação e verificação do usuário, através de seu número de telefone, por meio da rede móvel;</li>
                <li>Fluxos do Open Gateway iniciados a partir do navegador ou aplicativo.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Padronização</strong> entre diferentes operadoras e parceiros de canal;</li>
                <li><strong>Conformidade regulatória</strong>, atendendo exigências de proteção de dados;</li>
                <li><strong>Experiência interoperável</strong>, independentemente da operadora do usuário;</li>
                <li><strong>Flexibilidade de integração</strong>, permitindo fluxos iniciados pelo frontend web ou aplicativo móvel;</li>
                <li><strong>Verificação do número de telefone do usuário</strong> por meio da operadora, reduzindo risco de fraudes.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                O fluxo de autorização de frontend é ideal para aplicações que oferecem uma experiência interativa ao usuário final.
                Por meio de uma solicitação de autorização via <strong>o protocolo HTTP</strong>, o usuário é identificado pela operadora e um <strong>código 
                de autorização</strong> é gerado, sendo posteriormente enviado ao backend da aplicação para prosseguir com a operação definida pelo escopo inicial.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="Authorization Code Flow" />

        </Container>
      </main>
    </>
  );
}