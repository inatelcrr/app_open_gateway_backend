import { Box, Container, Paper, Link as MuiLink } from "@mui/material";
import PublicIcon from '@mui/icons-material/Public';
import ApiIcon from '@mui/icons-material/Api';
import PersonIcon from '@mui/icons-material/Person';
import StarRateIcon from '@mui/icons-material/StarRate';
import QuestionMarkIcon from '@mui/icons-material/QuestionMark';
import ChipTitle from "@/app/ui/docs/chip-title";
import Course from "@/app/ui/docs/course";
import { DocSection, DocText, DocList } from "@/app/ui/docs/doc-section";
import Image from 'next/image';
import Link from "next/link";
import type { Metadata } from 'next';
import Head from 'next/head';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'Device Location Verification - Open Gateway | xGMobile | Inatel';
  const description = 'Documentação da API Device Location Verification do Open Gateway. Valida se um dispositivo móvel está fisicamente localizado em uma área geográfica específica usando dados da operadora. Ideal para prevenção de fraudes, controle de acesso geográfico, serviços de entrega e personalização baseada em localização real.';
  const keywords = ['Device Location Verification', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'verificação de localização', 'geolocalização', 'GPS', 'rede móvel', 'prevenção de fraudes', 'segurança', 'latitude', 'longitude', 'location-based services', 'LBS', 'telecomunicações'];
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/device-location-verification';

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
        "name": "Device Location Verification"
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
      name: "Device Location Verification API",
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
        url: 'https://inatel.br/xgmobile/opengateway/location-verification.png',
        width: 1200,
        height: 630,
        alt: 'Device Location Verification API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/location-verification.png'],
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

export default function DeviceLocationVerificationPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/device-location-verification" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="Device Location Verification" subtitle="Verifica se um dispositivo está em um determinado local geográfico" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API Device Location Verification </strong> permite validar se um dispositivo móvel está fisicamente localizado dentro 
                de uma área geográfica previamente definida. A verificação é realizada com base em dados da operadora móvel, comparando a 
                localização detectada com a localização fornecida (latitude e longitude) e um raio ou nível de precisão estabelecido. <br /> <br />

                Essa API pode ser utilizada em um cenário de transferência bancária, como por exemplo o PIX. No momento da transferência o smartphone
                acessando o Open Gateway via <MuiLink component={Link} href="/pages/docs/authorization-code-flow" target="_blank" underline="hover" color="primary">
                  Authorization Code Flow
                </MuiLink> pode compartilhar sua posição geográfica com o sistema bancário que por sua vez pode validar se o dispositivo está de fato 
                localizado no local, sendo a localização geográfica um possível dado fraudulento. Durante o processo de validação, o Open Gateway verifica
                se o usuário aceitou ou não o consentimento para compartilhar sua localização.
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/device-location-verification-figure-1.png"
                  alt="Diagrama ilustrando o processo de transferência bancária PIX com validação de localização do dispositivo usando a API Device Location Verification"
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
                Outro possível exemplo de uso para essa API pode ser em comércios que usam máquinas de cartão como forma de pagamento. Neste caso a máquina está
                se comunicando diretamente com a instituição financeira, e a instituição acessa o Open Gateway via <MuiLink component={Link} href="/pages/docs/ciba-flow" 
                target="_blank" underline="hover" color="primary">
                  Ciba Flow
                </MuiLink>. Essa máquina compartilha sua localização geográfica com a instituição financeira, que por sua vez pode validar se o cliente, através do 
                seu smartphone, está de fato localizado no mesmo local da máquina. Durante o processo de validação, o Open Gateway verifica se o usuário aceitou ou não o 
                consentimento para compartilhar sua localização.
                
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/device-location-verification-figure-2.png"
                  alt="Diagrama ilustrando o processo de pagamento em loja física com validação de localização do dispositivo usando a API Device Location Verification"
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
                Essa API é especialmente útil para casos onde a localização real do usuário é um fator crítico de decisão.
                
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/device-location-verification-use-cases.png"
                  alt="Casos de uso da API Device Location Verification"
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
                A API Device Location Verification pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">Number Verification</MuiLink>: confirme que o número de telefone pertence ao usuário antes de verificar sua localização, evitando que terceiros utilizem linhas alheias para simular presença em determinado local;</li>
                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: detecte se houve troca recente de cartão SIM antes de validar a localização, prevenindo fraudes em que um atacante transfere a linha para outro cartão SIM e tenta realizar transações a partir de um local diferente;</li>
                <li><MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">Device Swap</MuiLink>: verifique se o dispositivo associado à linha foi trocado recentemente, garantindo que a verificação de localização está sendo feita a partir do dispositivo legítimo do usuário;</li>
                <li><MuiLink component={Link} href="/pages/docs/most-frequent-location" target="_blank" underline="hover" color="primary">Most Frequent Location</MuiLink>: compare a localização atual do dispositivo com a localização mais frequente do usuário, identificando comportamentos atípicos que podem indicar fraude ou uso indevido.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Prevenção a fraudes no setor financeiro:</strong> Validação da localização do dispositivo, sem depender de GPS, em transações sensíveis, 
                como saques, pagamentos ou acessos a contas, evitando operações realizadas a partir de locais incompatíveis;</li>
                <li><strong>Controle de acesso a conteúdos e serviços digitais:</strong> Bloqueio de acesso a conteúdos, jogos ou streams fora 
                das regiões permitidas, mesmo em casos de uso de VPNs ou técnicas de mascaramento de localização;</li>
                <li><strong>Personalização de serviços baseada em localização:</strong> Liberação de ofertas exclusivas, serviços premium, 
                experiências turísticas ou conteúdos específicos apenas para usuários realmente presentes em determinada área;</li>
                <li><strong>Serviços de entrega:</strong> Confirmação da localização do usuário para garantir a entrega correta de produtos e 
                serviços;</li>
                <li><strong>Atendimento a emergências:</strong> Apoio na verificação precisa da localização do dispositivo para respostas mais 
                rápidas e eficazes.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Redução de fraudes:</strong> Minimiza riscos associados a transações ou acessos realizados a partir de localizações 
                inconsistentes;</li>
                <li><strong>Maior confiabilidade das informações de localização:</strong> Utiliza dados da rede móvel, mais difíceis de serem 
                adulterados do que soluções baseadas apenas em GPS;</li>
                <li><strong>Proteção dos interesses dos provedores de serviço:</strong> Garante que conteúdos, produtos e funcionalidades sejam 
                entregues apenas nos locais autorizados;</li>
                <li><strong>Eficiência operacional:</strong> Integração simples e rápida, com impacto positivo nos custos operacionais;</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                A API Location Verification é ideal para cenários em que <strong>a localização real do usuário é um fator crítico de decisão</strong>. Ao 
                validar a posição do dispositivo diretamente pela operadora, a solução oferece um nível superior de confiabilidade, reduzindo fraudes, 
                reforçando a conformidade regulatória e permitindo experiências digitais mais seguras e personalizadas. É uma escolha estratégica 
                para empresas que precisam confiar na localização do usuário sem comprometer a experiência final.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="Device Location Verification" />
          
        </Container>
      </main>
    </>
  );
}