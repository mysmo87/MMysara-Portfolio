import type { Source } from "./types";

/**
 * Third-party sources, each checked on the publisher's own page on the date
 * given. Re-check before publishing and when a publisher updates a figure.
 */
const CHECKED = "2026-12-04";

export const SOURCES = {
  unodcHomicide: {
    publisher: "UNODC",
    title: "Global Study on Homicide 2023 (press release)",
    url: "https://www.unodc.org/unodc/en/press/releases/2023/December/fifty-two-people-lost-their-lives-to-homicide-globally-every-hour-in-2021--says-new-report-from-unodc.html",
    published: "8 December 2023",
    checked: CHECKED,
  },
  europolNetworks: {
    publisher: "Europol",
    title: "Europol report identifies the most threatening criminal networks in the EU",
    url: "https://www.europol.europa.eu/media-press/newsroom/news/europol-report-identifies-most-threatening-criminal-networks-in-eu",
    published: "2024",
    checked: CHECKED,
  },
  europolEncroChat: {
    publisher: "Europol",
    title: "Dismantling encrypted criminal EncroChat communications leads to over 6 500 arrests and close to EUR 900 million seized",
    url: "https://www.europol.europa.eu/media-press/newsroom/news/dismantling-encrypted-criminal-encrochat-communications-leads-to-over-6-500-arrests-and-close-to-eur-900-million-seized",
    published: "27 June 2023",
    checked: CHECKED,
  },
  europolLegitimacy: {
    publisher: "Europol",
    title: "Leveraging legitimacy: How the EU's most threatening criminal networks abuse legal business structures",
    url: "https://www.europol.europa.eu/publications-events/publications/leveraging-legitimacy-how-eu%E2%80%99s-most-threatening-criminal-networks-abuse-legal-business-structures",
    published: "See publisher page",
    checked: CHECKED,
  },
  unodcGoCase: {
    publisher: "UNODC",
    title: "goCASE (Case Management System)",
    url: "https://www.unodc.org/unodc/en/global-it-products/gocase.html",
    published: "Undated product page",
    checked: CHECKED,
  },
  unodcGoAml: {
    publisher: "UNODC",
    title: "goAML (Anti-Money-Laundering System)",
    url: "https://www.unodc.org/unodc/en/global-it-products/goaml.html",
    published: "Undated product page",
    checked: CHECKED,
  },
  whoRoad: {
    publisher: "World Health Organization",
    title: "Road traffic injuries (fact sheet)",
    url: "https://www.who.int/news-room/fact-sheets/detail/road-traffic-injuries",
    published: "20 July 2026",
    checked: CHECKED,
  },
  unMigration: {
    publisher: "United Nations",
    title: "International migration (citing UN DESA International Migrant Stock 2024)",
    url: "https://www.un.org/en/global-issues/migration",
    published: "Undated page (2024 estimate)",
    checked: CHECKED,
  },
  unGoTravel: {
    publisher: "UN Office of Counter-Terrorism",
    title: "goTravel software solution (Countering Terrorist Travel Programme)",
    url: "https://www.un.org/cttravel/goTravel",
    published: "Undated programme page",
    checked: CHECKED,
  },
  wpb: {
    publisher: "World Prison Brief (ICPR, Birkbeck, University of London)",
    title: "World Prison Population List, 14th edition (news release)",
    url: "https://www.prisonstudies.org/news/prison-populations-continue-rise-many-parts-world-115-million-held-prisons-worldwide",
    published: "1 May 2024",
    checked: CHECKED,
  },
  whoChildren: {
    publisher: "World Health Organization",
    title: "Violence against children (fact sheet)",
    url: "https://www.who.int/news-room/fact-sheets/detail/violence-against-children",
    published: "2026",
    checked: CHECKED,
  },
  unicefPrimero: {
    publisher: "UNICEF",
    title: "Primero: protecting vulnerable children from violence",
    url: "https://www.unicef.org/digitalimpact/stories/primero-protecting-vulnerable-children-violence",
    published: "Undated story",
    checked: CHECKED,
  },
  worldBankProcurement: {
    publisher: "World Bank",
    title: "Global Public Procurement Database: share, compare, improve!",
    url: "https://www.worldbank.org/en/news/feature/2020/03/23/global-public-procurement-database-share-compare-improve",
    published: "23 March 2020",
    checked: CHECKED,
  },
  cpi2025: {
    publisher: "Transparency International",
    title: "Corruption Perceptions Index 2025",
    url: "https://www.transparency.org/en/cpi/2025",
    published: "CPI 2025 edition",
    checked: CHECKED,
  },
  prozorro: {
    publisher: "Open Contracting Partnership",
    title: "ProZorro: How a volunteer project led to nation-wide procurement reform in Ukraine",
    url: "https://www.open-contracting.org/2016/07/28/prozorro-volunteer-project-led-nation-wide-procurement-reform-ukraine/",
    published: "28 July 2016",
    checked: CHECKED,
  },
  wmoAtlas: {
    publisher: "World Meteorological Organization",
    title: "Atlas of Mortality and Economic Losses from Weather, Climate and Water-related Hazards (1970–2021)",
    url: "https://wmo.int/publication-series/atlas-of-mortality-and-economic-losses-from-weather-climate-and-water-related-hazards-1970-2021",
    published: "2023",
    checked: CHECKED,
  },
  unEarlyWarnings: {
    publisher: "United Nations",
    title: "Early Warnings for All",
    url: "https://www.un.org/en/climatechange/early-warnings-for-all",
    published: "Undated initiative page",
    checked: CHECKED,
  },
  copernicusEms: {
    publisher: "European Commission (Copernicus)",
    title: "Copernicus Emergency Management Service",
    url: "https://emergency.copernicus.eu/",
    published: "Service home page",
    checked: CHECKED,
  },
} satisfies Record<string, Source>;
