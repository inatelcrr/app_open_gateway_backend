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
  const title = 'Most Frequent Location - Open Gateway | xGMobile | Inatel';
  const description = 'Documentação da API Most Frequent Location do Open Gateway. Identifica a localização geográfica mais frequente de um dispositivo móvel com base no histórico de presença na rede. Ideal para verificação de residência, prevenção de fraudes, conformidade KYC/AML e validação de identidade.';
  const keywords = ['Most Frequent Location', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'localização frequente', 'geolocalização', 'verificação de residência', 'KYC', 'AML', 'prevenção de fraudes', 'rede móvel', 'telecomunicações', 'segurança', 'conformidade', 'LGPD'];
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/most-frequent-location';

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
        "name": "Most Frequent Location"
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
      name: "Most Frequent Location API",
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
        url: 'https://inatel.br/xgmobile/opengateway/most-frequent-location.png',
        width: 1200,
        height: 630,
        alt: 'Most Frequent Location API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/most-frequent-location.png'],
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

export default function MostFrequentLocationPage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/most-frequent-location" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="Most Frequent Location" subtitle="Verifica a localização geográfica de maior predominância de um usuário" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API Most Frequent Location</strong> permite identificar se um dispositivo móvel frequenta 
                uma determinada área geográfica, definida por código postal ou coordenada geográfica. A partir do histórico de presença do 
                dispositivo na rede móvel, a API indica, através de um score com porcentagem, a <strong>localização mais frequente</strong>, que 
                pode ser utilizada como um forte sinal de residência ou vínculo geográfico do usuário. <br /> <br />

                Essa API pode ser utilizada em um cenário onde o cliente realiza uma compra, com o seu cartão físico de crédito ou débito. No momento da compra, a 
                plataforma da instituição financeira acessa o Open Gateway via <MuiLink component={Link} href="/pages/docs/ciba-flow" target="_blank" 
                underline="hover" color="primary"> Ciba Flow </MuiLink> e consulta se a máquina de cartão está em uma localização frequente do usuário, 
                com base nos dados que a instituição possui sobre seu cliente. Essa API retorna um score, a plataforma analisa o fator de risco e avalia 
                a possibilidade  de realizar o pagamento ou não, além de bloquear o cartão em caso de suspeita de fraude de cartão clonado.
              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/most-frequent-location.png"
                  alt="Diagrama ilustrando o processo de identificação da localização mais frequente de um dispositivo móvel a partir de dados de rede"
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
                A API Most Frequent Location pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/device-roaming-status" target="_blank" underline="hover" color="primary">Device Roaming Status</MuiLink>: verifique se o dispositivo está em roaming e compare com a localização mais frequente, detectando acessos internacionais inesperados que podem indicar fraude;</li>
                <li><MuiLink component={Link} href="/pages/docs/know-your-customer-match" target="_blank" underline="hover" color="primary">Know Your Customer Match</MuiLink>: valide os dados cadastrais do usuário junto à operadora e cruze com a localização mais frequente para reforçar a verificação de residência em processos de onboarding;</li>
                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: detecte se houve troca recente de cartão SIM antes de confiar na localização mais frequente, prevenindo cenários em que um atacante sequestra a linha e tenta se passar pelo titular.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Prevenção a fraudes e análise de risco:</strong> Instituições financeiras, seguradoras e marketplaces utilizam a 
                localização mais frequente para validar transações, reforçar controles de AML/KYC (Anti-Money Laundering / Know Your Customer) 
                e reduzir fraudes em transações digitais;</li>
                <li><strong>Verificação de serviços e faturamento:</strong> Empresas de utilidades, e-commerce e provedores de conteúdo 
                digital confirmam a área de uso dos serviços, garantindo cobrança correta e evitando uso indevido;</li>
                <li><strong>Conformidade e triagem de clientes:</strong> Empresas do setor imobiliário e prestadores de serviço validam 
                residência ou permanência do usuário para atender exigências legais e contratuais;</li>
                <li><strong>Serviços baseados em localização:</strong> Melhoria de funcionalidades que dependem do local habitual do usuário;</li>
                <li><strong>Marketing direcionado:</strong> Criação de campanhas e ofertas personalizadas com base na localização predominante 
                do cliente.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Mais segurança e redução de fraudes:</strong> Diminui acessos indevidos e inconsistências de identidade associadas 
                a localizações suspeitas;</li>
                <li><strong>Maior precisão operacional:</strong> Melhora a entrega de serviços, o faturamento e os processos de verificação 
                de usuários;</li>
                <li><strong>Apoio à conformidade regulatória:</strong> Facilita o cumprimento de normas legais e reduz riscos de sanções;</li>
                <li><strong>Transparência para usuários e empresas:</strong> Garante decisões mais justas e alinhadas à realidade do uso do 
                serviço;</li>
                <li><strong>Eficiência operacional:</strong> Reduz erros, retrabalho e custos operacionais.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                Em muitos processos, <strong>a localização declarada pelo usuário não é suficiente ou confiável</strong>. A API Most Frequent 
                Location oferece uma informação adicional de confiança, ao identificar onde o dispositivo realmente permanece a maior parte do tempo, 
                com base em dados da rede móvel. Isso permite decisões mais assertivas em verificação de identidade, prevenção a fraudes, 
                segmentação de serviços e conformidade regulatória, sem impactar a experiência do usuário.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="Most Frequent Location" />
          
        </Container>
      </main>
    </>
  );
}