import { Box, Container, Typography, Paper, Link } from "@mui/material";
import InfoIcon from '@mui/icons-material/Info';
import type { Metadata } from 'next';
import Head from 'next/head';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'Sobre | xGMobile | Inatel'
  const description = 'Documentação da API SIM Swap do Open Gateway. Monitora e detecta alterações no cartão SIM associado a um número móvel, com notificações em tempo real. Ideal para prevenção de fraudes, proteção contra sequestro de contas, validação de transações e segurança em autenticação móvel.'
  const keywords = ['SIM Swap', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'troca de SIM', 'cartão SIM', 'prevenção de fraudes', 'sequestro de conta', 'account takeover', 'segurança', 'autenticação móvel', 'SMS OTP', 'telecomunicações', 'antifraude', 'LGPD']
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/policies/about'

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
        "name": "Policies",
        "item": "https://inatel.br/xgmobile/opengateway/pages/policies"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": "Sobre"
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
      name: "Sobre",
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
        url: 'https://inatel.br/xgmobile/opengateway/about.png',
        width: 1200,
        height: 630,
        alt: 'Sobre | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/about.png'],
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

export default function AboutPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/policies/about" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <Typography variant="h2" component="h1" sx={{
            fontSize: { xs: "2rem", md: "3rem" },
            fontWeight: 700,
            mb: 2,
            color: "#1a1a1a"
          }}>
            Sobre
          </Typography>

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
              <InfoIcon sx={{ mr: 1, color: "#1976d2" }} />
              <Typography variant="h5" sx={{ fontWeight: 600 }}>Sobre o Projeto</Typography>
            </Box>
            <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
              O projeto Open Gateway do xGMobile tem por objetivo incentivar o uso da plataforma Open Gateway no Brasil
              disponibilizada pelas principais operadoras de telecomunicações, como a VIVO, TIM e CLARO.
            </Typography>

            <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
              Esse projeto traz consigo uma forma de autenticação de usuário, chamada de <Box component="span" sx={{ fontStyle: 'italic' }}> <strong>cross-device sign in</strong></Box>,
              utilizando o número de telefone, cartão SIM e dispositivo móvel do usuário como &ldquo;chave digital única e segura&rdquo; para identificar o usuário. Isso é possível utilizando
              as APIs do Open Gateway para validação de número, cartão SIM e dispositivo móvel.
            </Typography>

            <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
              Após a autenticação, o usuário pode realizar um cadastro preenchendo dados pessoais em um formulário que simula um
              cenário real de mercado. O diferencial está na verificação dessas informações junto à operadora, garantindo maior
              confiabilidade e integridade dos dados fornecidos.
            </Typography>

            <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
              A aplicação também inclui uma simulação de transferência bancária via PIX, demonstrando como o uso do Open Gateway
              pode reforçar a segurança em operações financeiras. Esse fluxo foi projetado exclusivamente para fins demonstrativos,
              nenhuma transação real é realizada, mas evidencia como a tecnologia pode ser aplicada na prevenção de fraudes.
            </Typography>

            <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
              O projeto conta ainda com uma demonstração pública pensada para facilitar o primeiro contato com a solução. Nessa modalidade,
              não é necessário realizar um cadastro completo: basta informar um número de telefone para iniciar o fluxo de autenticação e
              experimentar, na prática, algumas das validações oferecidas pelo Open Gateway. Essa abordagem permite que qualquer pessoa
              explore rapidamente as principais funcionalidades da plataforma, entendendo como ocorrem as verificações de identidade e
              segurança de forma simples, rápida e sem barreiras de entrada.
            </Typography>

            <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
              Outro ponto importante do projeto é a transparência operacional: todas as interações podem ser acompanhadas em uma página
              dedicada de logs, que detalha cada etapa executada e apresenta estimativas de custos associados ao uso do Open Gateway. Isso
              é especialmente útil para análise de viabilidade e planejamento financeiro em projetos reais.
            </Typography>

            <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
              A solução baseada em Open Gateway apresentada e exemplificada nesse projeto pode ser utilizada tanto via navegadores de computadores, quanto por
              dispositivos móveis como Android e iOS, demonstrando flexibilidade de uso e eliminando a obrigatoriedade de
              instalação para acesso às funcionalidades principais.
            </Typography>

            <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
              Esse projeto pertence ao Centro de Competência xGMobile, resultado da parceria entre EMBRAPII e Inatel, que visa promover o avanço
              tecnológico das telecomunicações no Brasil, desenvolvendo e integrando as mais recentes inovações em redes móveis 5G e 6G.
            </Typography>

            <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
              Para mais informações sobre a plataforma Open Gateway, acesse a página <Link href="/" target="_blank" sx={{ textDecoration: 'none', color: '#1976d2' }}>Home</Link>.
            </Typography>
          </Paper>
        </Container>
      </main>
    </>
  );
}