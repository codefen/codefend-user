import { CompanyIcon } from '@icons';

interface CompanyDetails {
  id?: string | number;
  name?: string;
  pais_code?: string;
  pais_provincia?: string;
  pais_ciudad?: string;
  web?: string;
  size?: string;
  owner_fname?: string;
  owner_lname?: string;
  owner_email?: string;
  plan?: string;
}

const formatBusinessSize = (size: string): string => {
  if (!size) return 'Unknown';

  const sizeMatch = size.match(/^(\d+)-(\d+)$/);
  if (sizeMatch) {
    const [, min, max] = sizeMatch;
    return `${min} to ${max} people`;
  }

  const formatMap: Record<string, string> = {
    '1-10': '1 to 10 people',
    '11-50': '11 to 50 people',
    '51-200': '51 to 200 people',
    '201-500': '201 to 500 people',
    '501-1000': '501 to 1000 people',
    '1000+': '1000+ people',
    startup: 'Startup',
    small: 'Small business',
    medium: 'Medium business',
    large: 'Large business',
    enterprise: 'Enterprise',
  };

  return formatMap[size] || size;
};

const normalizeCountryCode = (countryCode: string): string => {
  if (!countryCode) return '';

  const countryCodeMap: Record<string, string> = {
    AR: 'ar',
    Argentina: 'ar',
    US: 'us',
    USA: 'us',
    'United States': 'us',
    CA: 'ca',
    Canada: 'ca',
    GB: 'gb',
    UK: 'gb',
    'United Kingdom': 'gb',
    DE: 'de',
    Germany: 'de',
    FR: 'fr',
    France: 'fr',
    ES: 'es',
    Spain: 'es',
    IT: 'it',
    Italy: 'it',
    BR: 'br',
    Brazil: 'br',
    AU: 'au',
    Australia: 'au',
    NL: 'nl',
    Netherlands: 'nl',
    JP: 'jp',
    Japan: 'jp',
    CN: 'cn',
    China: 'cn',
    IN: 'in',
    India: 'in',
    RU: 'ru',
    Russia: 'ru',
    MX: 'mx',
    Mexico: 'mx',
    ZA: 'za',
    'South Africa': 'za',
    KR: 'kr',
    'South Korea': 'kr',
    SG: 'sg',
    Singapore: 'sg',
    IL: 'il',
    Israel: 'il',
    CH: 'ch',
    Switzerland: 'ch',
    AT: 'at',
    Austria: 'at',
    BE: 'be',
    Belgium: 'be',
    DK: 'dk',
    Denmark: 'dk',
    FI: 'fi',
    Finland: 'fi',
    NO: 'no',
    Norway: 'no',
    SE: 'se',
    Sweden: 'se',
    PL: 'pl',
    Poland: 'pl',
    PT: 'pt',
    Portugal: 'pt',
    CZ: 'cz',
    'Czech Republic': 'cz',
    GR: 'gr',
    Greece: 'gr',
    TR: 'tr',
    Turkey: 'tr',
    TH: 'th',
    Thailand: 'th',
    MY: 'my',
    Malaysia: 'my',
    ID: 'id',
    Indonesia: 'id',
    PH: 'ph',
    Philippines: 'ph',
    VN: 'vn',
    Vietnam: 'vn',
    NZ: 'nz',
    'New Zealand': 'nz',
    CL: 'cl',
    Chile: 'cl',
    PE: 'pe',
    Peru: 'pe',
    CO: 'co',
    Colombia: 'co',
    UY: 'uy',
    Uruguay: 'uy',
    EC: 'ec',
    Ecuador: 'ec',
    RO: 'ro',
    Romania: 'ro',
    BG: 'bg',
    Bulgaria: 'bg',
    HR: 'hr',
    Croatia: 'hr',
    SI: 'si',
    Slovenia: 'si',
    SK: 'sk',
    Slovakia: 'sk',
    EE: 'ee',
    Estonia: 'ee',
    LV: 'lv',
    Latvia: 'lv',
    LT: 'lt',
    Lithuania: 'lt',
    IS: 'is',
    Iceland: 'is',
    IE: 'ie',
    Ireland: 'ie',
    LU: 'lu',
    Luxembourg: 'lu',
    MT: 'mt',
    Malta: 'mt',
    CY: 'cy',
    Cyprus: 'cy',
    NG: 'ng',
    Nigeria: 'ng',
    EG: 'eg',
    Egypt: 'eg',
    KE: 'ke',
    Kenya: 'ke',
    MA: 'ma',
    Morocco: 'ma',
    TN: 'tn',
    Tunisia: 'tn',
    DZ: 'dz',
    Algeria: 'dz',
  };

  const mappedCode = countryCodeMap[countryCode.toUpperCase()] || countryCodeMap[countryCode];
  if (mappedCode) return mappedCode;

  return countryCode.toLowerCase();
};

export const CompanyDetailsCard = ({ company }: { company?: CompanyDetails }) => (
  <div className="card company-info-card">
    <div className="header">
      <CompanyIcon />
      <h2>Business details</h2>
    </div>
    <div className="company-info-content">
      <div className="company-info-item">
        <span className="single-line">
          <strong>Business ID:</strong> {company?.id}
        </span>
      </div>

      <div className="company-info-item">
        <span className="single-line">
          <strong>Business name:</strong> {company?.name}
        </span>
      </div>

      <div className="company-info-item">
        <span className="single-line area-line">
          <strong>Area:</strong>{' '}
          {company?.pais_code && (
            <span className={`flag flag-${normalizeCountryCode(company.pais_code)}`}></span>
          )}
          {[company?.pais_provincia, company?.pais_ciudad].filter(Boolean).join(', ')}
        </span>
      </div>

      <div className="company-info-item">
        <span className="single-line">
          <strong>Web:</strong> {company?.web || '-'}
        </span>
      </div>

      <div className="company-info-item">
        <span className="single-line">
          <strong>Business size:</strong> {formatBusinessSize(company?.size || '')}
        </span>
      </div>

      <div className="company-info-item">
        <span className="single-line">
          <strong>Owner:</strong>{' '}
          {[company?.owner_fname, company?.owner_lname].filter(Boolean).join(' ')}
        </span>
      </div>

      <div className="company-info-item">
        <span className="single-line">
          <strong>Owner email:</strong> {company?.owner_email}
        </span>
      </div>

      <div className="company-info-item">
        <span className="single-line">
          <strong>Current plan:</strong> {company?.plan}
        </span>
      </div>
    </div>
  </div>
);
