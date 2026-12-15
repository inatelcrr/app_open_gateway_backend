import { Box, Container, Typography, Paper } from "@mui/material";
import PublicIcon from '@mui/icons-material/Public';
import PersonIcon from '@mui/icons-material/Person';
import StarRateIcon from '@mui/icons-material/StarRate';
import ChipUnderConstruction from "@/app/ui/docs/chip-under-construction";
import ChipTitlePromotion from "@/app/ui/promotion/chip-title";
import Image from 'next/image';
import type { Metadata } from 'next';
import Head from 'next/head';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'Curso de Capacitação do Open Gateway | xGMobile | Inatel'
  const description = 'Curso de Capacitação do Open Gateway. Curso de demonstração para testar as APIs do open gateway e simular cenários de uso, com o objetivo de incentivar a utilização do Open Gateway no Brasil.'
  const keywords = ['curso', 'Android', 'iOS','web', 'site', 'app', 'aplicativo', 'xGMobile', 'Inatel', 'aplicação', 'móvel', 'mobile', 'api', 'open gateway', 'internet', 'demonstração', 'telecomunicações', 'segurança', 'teste']
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/course'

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
        "name": "Curso de Capacitação do Open Gateway"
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
      name: "Curso de Capacitação do Open Gateway",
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
        url: 'https://inatel.br/xgmobile/opengateway/course.png',
        width: 1200,
        height: 630,
        alt: 'Curso de capacitação do Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/course.png'],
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

export default function CoursePage() {
    
  return (
    <>
        <Head>
            <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/course" />
        </Head>
        <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
            <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">
                
                <ChipUnderConstruction />

                <ChipTitlePromotion title="Curso de Capacitação do Open Gateway" subtitle="Desenvolva seus projetos com Open Gateway" />

                <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
                    <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                        <PublicIcon sx={{ mr: 1, color: "#1976d2" }} />
                        <Typography variant="h5" sx={{ fontWeight: 600 }}>Visão Geral</Typography>
                    </Box>
                    <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444" }}>
                        A API &ldquo;Status de Roaming do Dispositivo&rdquo; permite que desenvolvedores determinem o status de roaming de um dispositivo 
                        em uma rede móvel. Ela pode identificar se um dispositivo está em uma rede estrangeira e em qual país ele se encontra. 
                        Essa API pode ser usada para identificar fraudes, garantir a conformidade com regulamentações ou impor restrições 
                        territoriais a conteúdo de vídeo e áudio.
                    </Typography>

                    <Box sx={{ textAlign: "center", my: 4 }}>
                        <Image
                                src="/xgmobile-480.png"
                                alt="Curso"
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
                    
                    <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                        <PersonIcon sx={{ mr: 1, color: "#1976d2" }} />
                        <Typography variant="h5" sx={{ fontWeight: 600 }}>Casos de Uso</Typography>
                    </Box>
                    <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444" }}>
                        A API &ldquo;Assinaturas de Status de Acessibilidade do Dispositivo&rdquo; notifica automaticamente os desenvolvedores quando o 
                        status de acessibilidade de um dispositivo muda em uma rede móvel. Isso elimina a necessidade de os desenvolvedores 
                        consultarem continuamente o status do dispositivo. Em vez disso, eles receberão notificações quando o status de 
                        acessibilidade do dispositivo mudar (por exemplo, de &ldquo;acessível&rdquo; para &ldquo;inacessível&rdquo; ou vice-versa). A API fornecerá 
                        informações sobre conectividade de SMS e dados.
                    </Typography>
                    <Box component="ul" sx={{ pl: 3, "& li": { mb: 1, color: "#444" } }}>
                        <li><strong>Serviços de Emergência:</strong> Um aplicativo de emergência se inscreve para receber notificações de disponibilidade dos membros da equipe de resposta crítica. Se o dispositivo de um membro da equipe ficar acessível via SMS, o sistema pode disparar um alerta por SMS, garantindo que o socorrista receba a mensagem, mesmo que haja problemas de conectividade de dados.</li>
                        <li><strong>Plataformas de suporte ao cliente:</strong> Uma plataforma de suporte ao cliente se inscreve para receber notificações de disponibilidade dos dispositivos dos clientes. Se o dispositivo estiver acessível via SMS, mas não via dados, o sistema priorizará a comunicação via SMS para garantir a entrega bem-sucedida.</li>
                        <li><strong>Dispositivos IoT:</strong> Um sistema de gestão de frotas subscreve notificações de acessibilidade para dispositivos IoT em veículos. Quando o dispositivo está acessível via dados, o monitoramento em tempo real continua. Se estiver acessível apenas via SMS, o sistema ajusta a frequência de envio de dados ou alterna para métodos de comunicação que consomem menos dados.</li>
                    </Box>

                    <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                        <StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />
                        <Typography variant="h5" sx={{ fontWeight: 600 }}>Benefícios</Typography>
                    </Box>
                    <Box component="ul" sx={{ pl: 3, "& li": { mb: 1, color: "#444" } }}>
                        <li><strong>Status da conectividade em tempo real:</strong> 
                            <Box component="ul" sx={{ pl: 3, mt: 1, "& li": { mb: 0.5 } }}>
                                <li>Benefício: A API fornece notificações em tempo real quando o status de conectividade de um dispositivo muda (via SMS ou dados).</li>
                                <li>Valor: Os desenvolvedores podem ser alertados instantaneamente quando os dispositivos estão acessíveis ou não, garantindo uma comunicação precisa e oportuna sem a necessidade de verificações constantes.</li>
                            </Box>
                        </li>
                        <li><strong>Experiência do usuário aprimorada:</strong>
                            <Box component="ul" sx={{ pl: 3, mt: 1, "& li": { mb: 0.5 } }}>
                                <li>Benefício: As empresas são informadas automaticamente quando o status de acessibilidade de um dispositivo muda.</li>
                                <li>Valor: Isso permite que as empresas adaptem seus métodos de comunicação de acordo, garantindo que as mensagens sejam entregues com sucesso e aumentando a satisfação do cliente.</li>
                            </Box>
                        </li>
                    </Box>
                </Paper>
            </Container>
        </main>
    </>
  );
}