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
  const title = 'One Time Password SMS - 2FA - Open Gateway | xGMobile | Inatel'
  const description = 'Documentação da API One Time Password SMS (OTP SMS) do Open Gateway. Envia e valida códigos temporários de uso único via SMS para autenticação de dois fatores (2FA). Ideal para verificação de número de telefone, segurança em login, transações bancárias e recuperação de senha.'
  const keywords = ['OTP SMS', '2FA', 'One Time Password', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'autenticação de dois fatores', 'SMS', 'código de verificação', 'segurança', 'autenticação móvel', 'verificação de número', 'telecomunicações', 'MFA', 'LGPD']
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/sms-2fa'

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
        "name": "One Time Password SMS - 2FA"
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
      name: "One Time Password SMS - 2FA API",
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
        url: 'https://inatel.br/xgmobile/opengateway/sms-2fa.png',
        width: 1200,
        height: 630,
        alt: 'One Time Password SMS - 2FA API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/sms-2fa.png'],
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

export default function Sms2faPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/sms-2fa" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="One Time Password SMS - 2FA" subtitle="Verifica se um número de telefone está em posse do usuário, utilizando código OTP" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API One Time Password SMS</strong> permite o envio e a validação de <strong>códigos temporários de uso único 
                (OTP)</strong> via SMS, com o objetivo de comprovar a posse de um número de telefone móvel.
                <br />
                O processo garante que o usuário tenha acesso ao dispositivo associado ao número informado, oferecendo uma forma 
                simples de autenticação adicional. <br /><br />

                A verificação ocorre em 3 passos: geração do código, envio ao usuário e validação posterior pelo sistema da operadora. 
                <br /> <br />

                A utilização de envios de código OTP via SMS é comumente utilizado em diversas plataformas. Para o exemplo do cenário abaixo, 
                foi considerado um caso de clone de cartão SIM ou roubo de smartphone, onde se faz necessário a utilização das APIs 
                <MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary"> SIM Swap
                </MuiLink> e <MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">Device Swap
                </MuiLink>. <br />
                Nesse exemplo o usuário deseja redefinir a senha de uma de suas redes sociais. No momento da requisição, a plataforma da rede social acessa 
                o Open Gateway via <MuiLink component={Link} href="/pages/docs/ciba-flow" target="_blank" underline="hover" color="primary"> Ciba 
                Flow </MuiLink> e verifica se houve troca recente de cartão SIM ou de dispositivo por meio das APIs <MuiLink component={Link} 
                href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary"> SIM Swap </MuiLink> e <MuiLink component={Link} 
                href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">Device Swap </MuiLink>. Caso não haja nenhuma troca 
                recente, a plataforma solicita ao Open Gateway para enviar um código OTP via SMS ao usuário. O Usuário insere o código no aplicativo e 
                a plataforma envia o código ao Open Gateway, se o código for válido, o usuário pode redefinir sua senha.
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/sms-2fa.png"
                  alt="Diagrama ilustrando o processo de redefinição de senha usando o OTP via SMS, mostrando a interação entre o usuário, a aplicação e a operadora de telefonia."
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

              <DocText>
                Outros possíveis casos de uso para a API OTP SMS e que podem envolver outras APIs do Open Gateway conforme a necessidade:
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/sms-2fa-use-cases.png"
                  alt="Casos de uso envolvendo a API SMS-2FA"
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
            </DocSection>

            <DocSection icon={<ApiIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Utilização com outras APIs">
              <DocText>
                A API One Time Password SMS pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: antes de enviar o código OTP, verifique se houve troca recente de cartão SIM, evitando que um atacante que sequestrou a linha receba o código de verificação;</li>
                <li><MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">Device Swap</MuiLink>: detecte se o dispositivo associado à linha foi trocado recentemente antes de enviar o SMS, prevenindo que códigos OTP sejam recebidos em aparelhos não autorizados;</li>
                <li><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">Number Verification</MuiLink>: confirme que o número de telefone pertence ao usuário de forma silenciosa pela rede móvel, utilizando o OTP SMS como método complementar quando a verificação automática não for possível;</li>
                <li><MuiLink component={Link} href="/pages/docs/scam-signal" target="_blank" underline="hover" color="primary">Scam Signal</MuiLink>: verifique se o usuário está sob influência de um golpe em andamento antes de autorizar operações sensíveis validadas por OTP, reforçando a proteção contra engenharia social.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Autenticação em serviços bancários</strong> durante login e transações sensíveis;</li>
                <li><strong>Checkout em e-commerce</strong>, reduzindo o risco de compras fraudulentas;</li>
                <li><strong>Cadastro de usuários</strong>, validando o número de telefone informado;</li>
                <li><strong>Recuperação de senha</strong>, garantindo que apenas o titular da conta realize alterações;</li>
                <li><strong>Autenticação em dois fatores (2FA)</strong> para aplicações críticas;</li>
                <li><strong>Atendimento ao cliente</strong>, como etapa adicional de validação de identidade.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Aumento da segurança</strong>, adicionando uma camada além de usuário e senha;</li>
                <li><strong>Confirmação da posse do dispositivo</strong>, validando o número móvel registrado;</li>
                <li><strong>Redução de fraudes</strong>, com códigos únicos e de curta duração;</li>
                <li><strong>Facilidade de uso</strong>, sem necessidade de aplicativos ou dispositivos extras;</li>
                <li><strong>Validade temporária do código</strong>, minimizando riscos de reutilização;</li>
                <li><strong>Eficiência operacional</strong>, com redução de custos em soluções mais complexas.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                A API One Time Password SMS é uma solução prática e amplamente aceita para <strong>verificação de 
                identidade e autenticação adicional</strong>. <br />
                Ela oferece um equilíbrio entre <strong>segurança, simplicidade e alcance</strong>, aproveitando o SMS 
                como canal universal, sem exigir mudanças significativas na jornada do usuário. <br /> <br />

                Para empresas que buscam proteger acessos, transações e contas de forma rápida e confiável, o OTP via 
                SMS continua sendo uma alternativa eficaz e fácil de implementar.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="One Time Password SMS - 2FA" />
          
        </Container>
      </main>
    </>
  );
}