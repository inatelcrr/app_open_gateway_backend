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
  const title = 'Number Verification API - Open Gateway | xGMobile | Inatel'
  const description = 'Documentação da API Number Verification do Open Gateway. Verifica o número do telefone móvel, a partir da entrada do usuário de forma silenciosa, sem fricção e sem a necessidade de códigos SMS ou outros mecanismos de confirmação.'
  const keywords = ['Number Verification', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'verificação de número', 'autenticação móvel', 'SIM', 'telefonia móvel', 'segurança', '2FA', 'autenticação']
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/number-verification'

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
        "name": "Number Verification"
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
      name: "Number Verification API",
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
        url: 'https://inatel.br/xgmobile/opengateway/number-verification.png',
        width: 1200,
        height: 630,
        alt: 'Number Verification API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/number-verification.png'],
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

export default function NumberVerificationPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/number-verification" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="Number Verification" subtitle="Verifica se um número de telefone informado pelo usuário corresponde ao que ele tem posse" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="section">

            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API Number Verification</strong> permite que aplicações confirmem <strong>a posse
                  e autenticidade de um número de telefone móvel</strong>. <br /><br />

                A verificação é realizada por meio de mecanismos nativos da rede móvel, seja pela identificação do assinante na rede da
                operadora ou pela autenticação baseada no SIM instalado no dispositivo. Dessa forma, a API garante que o número utilizado
                na aplicação corresponde efetivamente ao dispositivo do usuário, eliminando a necessidade de verificações adicionais via códigos SMS.
                <br /><br />
                Essa API pode ser utilizada em um cenário de cadastro ou login de usuário em plataformas digitais. Dessa forma, a plataforma consegue verificar o número, utilizando o Open gateway, e tomar uma decisão com base na resposta da API Number Verification, realizando o cadastro ou login do usuário em uma plataforma, caso o número de telefone informado seja corretamente verificado.
                <br /><br />
                Devido a necessidade da
                verificação do número, o aplicativo do smartphone precisa obrigatoriamente se comunicar com o Open Gateway pela rede móvel via <MuiLink
                  component={Link} href="/pages/docs/authorization-code-flow" target="_blank" underline="hover" color="primary">
                  Authorization Code Flow
                </MuiLink>. Isso permite que o Open Gateway possa verificar o número de telefone.
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/number-verification.png"
                  alt="Diagrama ilustrando o processo de verificação de número móvel através da API Number Verification"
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
                A API Number Verification pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: após verificar o número, detecte se houve troca recente de cartão SIM, prevenindo fraudes em que um atacante sequestra a linha e tenta se autenticar em nome do titular;</li>
                <li><MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">Device Swap</MuiLink>: verifique se o dispositivo associado à linha foi trocado recentemente, adicionando uma camada extra de segurança ao fluxo de autenticação após a confirmação do número;</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Onboarding de aplicativos:</strong> Substitui o uso de SMS OTP durante o cadastro em apps bancários, redes sociais,
                  carteiras digitais, mobilidade urbana e outros;</li>
                <li><strong>Login de usuários:</strong> Autenticação baseada no dispositivo, reduzindo dependência de usuário e senha;</li>
                <li><strong>Redefinição de senha:</strong> Validação segura da identidade do usuário sem envio de códigos por SMS;</li>
                <li><strong>Autenticação forte (2FA):</strong> Reforço de segurança em acessos sensíveis;</li>
                <li><strong>Vinculação de dispositivo (Device Binding):</strong> Associação confiável entre conta e dispositivo móvel;</li>
                <li><strong>Atendimento ao cliente:</strong> Validação de identidade em interações com suporte.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Autenticação simplificada e sem fricção:</strong> Elimina etapas manuais como digitação de códigos SMS;</li>
                <li><strong>Maior segurança:</strong> Reduz exposição a ataques como phishing, SIM swap e sequestro de contas;</li>
                <li><strong>Melhoria na experiência do usuário:</strong> Fluxos mais rápidos e transparentes aumentam conversão e
                  reduzem abandono;</li>
                <li><strong>Recuperação automática do número móvel:</strong> Evita erros de digitação e inconsistências cadastrais;</li>
                <li><strong>Versatilidade de uso:</strong> Aplicável a diversos setores como bancos, e-commerce, mobilidade e saúde;</li>
                <li><strong>Eficiência operacional:</strong> Diminui custos associados a SMS, suporte e incidentes de fraude.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                A API Number Verification oferece uma alternativa moderna e segura aos métodos tradicionais de verificação baseados em SMS. <br />
                Ao utilizar informações confiáveis da rede móvel e do SIM do usuário, a solução garante autenticação precisa, reduz riscos de
                fraude e melhora significativamente a jornada digital. <br /><br />

                Para empresas que buscam equilibrar segurança, experiência do usuário e eficiência operacional, a Number Verification API se
                torna um componente essencial em estratégias de autenticação e identidade digital.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="Number Verification" />

        </Container>
      </main>
    </>
  );
}