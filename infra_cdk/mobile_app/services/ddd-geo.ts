// Dashboard geography: map a Brazilian E.164 phone number to its state (UF) and DDD calling
// area (decision 7: state + DDD-calling-area granularity). Pure, no I/O, never throws.
//
// The DDD (Discagem Direta a Distância) is the 2-digit area code that follows the +55 country
// code. The static table below covers every assigned Brazilian DDD (~67 codes). Each entry maps
// the DDD to { uf, callingArea } where `uf` is the two-letter state code and `callingArea` is a
// human-readable name for the region the DDD serves inside that state. Non-Brazilian or
// unparseable prefixes return {} and are counted as "unknown" by callers.

export interface DddGeo {
    ddd?: string;
    uf?: string;
    callingArea?: string;
}

interface DddEntry {
    uf: string;
    callingArea: string;
}

// Source: ANATEL national DDD plan. Keys are the 2-digit DDD, values the state + calling area.
const DDD_TABLE: Readonly<Record<string, DddEntry>> = {
    // São Paulo
    '11': { uf: 'SP', callingArea: 'São Paulo (Grande São Paulo)' },
    '12': { uf: 'SP', callingArea: 'Vale do Paraíba e Litoral Norte' },
    '13': { uf: 'SP', callingArea: 'Baixada Santista' },
    '14': { uf: 'SP', callingArea: 'Bauru e região' },
    '15': { uf: 'SP', callingArea: 'Sorocaba e região' },
    '16': { uf: 'SP', callingArea: 'Ribeirão Preto e região' },
    '17': { uf: 'SP', callingArea: 'São José do Rio Preto e região' },
    '18': { uf: 'SP', callingArea: 'Presidente Prudente e região' },
    '19': { uf: 'SP', callingArea: 'Campinas e região' },
    // Rio de Janeiro
    '21': { uf: 'RJ', callingArea: 'Rio de Janeiro (Grande Rio)' },
    '22': { uf: 'RJ', callingArea: 'Campos dos Goytacazes e região' },
    '24': { uf: 'RJ', callingArea: 'Volta Redonda e Petrópolis' },
    // Espírito Santo
    '27': { uf: 'ES', callingArea: 'Vitória e Grande Vitória' },
    '28': { uf: 'ES', callingArea: 'Cachoeiro de Itapemirim e Sul' },
    // Minas Gerais
    '31': { uf: 'MG', callingArea: 'Belo Horizonte e região metropolitana' },
    '32': { uf: 'MG', callingArea: 'Juiz de Fora e região' },
    '33': { uf: 'MG', callingArea: 'Governador Valadares e Vale do Rio Doce' },
    '34': { uf: 'MG', callingArea: 'Uberlândia e Triângulo Mineiro' },
    '35': { uf: 'MG', callingArea: 'Poços de Caldas e Sul de Minas' },
    '37': { uf: 'MG', callingArea: 'Divinópolis e Centro-Oeste' },
    '38': { uf: 'MG', callingArea: 'Montes Claros e Norte de Minas' },
    // Paraná
    '41': { uf: 'PR', callingArea: 'Curitiba e região metropolitana' },
    '42': { uf: 'PR', callingArea: 'Ponta Grossa e região' },
    '43': { uf: 'PR', callingArea: 'Londrina e região' },
    '44': { uf: 'PR', callingArea: 'Maringá e região' },
    '45': { uf: 'PR', callingArea: 'Foz do Iguaçu e Cascavel' },
    '46': { uf: 'PR', callingArea: 'Pato Branco e Sudoeste' },
    // Santa Catarina
    '47': { uf: 'SC', callingArea: 'Joinville e Blumenau' },
    '48': { uf: 'SC', callingArea: 'Florianópolis e região' },
    '49': { uf: 'SC', callingArea: 'Chapecó e Oeste' },
    // Rio Grande do Sul
    '51': { uf: 'RS', callingArea: 'Porto Alegre e região metropolitana' },
    '53': { uf: 'RS', callingArea: 'Pelotas e Sul' },
    '54': { uf: 'RS', callingArea: 'Caxias do Sul e Serra' },
    '55': { uf: 'RS', callingArea: 'Santa Maria e região' },
    // Distrito Federal e Goiás
    '61': { uf: 'DF', callingArea: 'Brasília e entorno' },
    '62': { uf: 'GO', callingArea: 'Goiânia e região metropolitana' },
    '64': { uf: 'GO', callingArea: 'Rio Verde e Sul de Goiás' },
    // Mato Grosso / Mato Grosso do Sul / Rondônia / Acre
    '63': { uf: 'TO', callingArea: 'Palmas e todo o Tocantins' },
    '65': { uf: 'MT', callingArea: 'Cuiabá e região' },
    '66': { uf: 'MT', callingArea: 'Rondonópolis e região' },
    '67': { uf: 'MS', callingArea: 'Campo Grande e todo o Mato Grosso do Sul' },
    '68': { uf: 'AC', callingArea: 'Rio Branco e todo o Acre' },
    '69': { uf: 'RO', callingArea: 'Porto Velho e todo o Rondônia' },
    // Bahia / Sergipe
    '71': { uf: 'BA', callingArea: 'Salvador e região metropolitana' },
    '73': { uf: 'BA', callingArea: 'Ilhéus e Itabuna' },
    '74': { uf: 'BA', callingArea: 'Juazeiro e região' },
    '75': { uf: 'BA', callingArea: 'Feira de Santana e região' },
    '77': { uf: 'BA', callingArea: 'Vitória da Conquista e Oeste' },
    '79': { uf: 'SE', callingArea: 'Aracaju e todo o Sergipe' },
    // Pernambuco / Alagoas / Paraíba / Rio Grande do Norte
    '81': { uf: 'PE', callingArea: 'Recife e região metropolitana' },
    '87': { uf: 'PE', callingArea: 'Petrolina e Sertão' },
    '82': { uf: 'AL', callingArea: 'Maceió e todo o Alagoas' },
    '83': { uf: 'PB', callingArea: 'João Pessoa e toda a Paraíba' },
    '84': { uf: 'RN', callingArea: 'Natal e todo o Rio Grande do Norte' },
    // Ceará / Piauí / Maranhão
    '85': { uf: 'CE', callingArea: 'Fortaleza e região metropolitana' },
    '88': { uf: 'CE', callingArea: 'Juazeiro do Norte e Interior' },
    '86': { uf: 'PI', callingArea: 'Teresina e região' },
    '89': { uf: 'PI', callingArea: 'Picos e Sul do Piauí' },
    '98': { uf: 'MA', callingArea: 'São Luís e região' },
    '99': { uf: 'MA', callingArea: 'Imperatriz e Interior' },
    // Pará / Amazonas / Roraima / Amapá
    '91': { uf: 'PA', callingArea: 'Belém e região metropolitana' },
    '93': { uf: 'PA', callingArea: 'Santarém e Oeste' },
    '94': { uf: 'PA', callingArea: 'Marabá e Sudeste' },
    '92': { uf: 'AM', callingArea: 'Manaus e região' },
    '97': { uf: 'AM', callingArea: 'Coari e Interior' },
    '95': { uf: 'RR', callingArea: 'Boa Vista e todo o Roraima' },
    '96': { uf: 'AP', callingArea: 'Macapá e todo o Amapá' },
};

const BR_E164_PREFIX = /^\+55(\d{2})\d+$/;

export function parseDdd(e164: string): DddGeo {
    if (typeof e164 !== 'string') {
        return {};
    }

    const match = BR_E164_PREFIX.exec(e164.trim());
    if (!match) {
        return {};
    }

    const ddd = match[1];
    const entry = DDD_TABLE[ddd];
    if (!entry) {
        return {};
    }

    return { ddd, uf: entry.uf, callingArea: entry.callingArea };
}
