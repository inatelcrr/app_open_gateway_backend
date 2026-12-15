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
  const title = 'Know Your Customer Tenure - Open Gateway | xGMobile | Inatel'
  const description = 'Documentação da API Know Your Customer Tenure do Open Gateway. Avalia o nível de confiança de uma identidade móvel verificando o tempo de vínculo do número de telefone com o usuário na operadora. Ideal para prevenção de fraudes, validação de identidade, onboarding e análise de risco.'
  const keywords = ['Tenure', 'KYC', 'Know Your Customer', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'prevenção de fraudes', 'identidade móvel', 'validação de identidade', 'tempo de vínculo', 'segurança', 'telecomunicações', 'análise de risco', 'onboarding', 'LGPD']
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/tenure'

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
        "name": "Know Your Customer Tenure"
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
      name: "Know Your Customer Tenure API",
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
        url: 'https://inatel.br/xgmobile/opengateway/tenure.png',
        width: 1200,
        height: 630,
        alt: 'Know Your Customer Tenure API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/tenure.png'],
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

export default function TenurePage() {

  return (
    <>
      <Head>
        <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/tenure" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="Tenure" subtitle="Verifica o tempo de contrato do usuário com um número de telefone vinculado à sua operadora atual" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API Know Your Customer Tenure</strong> permite avaliar o <strong>nível de confiança de uma identidade móvel</strong> com 
                base no tempo em que um número de telefone está associado a um usuário junto à sua operadora atual. <br />
                Como o celular é hoje o principal meio de acesso à internet, o histórico de uso de um número se torna um forte indicativo de 
                legitimidade e estabilidade do usuário. <br /><br />

                A API verifica se o tempo de vínculo do número com o assinante é superior a uma data de referência informada pela aplicação, oferecendo 
                uma informação confiável para decisões de risco e prevenção a fraudes. <br /><br />

                Essa API pode, por exemplo, ser utilizada em um cenário de plataforma de transporte privado por aplicativo, onde o cliente solicita um carro para uma 
                viagem. No momento da solicitação de viagem, a plataforma acessa o Open Gateway via <MuiLink component={Link} href="/pages/docs/ciba-flow" 
                target="_blank" underline="hover" color="primary"> Ciba Flow </MuiLink> e consulta se o número pertence ao mesmo usuário por um período mínimo. Se a API retornar verdadeiro, a solicitação de viagem é atendida, prevenindo o motorista de um possível golpe, como um assalto.

              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                    src="/tenure.png"
                    alt="Diagrama ilustrando o processo de avaliação do tempo de vínculo do número de telefone com o usuário, mostrando a interação entre a aplicação, a operadora e a API Know Your Customer Tenure."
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
                A API Tenure pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/know-your-customer-match" target="_blank" underline="hover" color="primary">Know Your Customer Match</MuiLink>: combine o tempo de vínculo do número com a validação dos dados cadastrais do usuário junto à operadora, reforçando a verificação de identidade em processos de onboarding e concessão de crédito;</li>
                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: detecte se houve troca recente de cartão SIM antes de confiar no tempo de vínculo do número, prevenindo fraudes em que um atacante sequestra uma linha com longo histórico para se passar pelo titular;</li>
                <li><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">Number Verification</MuiLink>: confirme que o número de telefone pertence ao usuário antes de consultar o tempo de vínculo, garantindo que a avaliação de confiança está sendo feita para o titular correto da linha.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Avaliação de confiança em cadastros e transações</strong>, quando o número móvel é usado como identificador;</li>
                <li><strong>Complemento a mecanismos de autenticação</strong>, como Number Verification e OTP SMS;</li>
                <li><strong>Reforço em processos de KYC</strong>, em conjunto com a API Know Your Customer Match;</li>
                <li><strong>Detecção de fraudes</strong>, identificando números recentemente ativados;</li>
                <li><strong>Serviços financeiros</strong>, apoiando decisões em crédito, pagamentos e bancos digitais;</li>
                <li><strong>Plataformas digitais</strong>, adicionando um fator extra de verificação de identidade.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Medição rápida do nível de confiança do usuário</strong>, baseada em dados verificados da operadora;</li>
                <li><strong>Redução de riscos de fraude e roubo de identidade;</strong></li>
                <li><strong>Fortalecimento de soluções de identidade móvel;</strong></li>
                <li><strong>Baixa fricção para o usuário</strong>, com validação transparente;</li>
                <li><strong>Compartilhamento mínimo de dados</strong>, retornando apenas uma confirmação lógica (sim/não);</li>
                <li><strong>Possibilidade de enriquecimento do score de risco</strong>, incluindo tipo de contrato quando aplicável;</li>
                <li><strong>Apoio a modelos automatizados de risco</strong>, com dados confiáveis de tenure;</li>
                <li><strong>Otimização do onboarding</strong>, reduzindo validações manuais.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                A API Know Your Customer Tenure adiciona um <strong>fator sólido de confiança</strong> à validação de identidades digitais, aproveitando 
                informações já verificadas pelas operadoras.
                Ao considerar o histórico de uso do número, as empresas conseguem tomar <strong>decisões mais precisas</strong>, reduzir fraudes e melhorar 
                a eficiência operacional, sem impactar negativamente a experiência do usuário.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="Tenure" />
          
        </Container>
      </main>
    </>
  );
}