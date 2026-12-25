import type { Site } from './site/en.ts';

type Role = keyof Site['help']['roles'];
export interface Contact { role: Role; name: string; phone?: string; url?: string }
export interface Country { id: string; zones: string; contacts: Contact[] }

/** The day every number and address below was last compared with its official source. */
export const CHECKED = new Date(Date.UTC(2026, 11, 25));

/**
 * Only contacts that were confirmed on an official site or in several independent reports.
 * A wrong number here would hurt somebody on their worst day: when in doubt, leave it out.
 */
export const COUNTRIES: readonly Country[] = [
  { id: 'KZ', zones: 'Asia/Almaty Asia/Qyzylorda Asia/Aqtau Asia/Aqtobe Asia/Atyrau Asia/Oral Asia/Qostanay', contacts: [
    { role: 'police', name: '102', phone: '102' },
    { role: 'report', name: 'qamqor.gov.kz', url: 'https://qamqor.gov.kz/' },
    { role: 'advice', name: 'National Bank of Kazakhstan, 1477', phone: '1477', url: 'https://nationalbank.kz/' }] },
  { id: 'RU', zones: 'Europe/Moscow Europe/Kaliningrad Europe/Samara Europe/Saratov Europe/Volgograd Europe/Astrakhan Europe/Ulyanovsk Europe/Kirov Asia/Yekaterinburg Asia/Omsk Asia/Novosibirsk Asia/Barnaul Asia/Tomsk Asia/Novokuznetsk Asia/Krasnoyarsk Asia/Irkutsk Asia/Chita Asia/Yakutsk Asia/Vladivostok Asia/Magadan Asia/Sakhalin Asia/Kamchatka', contacts: [
    { role: 'police', name: '102', phone: '102' },
    { role: 'advice', name: 'Bank of Russia, 8 800 300-30-00', phone: '88003003000', url: 'https://cbr.ru/' }] },
  { id: 'TR', zones: 'Europe/Istanbul', contacts: [
    { role: 'police', name: '112', phone: '112' },
    { role: 'report', name: 'Emniyet Genel Müdürlüğü, Siber Suçlarla Mücadele', url: 'https://www.egm.gov.tr/siber' }] },
  { id: 'ES', zones: 'Europe/Madrid Atlantic/Canary Africa/Ceuta', contacts: [
    { role: 'support', name: 'INCIBE, 017', phone: '017', url: 'https://www.incibe.es/linea-de-ayuda-en-ciberseguridad' }] },
  { id: 'MX', zones: 'America/Mexico_City America/Monterrey America/Tijuana America/Cancun America/Merida America/Chihuahua America/Hermosillo America/Mazatlan', contacts: [
    { role: 'report', name: 'Guardia Nacional, 088', phone: '088' },
    { role: 'advice', name: 'CONDUSEF', url: 'https://www.condusef.gob.mx/' }] },
  { id: 'US', zones: 'America/New_York America/Chicago America/Denver America/Los_Angeles America/Phoenix America/Anchorage America/Detroit America/Indiana America/Kentucky America/Boise Pacific/Honolulu', contacts: [
    { role: 'report', name: 'FTC, reportfraud.ftc.gov', url: 'https://reportfraud.ftc.gov/' },
    { role: 'police', name: 'FBI, ic3.gov', url: 'https://www.ic3.gov/' },
    { role: 'identity', name: 'identitytheft.gov', url: 'https://www.identitytheft.gov/' }] },
  { id: 'GB', zones: 'Europe/London Europe/Belfast', contacts: [
    { role: 'bank', name: 'Stop Scams UK, 159', phone: '159', url: 'https://stopscamsuk.org.uk/159' },
    { role: 'report', name: 'Report Fraud, 0300 123 2040 (Scotland: 101)', phone: '03001232040', url: 'https://www.reportfraud.police.uk/' }] },
  { id: 'CA', zones: 'America/Toronto America/Vancouver America/Edmonton America/Winnipeg America/Halifax America/Regina America/St_Johns', contacts: [
    { role: 'report', name: 'Canadian Anti-Fraud Centre, 1-888-495-8501', phone: '18884958501', url: 'https://antifraudcentre-centreantifraude.ca/' }] },
  { id: 'AU', zones: 'Australia/', contacts: [
    { role: 'support', name: 'IDCARE, 1800 595 160', phone: '1800595160', url: 'https://www.idcare.org/' },
    { role: 'report', name: 'Scamwatch', url: 'https://www.scamwatch.gov.au/' },
    { role: 'police', name: 'ReportCyber', url: 'https://www.cyber.gov.au/report-and-recover/report' }] },
  { id: 'IN', zones: 'Asia/Kolkata Asia/Calcutta', contacts: [
    { role: 'report', name: 'National Cyber Crime Helpline, 1930', phone: '1930', url: 'https://cybercrime.gov.in/' }] },
  { id: 'SG', zones: 'Asia/Singapore', contacts: [
    { role: 'support', name: 'ScamShield, 1799', phone: '1799', url: 'https://www.scamshield.gov.sg/' }] },
];
