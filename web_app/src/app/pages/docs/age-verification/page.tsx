import { Box, Container, Paper, Link as MuiLink } from "@mui/material";
import PublicIcon from '@mui/icons-material/Public';
import PersonIcon from '@mui/icons-material/Person';
import StarRateIcon from '@mui/icons-material/StarRate';
import QuestionMarkIcon from '@mui/icons-material/QuestionMark';
import ChipTitle from "@/app/ui/docs/chip-title";
import Course from "@/app/ui/docs/course";
import { DocSection, DocText, DocList } from "@/app/ui/docs/doc-section";
import Image from 'next/image';
import type { Metadata } from 'next';
import Head from 'next/head';
import ApiIcon from '@mui/icons-material/Api';
import Link from "next/link";

export async function generateMetadata(): Promise<Metadata> {
    const title = 'Age Verification API - Open Gateway | xGMobile | Inatel';
    const description = 'Documentação da API Age Verification do Open Gateway. Verifica a idade do usuário utilizando dados já validados pelas operadoras de telecomunicações para confirmar se o usuário atende aos requisitos etários sem expor dados sensíveis.';
    const keywords = ['Age Verification', 'Open Gateway', 'xGMobile', 'Inatel', 'API', 'verificação de idade', 'autenticação móvel', 'SIM', 'telefonia móvel', 'segurança', '2FA', 'autenticação'];
    const publisher = 'Inatel'
    const url = 'https://inatel.br/xgmobile/opengateway/pages/docs/age-verification';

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
                "name": "Age Verification"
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
            name: "Age Verification API",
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
                url: 'https://inatel.br/xgmobile/opengateway/age-verification.png',
                width: 1200,
                height: 630,
                alt: 'Number Verification API | Open Gateway'
            }]
        },
        twitter: {
            card: 'summary_large_image',
            title: title,
            description: description,
            images: ['https://inatel.br/xgmobile/opengateway/age-verification.png'],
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

export default function AgeVerificationPage() {

    return (
        <>
            <Head>
                <link rel="canonical" href="https://inatel.br/xgmobile/opengateway/pages/docs/age-verification" />
            </Head>
            <main style={{ minHeight: "100vh", background: "linear-gradient(to bottom, #f8f9fa, #ffffff)" }}>
                <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }} component="article">

                    <ChipTitle title="Age Verification" subtitle="Verificação da idade do usuário" />

                    <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, mb: 4, borderRadius: 2, border: "1px solid #e0e0e0" }} component="article" >

                        <DocSection icon={<PublicIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Visão Geral">
                            <DocText>
                                A <strong>API Age Verification</strong> permite a verificação da idade de um usuário de forma segura e padronizada. Com o aumento do acesso à internet, cresce também a exposição de crianças e adolescentes
                                a conteúdos inadequados, como violência, pornografia e fóruns prejudiciais. Para mitigar esses riscos, governos e órgãos de regulamentação
                                vêm exigindo mecanismos mais eficazes de controle de acesso por idade, como o <strong>Digital Services Act (DSA)</strong> na
                                União Europeia e regulamentações nacionais. <br /> <br />

                                As operadoras de telecomunicações desempenham um papel estratégico nesse cenário, pois já possuem dados verificados dos usuários,
                                como a data de nascimento associada ao número móvel. A API de verificação de idade permite que plataformas digitais confirmem se
                                um usuário atende aos requisitos etários sem expor dados sensíveis, oferecendo uma solução interoperável, escalável e com baixa fricção. <br /> <br />

                                Um exemplo de plataforma digital poderia ser uma plataforma de streaming de filmes, onde um determinado filme é contraindicado para menores
                                de 16 anos. Ao tentar acessar o conteúdo, a plataforma poderia utilizar a <strong>API Age Verification</strong> para confirmar se o usuário
                                atende ao mínimo de idade permitido, garantindo que apenas aqueles que atendem aos requisitos possam acessar o conteúdo, sem a necessidade de
                                processos invasivos ou auto declaração.
                            </DocText>

                            <Box sx={{ textAlign: "center", my: 4 }}>
                                <Image
                                    src="/age-verification.png"
                                    alt="Diagrama ilustrando o processo de verificação da idade do usuário através da API Age Verification"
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
                                A API Age Verification pode ser utilizada em conjunto com outras APIs para criar fluxos de validação mais robustos e seguros:
                            </DocText>
                            <DocList>
                                <li><MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover" color="primary">Number Verification</MuiLink>: antes de verificar a idade, confirme que o número de telefone pertence ao usuário, evitando que terceiros utilizem linhas alheias para burlar restrições etárias;</li>
                                <li><MuiLink component={Link} href="/pages/docs/know-your-customer-match" target="_blank" underline="hover" color="primary">Know Your Customer Match</MuiLink>: combine a verificação de idade com a validação dos dados cadastrais do usuário junto à operadora, reforçando a autenticidade da identidade em processos de cadastro;</li>
                                <li><MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover" color="primary">SIM Swap</MuiLink>: detecte se houve troca recente de cartão SIM antes de realizar a verificação de idade, prevenindo fraudes em que um atacante transfere a linha para outro cartão SIM para se passar pelo titular;</li>
                                <li><MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover" color="primary">Device Swap</MuiLink>: verifique se o dispositivo associado à linha foi trocado recentemente, adicionando uma camada extra de segurança para garantir que a verificação de idade está sendo feita a partir do dispositivo legítimo do usuário.</li>
                            </DocList>
                        </DocSection>

                        <DocSection icon={<PersonIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Casos de Uso">
                            <DocList>
                                <li><strong>Validação de idade no cadastro de usuários:</strong> Plataformas que precisam adaptar serviços conforme a idade, podem
                                    verificar se o usuário é maior ou menor de idade, sem processos invasivos;</li>
                                <li><strong>Acesso a sites com restrição etária:</strong> Redes sociais, marketplaces e plataformas de conteúdo podem reforçar o
                                    controle de acesso a conteúdos sensíveis;</li>
                                <li><strong>Venda de produtos com limitação de idade:</strong> E-commerces podem impedir a compra de itens restritos, como bebidas
                                    alcoólicas para menores;</li>
                                <li><strong>Controle de publicidade baseada em idade:</strong> Anunciantes podem evitar a exibição de anúncios
                                    inadequados para menores, como apostas esportivas;</li>
                                <li><strong>Serviços de telecomunicações:</strong> Operadoras podem proteger conteúdos de TV e serviços residenciais, garantindo
                                    que crianças não tenham acesso a material impróprio.</li>
                            </DocList>
                        </DocSection>

                        <DocSection icon={<StarRateIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Benefícios">
                            <DocList>
                                <li><strong>Proteção de crianças e adolescentes:</strong> Reduz o acesso a conteúdos inadequados à faixa etária;</li>
                                <li><strong>Tranquilidade para pais e responsáveis:</strong> Maior segurança no uso de dispositivos conectados;</li>
                                <li><strong>Baixa fricção para o usuário final:</strong> Elimina a necessidade de autodeclaração ou processos
                                    invasivos, como envio de documentos ou biometria facial;</li>
                                <li><strong>Conformidade regulatória:</strong> Auxilia plataformas a atender exigências legais e regulatórias
                                    relacionadas à proteção de menores;</li>
                                <li><strong>Aproveitamento de dados já verificados:</strong> A validação ocorre com base em informações previamente
                                    confirmadas pelas operadoras;</li>
                                <li><strong>Impacto social positivo:</strong> Contribui para um ambiente digital mais seguro e responsável.</li>
                            </DocList>
                        </DocSection>

                        <DocSection icon={<QuestionMarkIcon sx={{ mr: 1, color: "#1976d2" }} />} title="Por que Utilizar?">
                            <DocText>
                                A API Age Verification oferece uma forma confiável e eficiente de verificar a idade dos usuários sem comprometer a
                                privacidade ou a experiência digital. Ao utilizar dados já validados pelas operadoras de telecomunicações, a solução reduz
                                custos operacionais, evita fraudes por autodeclaração e facilita a adoção de controles etários exigidos por lei.
                                <br /><br />
                                Essa abordagem permite que empresas, anunciantes e provedores de conteúdo adotem práticas mais responsáveis, fortalecendo
                                a confiança dos usuários e contribuindo para uma internet mais segura para todos.
                            </DocText>
                        </DocSection>

                    </Paper>

                    <Course content="Age Verification" />

                </Container>
            </main>
        </>
    );
}