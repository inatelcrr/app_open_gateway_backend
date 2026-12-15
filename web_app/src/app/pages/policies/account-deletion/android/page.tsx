import { Box, Container, Typography, Paper, Link } from "@mui/material";
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import type { Metadata } from 'next';
import Head from 'next/head';
import Image from 'next/image';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'Exclusão de Conta no Android | xGMobile | Inatel'
  const description = 'Instruções para exclusão de conta no aplicativo Android do Open Gateway xGMobile. Saiba como excluir completamente sua conta e todos os dados associados pelo aplicativo Android.'
  const keywords = ['Exclusão de Conta', 'Android', 'Open Gateway', 'xGMobile', 'Inatel', 'deletar conta', 'privacidade', 'LGPD', 'proteção de dados', 'aplicativo Android']
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/policies/account-deletion/android'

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
        "name": "Exclusão de Conta no Android"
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
      name: "Exclusão de Conta no Android",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Android"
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
        url: 'https://inatel.br/xgmobile/opengateway/account-deletion.png',
        width: 1200,
        height: 630,
        alt: 'Exclusão de Conta no Android | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/account-deletion.png'],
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

export default function AccountDeletionAndroidPage() {

    return (
        <>
            <Head>
                <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/policies/account-deletion/android" />
            </Head>
            <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
                <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

                    <Typography variant="h2" component="h1" sx={{ 
                        fontSize: { xs: "2rem", md: "3rem" },
                        fontWeight: 700,
                        mb: 2,
                        color: "#1a1a1a"
                    }}>
                        Instruções para Exclusão de Conta no Android
                    </Typography>

                    <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
                        <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                            <PersonRemoveIcon sx={{ mr: 1, color: "#1976d2" }} />
                            <Typography variant="h5" sx={{ fontWeight: 600 }}>Exclusão de Conta pelo Aplicativo Android</Typography>
                        </Box>
                        <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
                            No aplicativo Android é possível excluir sua conta completamente junto com todos os seus dados. Para isso, é necessário
                            realizar o login com o usuário que deseja excluir e, em seguida, acessar a página de <strong>Perfil</strong>.
                        </Typography>
                        <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
                            Na página de perfil, você encontrará a opção <strong>EXCLUIR CONTA</strong>, na qual serão excluídos
                            todos os seus dados cadastrais e logs de operação na plataforma Open Gateway do xGMobile.
                        </Typography>
                        <Typography sx={{ mb: 3, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
                            Outra opção é <strong>CANCELAR INSCRIÇÃO NA CAMPANHA</strong>, na qual, após confirmar seu número em uma nova página, você
                            será descadastrado da campanha publicitária do xGMobile e não receberá mais as novidades. Esta opção mantém sua conta ativa.
                        </Typography>

                        <Box sx={{ 
                          maxWidth: { xs: '100%', md: 400 }, 
                          borderRadius: 3,
                          overflow: 'hidden',
                          boxShadow: 8,
                          mb: 3,
                          mx: 'auto'
                        }}>
                          <Image
                            src="/android_delete_account_01.png"
                            alt="Tela de perfil no aplicativo Android com opção de exclusão de conta"
                            width={824}
                            height={2340}
                            style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'contain' }}
                          />
                        </Box>

                        <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
                            Ao clicar em <strong>EXCLUIR CONTA</strong>, uma confirmação será solicitada. Após confirmar, sua conta e todos os dados
                            associados serão permanentemente removidos da plataforma.
                        </Typography>

                        <Box sx={{ 
                          maxWidth: { xs: '100%', md: 400 }, 
                          borderRadius: 3,
                          overflow: 'hidden',
                          boxShadow: 8,
                          mb: 3,
                          mx: 'auto'
                        }}>
                          <Image
                            src="/android_delete_account_02.png"
                            alt="Tela de confirmação de exclusão de conta no aplicativo Android"
                            width={824}
                            height={2340}
                            style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'contain' }}
                          />
                        </Box>
                    </Paper>

                    <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0", backgroundColor: "#f5f5f5" }} component="aside">
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                            Não possui ou não deseja instalar o aplicativo?
                        </Typography>
                        <Typography sx={{ lineHeight: 1.8, color: "#444", textAlign: 'justify' }}>
                            Caso você não possua ou não queira instalar o aplicativo Android, também é possível excluir sua conta
                            diretamente pela plataforma web. Acesse as{' '}
                            <Link href="/pages/policies/account-deletion" sx={{ textDecoration: 'none', color: '#1976d2', fontWeight: 500 }}>
                                instruções de exclusão de conta pela web
                            </Link>{' '}
                            para mais detalhes.
                        </Typography>
                    </Paper>
                </Container>
            </main>
        </>
    );
}
