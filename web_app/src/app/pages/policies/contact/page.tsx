import { Box, Container, Typography, Paper, Link } from "@mui/material";
import ContactPageIcon from '@mui/icons-material/ContactPage';
import type { Metadata } from 'next';
import Head from 'next/head';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'Contato | xGMobile | Inatel'
  const description = 'Documentação da API SIM Swap do Open Gateway. Monitora e detecta alterações no cartão SIM associado a um número móvel, com notificações em tempo real. Ideal para prevenção de fraudes, proteção contra sequestro de contas, validação de transações e segurança em autenticação móvel.'
  const keywords = ['SIM Swap', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'troca de SIM', 'cartão SIM', 'prevenção de fraudes', 'sequestro de conta', 'account takeover', 'segurança', 'autenticação móvel', 'SMS OTP', 'telecomunicações', 'antifraude', 'LGPD']
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/policies/contact'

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
        "name": "Contato"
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
      name: "Contato",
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
        url: 'https://inatel.br/xgmobile/opengateway/contact.png',
        width: 1200,
        height: 630,
        alt: 'Contato | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/contact.png'],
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

export default function ContactPage() {

    return (
        <>
            <Head>
                <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/policies/contact" />
            </Head>
            <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
                <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

                    <Typography variant="h2" component="h1" sx={{ 
                        fontSize: { xs: "2rem", md: "3rem" },
                        fontWeight: 700,
                        mb: 2,
                        color: "#1a1a1a"
                    }}>
                        Fale Conosco
                    </Typography>

                    <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
                        <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                            <ContactPageIcon sx={{ mr: 1, color: "#1976d2" }} />
                            <Typography variant="h5" sx={{ fontWeight: 600 }}>Contato</Typography>
                        </Box>
                        <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
                            Para entrar em contato conosco, acesse a página de <Link href="https://inatel.br/xgmobile/contato" 
                            target="_blank" sx={{ textDecoration: 'none', color: '#1976d2' }}>Contato</Link> do xGMobile!
                        </Typography>
                    </Paper>
                </Container>
            </main>
        </>
    );
}