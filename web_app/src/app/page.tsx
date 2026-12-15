import { Box, Container, Typography, Button, Link as MuiLink } from "@mui/material";
import Image from 'next/image';
import DemoQRCode from './ui/shared/demo-qr-code';
import Link from 'next/link';
import type { Metadata } from 'next';
import Head from 'next/head';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'Home | xGMobile | Inatel'
  const description = 'Documentação da API SIM Swap do Open Gateway. Monitora e detecta alterações no cartão SIM associado a um número móvel, com notificações em tempo real. Ideal para prevenção de fraudes, proteção contra sequestro de contas, validação de transações e segurança em autenticação móvel.'
  const keywords = ['SIM Swap', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'troca de SIM', 'cartão SIM', 'prevenção de fraudes', 'sequestro de conta', 'account takeover', 'segurança', 'autenticação móvel', 'SMS OTP', 'telecomunicações', 'antifraude', 'LGPD']
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway'

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://inatel.br/xgmobile/opengateway"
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
      name: "Home",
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
        url: 'https://inatel.br/xgmobile/opengateway/xgmobile-480.png',
        width: 1200,
        height: 630,
        alt: 'Home | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/xgmobile-480.png'],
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

export default function Home() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway" />
      </Head>
      <main>
        <Box sx={{
          position: 'relative',
          width: '100%',
          height: { xs: 'auto', md: '80vh' },
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'stretch', md: 'center' },
        }}>
          <Box sx={{
            position: 'relative',
            width: '100%',
            height: { xs: '60vh', md: '80vh' },
          }}>
            <Box sx={{ display: { xs: 'block', md: 'none' }, position: 'relative', width: '100%', height: '100%' }}>
              <Image
                src="/xgmobile-480.png"
                alt="xGMobile Inatel"
                fill
                style={{ objectFit: 'cover' }}
                sizes="(max-width: 899px) 100vw, 0vw"
                priority
              />
            </Box>
            <Box sx={{ display: { xs: 'none', md: 'block' }, position: 'relative', width: '100%', height: '100%' }}>
              <Image
                src="/xgmobile-1920.png"
                alt="xGMobile Inatel"
                fill
                style={{ objectFit: 'cover' }}
                sizes="(min-width: 900px) 100vw, 0vw"
                priority
              />
            </Box>
          </Box>

          <Box sx={{
            position: { xs: 'relative', md: 'absolute' },
            right: { xs: 'auto', md: 50 },
            top: { xs: 'auto', md: '50%' },
            transform: { xs: 'none', md: 'translateY(-50%)' },
            zIndex: 2,
            width: { xs: '100%', md: 'auto' },
            p: { xs: 3, md: 0 }
          }}>
            <Box sx={{
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
              borderRadius: 3,
              p: 4,
              maxWidth: 500,
              boxShadow: 10,
              mx: { xs: 'auto', md: 0 }
            }}>
              <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                Open Gateway do xGMobile
              </Typography>
              <Typography variant="h6" sx={{ mb: 4, color: 'text.primary', lineHeight: 1.6 }}>
                Promovendo a segurança na telefonia móvel no Brasil
              </Typography>
              <Button
                component={Link}
                href="https://inatel.br/xgmobile/"
                target="_blank"
                variant="contained"
                size="large"
                sx={{
                  px: 4,
                  py: 1.5,
                  fontSize: '1.1rem',
                  borderRadius: 2,
                  mr: 2,
                  mb: 2,
                  textTransform: 'none'
                }}
              >
                Centro xGMobile
              </Button>
              <DemoQRCode />
              <Button
                component={Link}
                href="/pages/docs/"
                target="_blank"
                variant="outlined"
                size="large"
                sx={{
                  px: 4,
                  py: 1.5,
                  fontSize: '1.1rem',
                  borderRadius: 2,
                  mr: 2,
                  mb: 2,
                  mt: 2,
                  textTransform: 'none'
                }}
              >
                Documentação do Projeto
              </Button>
            </Box>
          </Box>
        </Box>

        <Box sx={{ py: 8 }} component="article">
          <Container maxWidth="lg">
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 6, flexDirection: { xs: 'column-reverse', md: 'row' } }}>
              <Box sx={{
                maxWidth: { xs: '100%', md: 400 },
                borderRadius: 3,
                overflow: 'hidden',
                boxShadow: 8
              }}>
                <Image
                  src="/open-gateway.png"
                  alt="Open Gateway"
                  width={800}
                  height={800}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h3" component="h2" gutterBottom color="primary.main" sx={{ mb: 4 }}>
                  Open Gateway
                </Typography>
                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  O <strong>Open Gateway</strong> é uma iniciativa global da GSMA que padroniza o acesso a capacidades das redes de telecomunicações
                  por meio de <strong>APIs abertas</strong>. A proposta é permitir que desenvolvedores e empresas integrem, de forma simples e segura,
                  funcionalidades da rede das operadoras, como verificação de número, localização, identidade e segurança, diretamente em suas aplicações
                  e serviços digitais.
                </Typography>
                <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.8 }}>
                  No Brasil, até o momento, as operadoras VIVO, TIM e CLARO oferecem implementações do <MuiLink component={Link} href="/pages/docs" target="_blank" underline="hover" color="primary">
                    Open Gateway
                  </MuiLink> que podem ser contratadas por empresas.
                </Typography>
              </Box>
            </Box>
          </Container>
        </Box>

        <Box sx={{ py: 8, backgroundColor: 'grey.50' }} component="article">
          <Container maxWidth="lg">
            <Box sx={{ display: 'block', alignItems: 'center', gap: 6, flexDirection: { xs: 'column', md: 'row' } }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h3" component="h2" gutterBottom color="primary.main" sx={{ mb: 4 }}>
                  Sobre o Projeto
                </Typography>
                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  O projeto Open Gateway do xGMobile tem por objetivo incentivar o uso da plataforma Open Gateway no Brasil
                  disponibilizada pelas principais operadoras de telecomunicações, como a VIVO, TIM e CLARO.
                </Typography>
                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  Esse projeto traz consigo uma forma de autenticação de usuário, chamada de <Box component="span" sx={{ fontStyle: 'italic' }}> <strong>cross-device sign in</strong></Box>,
                  utilizando o número de telefone, cartão SIM e dispositivo móvel do usuário como &ldquo;chave digital única e segura&rdquo; para identificar o usuário. Isso é possível utilizando
                  as APIs do Open Gateway para validação de número, cartão SIM e dispositivo móvel.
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
                    src="/cross-device-sign-in.png"
                    alt="Open Gateway"
                    width={800}
                    height={800}
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                  />
                </Box>

                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  Após a autenticação, o usuário pode preencher um formulário de cadastro com seus dados pessoais, simulando um cadastro real,
                  mas com o diferencial de checar a veracidade das informações através da operadora de telefonia móvel onde o usuário possui cadastro.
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
                    src="/user-sign-up.png"
                    alt="Open Gateway"
                    width={800}
                    height={800}
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                  />
                </Box>

                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  Existe uma aba para simulação de transferência bancária por PIX, empregando a utilização do Open Gateway em um cenário para evitar
                  fraudes financeiras. Nenhuma transferência real é de fato efetuada.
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
                    src="/pix-transaction.png"
                    alt="Open Gateway"
                    width={800}
                    height={800}
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                  />
                </Box>

                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  Todas as operações podem ser acompanhadas em uma página específica de logs de operação que também traz os custos do Open Gateway,
                  ideal para auxiliar na etapa de custeio e planejamento de um projeto de software para o mercado.
                </Typography>

                {/* //TODO: add them when available */}
                {/* <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  Nesse projeto, existe também a possibilidade de baixar aplicativos da Play Store e App Store, atendendo usuários Android e iOS e 
                  possibilitando uma versão do projeto Open Gateway do xGMobile por um aplicativo instalado ou simplesmente por meio de um web site 
                  demonstrando a não necessidade de instalação.
                </Typography> */}

                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  O projeto conta ainda com uma demonstração pública pensada para facilitar o primeiro contato com a solução. Nessa modalidade,
                  não é necessário realizar um cadastro completo: basta informar um número de telefone para iniciar o fluxo de autenticação e
                  experimentar, na prática, algumas das validações oferecidas pelo Open Gateway. Essa abordagem permite que qualquer pessoa
                  explore rapidamente as principais funcionalidades da plataforma, entendendo como ocorrem as verificações de identidade e
                  segurança de forma simples, rápida e sem barreiras de entrada.
                </Typography>

                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  A solução baseada em Open Gateway apresentada e exemplificada nesse projeto pode ser utilizada tanto via navegadores de computadores, quanto por
                  dispositivos móveis como Android e iOS, demonstrando flexibilidade de uso e eliminando a obrigatoriedade de
                  instalação para acesso às funcionalidades principais.
                </Typography>

                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  Esse projeto pertence ao Centro de Competência xGMobile, resultado da parceria entre EMBRAPII e Inatel, que visa promover o avanço
                  tecnológico das telecomunicações no Brasil, desenvolvendo e integrando as mais recentes inovações em redes móveis 5G e 6G.
                </Typography>
              </Box>

              <Box sx={{ display: { xs: 'block', md: 'none' }, width: '100%', height: 'auto', borderRadius: 3, boxShadow: 8, overflow: 'hidden' }}>
                <Image
                  src="/open_gateway_project_mobile.png"
                  alt="xGMobile Inatel mobile"
                  width={800}
                  height={800}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </Box>
              <Box sx={{ display: { xs: 'none', md: 'block' }, width: '100%', height: 'auto', borderRadius: 3, boxShadow: 8, overflow: 'hidden' }}>
                <Image
                  src="/open_gateway_project_desktop.png"
                  alt="xGMobile Inatel desktop"
                  width={1700}
                  height={800}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </Box>

            </Box>
          </Container>
        </Box>

        <Box sx={{ py: 8, backgroundColor: 'grey.50' }} component="article">
          <Container maxWidth="lg">
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 6, flexDirection: { xs: 'column', md: 'row' } }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h3" component="h2" gutterBottom color="primary.main" sx={{ mb: 4 }}>
                  Aplicações Móveis
                </Typography>
                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify' }}>
                  As APIs do Open Gateway podem ser amplamente exploradas por dispositivos móveis, uma vez que seu foco é em redes móveis. É possível realizar
                  diversas validações para determinado número de telefone:
                </Typography>
                <Typography variant="body1" sx={{ mb: 3, color: 'text.secondary', lineHeight: 1.8 }}>
                  <MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">
                    <strong>SIM Swap:</strong>
                  </MuiLink> Verifica se houve troca recente do cartão SIM para um mesmo número.
                </Typography>
                <Typography variant="body1" sx={{ mb: 3, color: 'text.secondary', lineHeight: 1.8 }}>
                  <MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">
                    <strong>Device Swap:</strong>
                  </MuiLink> Verifica se houve troca recente do dispositivo para o mesmo cartão SIM.
                </Typography>
                <Typography variant="body1" sx={{ mb: 3, color: 'text.secondary', lineHeight: 1.8 }}>
                  <MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">
                    <strong>Number Verification:</strong>
                  </MuiLink> Oferece verificação do número de celular do usuário, ideal para login sem senha (autenticação sem fricção).
                </Typography>
                <Typography variant="body1" sx={{ mb: 3, color: 'text.secondary', lineHeight: 1.8 }}>
                  <MuiLink component={Link} href="/pages/docs/know-your-customer-match" target="_blank" underline="hover" color="primary">
                    <strong>Know Your Customer (KYC):</strong>
                  </MuiLink> API para validação de informações do cliente em relação aos dados da operadora, sendo importante no combate a fraudes.
                </Typography>
                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8 }}>
                  Para consultar outros recursos de APIs do Open Gateway, verifique a seguinte página de <MuiLink component={Link} href="/pages/docs"
                    target="_blank" underline="hover" color="primary">
                    documentação
                  </MuiLink>.
                </Typography>
              </Box>
              <Box sx={{
                maxWidth: { xs: '100%', md: 400 },
                borderRadius: 3,
                overflow: 'hidden',
                boxShadow: 8
              }}>
                <Image
                  src="/mobile.png"
                  alt="Smartphone Applications"
                  width={800}
                  height={800}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </Box>
            </Box>
          </Container>
        </Box>

        {/* //TODO: add them when the QoD becomes available */}
        {/* <Box sx={{ py: 8 }} component="article">
          <Container maxWidth="lg">
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 6, flexDirection: { xs: 'column-reverse', md: 'row' } }}>
              <Box sx={{ 
                maxWidth: { xs: '100%', md: 400 }, 
                display: 'inline-block',
                borderRadius: 3,
                overflow: 'hidden',
                boxShadow: 8
              }}>
                <Image
                  src="/robots.png"
                  alt="Unitree Robot"
                  width={800}
                  height={800}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h3" component="h2" gutterBottom color="primary.main" sx={{ mb: 4 }}>
                  Aplicações em Robótica e IoT
                </Typography>
                <Typography variant="h6" sx={{ mb: 4, color: 'text.secondary', lineHeight: 1.8, textAlign: 'justify'}}>
                  As APIs do Open Gateway podem contribuir para aplicações envolvendo robótica e IoT (Internet of Things). 
                  Com o avanço das redes 5G e 6G, o Open Gateway se faz cada vez mais necessário para realizar verificações e controle 
                  de maneira remota. 
                  <br /> <br />
                  Como alguns benefícios, temos:
                </Typography>
                <Typography variant="body1" sx={{ mb: 3, color: 'text.secondary', lineHeight: 1.8 }}>
                  <MuiLink component={Link} href="/pages/docs/device-location-verification" target="_blank" underline="hover" color="primary">
                    <strong>Device Location Verification:</strong>
                  </MuiLink> Verificar se um robô/dispositivo está na localização esperada antes de executar comandos críticos.
                </Typography>
                <Typography variant="body1" sx={{ mb: 3, color: 'text.secondary', lineHeight: 1.8 }}>
                  <MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">
                    <strong>Number Verification:</strong>
                  </MuiLink> Autenticar o operador que está enviando comandos remotos.
                </Typography>
                <Typography variant="body1" sx={{ mb: 3, color: 'text.secondary', lineHeight: 1.8 }}>
                  <MuiLink component={Link} href="/pages/docs/device-roaming-status" target="_blank" underline="hover" color="primary">
                    <strong>Device Roaming Status:</strong>
                  </MuiLink> Detectar se um robô/dispositivo saiu da área de cobertura esperada.
                </Typography>
              </Box>
            </Box>
          </Container>
        </Box> */}
      </main>
    </>
  );
}
