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
  const title = 'Telco Index - Open Gateway | xGMobile | Inatel'
  const description = 'Documentação da API Telco Index do Open Gateway. Retorna o score financeiro baseado em dados de telecomunicações com o objetivo de facilitar consultas por varejos e bancos'
  const keywords = ['telco', 'telco index', 'financeiro', 'crédito','risco', 'análise', 'score', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'segurança', 'telecomunicações', 'LGPD']
  const publisher = 'Inatel'
  const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/telco-index'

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
        "name": "Telco Index"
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
      name: "Telco Index API",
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
        url: 'https://inatel.br/xgmobile/opengateway/telco-index.png',
        width: 1200,
        height: 630,
        alt: 'Telco Index API | Open Gateway'
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: description,
      images: ['https://inatel.br/xgmobile/opengateway/telco-index.png'],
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

export default function TelcoIndexPage() {

  return (
    <>
      <Head>
         <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/telco-index" />
      </Head>
      <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

          <ChipTitle title="Telco Index" subtitle="Verifica o score financeiro baseado em dados da operadora" />

          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article">
            
            <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
              <DocText>
                A <strong>API Telco Index</strong> fornece um <strong>score de capacidade financeira</strong> baseado em dados do contrato do usuário com a operadora, 
                ampliando os insumos utilizados por instituições na análise de crédito.
                <br />
                A solução utiliza variáveis relacionadas ao histórico de consumo e comportamento de pagamento do usuário, com a operadora, para gerar um <strong>índice numérico de 0 a 19</strong>, que funciona como um termômetro do potencial 
                financeiro do titular da linha móvel consultada. <br /> <br />
                <DocList>
                  <li><strong>0-5:</strong> Indica boa capacidade financeira;</li>
                  <li><strong>6-11:</strong> Indica uma capacidade financeira regular;</li>
                  <li><strong>12-19:</strong> Indica uma capacidade financeira abaixo do regular.</li> 
                </DocList>
                <br />

                Essa API pode ser utilizada em um cenário de Varejo, onde um cliente deseja realizar uma compra e pagar pelo carnê da loja. 
                Devido a necessidade de verificação de crédito, a loja acessa o Open Gateway via <MuiLink component={Link} href="/pages/docs/ciba-flow" 
                target="_blank" underline="hover" color="primary"> Ciba Flow </MuiLink> e verifica se o usuário possui um bom histórico financeiro 
                com um score relevante. Se a API retornar dados positivos sobre o usuário, a loja pode realizar a venda com o pagamento parcelado 
                pelo carnê.

              </DocText>

              <Box sx={{ textAlign: "center", my: 4 }}>
                <Image
                  src="/telco-index.png"
                  alt="Diagrama ilustrando o processo de verificação de crédito via API Telco Index"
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
                A API Telco Index pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
              </DocText>
              <DocList>
                <li><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">Number Verification</MuiLink>: confirme que o número de telefone pertence ao usuário antes de consultar o índice financeiro, evitando que terceiros utilizem linhas alheias para obter crédito indevidamente;</li>
                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: detecte se houve troca recente de cartão SIM antes da análise de crédito, prevenindo fraudes em que um atacante sequestra a linha para se passar pelo titular em processos de concessão;</li>
              </DocList>
            </DocSection>

            <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
              <DocList>
                <li><strong>Concessão de crédito para pessoas sem histórico bancário:</strong> Permite avaliar consumidores 
                ainda não bancarizados ou com pouca informação em bases tradicionais ou independentes;</li>
                <li><strong>Complemento a modelos de crédito existentes:</strong> Atua como variável adicional na análise 
                de risco, enriquecendo decisões já baseadas em dados de mercado;</li>
                <li><strong>Segmentação para ofertas financeiras:</strong> Apoia instituições financeiras e varejistas na 
                definição de limites, condições e produtos adequados ao perfil do cliente;</li>
                <li><strong>Análise automatizada em onboarding digital:</strong> Possibilita decisões rápidas em jornadas 
                100% digitais, reduzindo fricção no processo.</li>
              </DocList>
              <DocText>
                <strong>Setores mais aderentes:</strong><br />
                Bancos, fintechs, seguradoras e varejistas com oferta de crédito.
              </DocText>
            </DocSection>

            <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
              <DocList>
                <li><strong>Ampliação do acesso ao crédito</strong>, especialmente para públicos sub-bancarizados;</li>
                <li><strong>Decisões mais rápidas e baseadas em dados concretos</strong></li>
                <li><strong>Redução do risco na concessão de crédito</strong></li>
                <li><strong>Integração simples via API</strong>, adaptável a diferentes plataformas;</li>
                <li><strong>Uso de dados provenientes de uma ampla base de clientes de telecom</strong>, garantindo 
                robustez estatística.</li>
              </DocList>
            </DocSection>

            <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
              <DocText>
                Modelos tradicionais de crédito dependem fortemente de histórico bancário e relacionamento financeiro prévio. 
                No entanto, uma parcela significativa da população possui pouca ou nenhuma informação registrada em bases de 
                crédito, o que limita sua inclusão financeira.<br />

                A Telco Index API adiciona uma nova perspectiva à análise de risco ao incorporar dados comportamentais e de 
                relacionamento com a operadora de telecom. Isso permite avaliar potencial financeiro mesmo na ausência de histórico 
                bancário relevante, promovendo decisões mais inclusivas, seguras e assertivas. <br />

                Ao integrar esse índice ao processo de concessão, as empresas aumentam a precisão na avaliação de risco, reduzem 
                perdas e expandem suas oportunidades de negócio com maior confiança.
              </DocText>
            </DocSection>

          </Paper>

          <Course content="Telco Index" />
          
        </Container>
      </main>
    </>
  );
}