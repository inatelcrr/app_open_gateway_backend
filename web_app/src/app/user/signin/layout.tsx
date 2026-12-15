import type { Metadata } from 'next';

const title = 'Open Gateway Security Demo | Sign In | xGMobile | Inatel';
const description = 'Faça login na aplicação de demonstração do Open Gateway. Teste APIs de Number Verification, SIM Swap, Device Swap, KYC Match, Scam Signal, SMS 2FA e Most Frequent Location para autenticação segura e prevenção de fraudes.';
const keywords = [
  'Open Gateway', 'sign in', 'login', 'Number Verification', 'SIM Swap', 'Device Swap',
  'KYC Match', 'Scam Signal', 'SMS 2FA', 'Most Frequent Location', 'autenticação',
  'prevenção de fraudes', 'cross-device', 'xGMobile', 'Inatel', 'CAMARA', 'telecomunicações',
  'PIX', 'antifraude', 'segurança móvel'
];
const url = 'https://inatel.br/xgmobile/opengateway/user/signin';
const publisher = 'Inatel';

export async function generateMetadata(): Promise<Metadata> {
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://inatel.br/xgmobile/opengateway" },
      { "@type": "ListItem", position: 2, name: "Sign In", item: url },
    ],
  };

  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: title,
    description,
    url,
    applicationCategory: "SecurityApplication",
    operatingSystem: "All",
    author: { "@type": "Organization", name: publisher, url: "https://inatel.br" },
    publisher: { "@type": "Organization", name: publisher, url: "https://inatel.br" },
    offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" },
    keywords: keywords.join(', '),
    inLanguage: "pt-BR",
    datePublished: new Date().toISOString().split('T')[0],
    dateModified: new Date().toISOString().split('T')[0],
  };

  return {
    title,
    description,
    keywords,
    authors: [{ name: 'xGMobile | Inatel' }],
    creator: 'xGMobile | Inatel',
    publisher,
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      url,
      title,
      description,
      siteName: 'Open Gateway | xGMobile',
      images: [{
        url: 'https://inatel.br/xgmobile/opengateway/xgmobile-480.png',
        width: 1200,
        height: 630,
        alt: 'Sign In | Open Gateway Demo',
      }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['https://inatel.br/xgmobile/opengateway/xgmobile-480.png'],
      creator: '@inatel',
    },
    alternates: {
      canonical: url,
      languages: { 'pt-BR': url },
    },
    other: {
      "application/ld+json": JSON.stringify([webAppSchema, breadcrumbSchema]),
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

export default function SigninLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
