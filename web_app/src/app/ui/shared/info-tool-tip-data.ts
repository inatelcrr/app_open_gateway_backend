interface InfoToolTipDataProps {
    text: string;
    link: string;
}

export default class InfoToolTipData {
   public static SimSwap: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para verificação de troca de cartão SIM para prevenção de fraudes, como clonagem de cartão SIM.',
        link: '/pages/docs/sim-swap'
    };

    public static DeviceSwap: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para verificação de troca de cartão SIM entre dispositivos para prevenção de fraudes. Em caso de roubo, o cartão SIM pode ser inserido em outro dispositivo.',
        link: '/pages/docs/device-swap'
    };

    public static NumberVerification: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para verificar se o número de telefone informado é o do dispositivo em questão.',
        link: '/pages/docs/number-verification'
    };

    public static KycMatch: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para validação das informações dos usuários com os dados cadastrados na operadora de rede móvel (MNO), prevenindo fraudes de identidade em cadastros.',
        link: '/pages/docs/know-your-customer-match'
    };

    public static ScamSignal: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para verificação de ligação telefônica em andamento, seja realizada ou recebida. Em casos de golpes por ligação telefônica, os criminosos tentam induzir a vítima a transferir dinheiro.',
        link: '/pages/docs/scam-signal'
    };

    public static Tenure: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para verificação do tempo de relacionamento dos clientes com as operadoras de redes móveis. Em caso de golpe, pode ser uma linha recém ativada.',
        link: '/pages/docs/tenure'
    };

    public static TelcoIndex: InfoToolTipDataProps = {
        text: 'Uma funcionalidade do Open Gateway é o score de crédito baseado em dados contratuais do usuário junto com a operadora. Pode ser usado como um complemento de score para compras online, empréstimos ou mesmo para uma transferência com PIX parcelado.',
        link: '/pages/docs/telco-index'
    };

    public static Sms2fa: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para envio e confirmação de código OTP via SMS.',
        link: '/pages/docs/sms-2fa'
    };

    public static MostFrequentLocation: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para obtenção de um score de localidade, verificando se é uma região visitada pelo usuário. Em caso de roubo, o dispositivo pode ser levado para uma região diferente das habituais.',
        link: '/pages/docs/most-frequent-location'
    };

    public static DeviceRoamingStatus: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para verificar se o número está em outra localidade, como em outro país.',
        link: '/pages/docs/device-roaming-status'
    };

    public static DeviceLocationCheck: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para validação de localização de um dispositivo móvel, se está fisicamente localizado dentro de uma área geográfica informada ou não.',
        link: '/pages/docs/device-location-verification'
    };

    public static DeviceConnectivityStatus: InfoToolTipDataProps = {
        text: 'Verificação de Conectividade',
        link: '/pages/docs/device-connectivity-status'
    };

    public static AgeVerification: InfoToolTipDataProps = {
        text: 'Recurso do Open Gateway para verificar a idade do usuário com base nas informações cadastrais armazenado pela operadora.',
        link: '/pages/docs/age-verification'
    };
}