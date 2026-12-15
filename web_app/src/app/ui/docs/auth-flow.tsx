import Link from '@mui/material/Link';
import { Typography } from "@mui/material";

export default function AuthFlow() {
    return (
        <Typography sx={{ mb: 2, lineHeight: 1.8, color: "#444" }}>
            A API Open Gateway utiliza um modelo de autorização padronizado baseado em OAuth 2.0 com <Link
            href="https://openid.net/specs/openid-connect-core-1_0.html"
            target="_blank"
            rel="noopener noreferrer"
            underline="always"
            color="primary"
            >
                OpenID Connect (OIDC)
            </Link>, seguindo as diretrizes definidas pelo projeto <Link
            href="https://camaraproject.org/"
            target="_blank"
            rel="noopener noreferrer"
            underline="always"
            color="primary"
            >
            CAMARA
            </Link>. Esse modelo garante 
            acesso seguro às APIs das operadoras de telecomunicações, respeitando normas de proteção de dados e a privacidade do usuário final.
            Todo o processo de autenticação e autorização é pensado para ser interoperável, seguro e alinhado com as leis de proteção de dados, como a LGPD. <br />
        </Typography>
    );
}