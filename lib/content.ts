import { BUSINESS, PRACTITIONER, SITE_IDENTITY } from '@/lib/config/site-config'

interface NavigationItem {
  id: string
  label: string
  href: string
  /** Section ids that light this item up in the menu. */
  covers: string[]
}

export type ServiceCategory = 'relax' | 'therapy' | 'family'

export interface ServiceItem {
  id: string
  category: ServiceCategory
  name: string
  description: string
  duration: string
  price: string
}

const servicesItems: ServiceItem[] = [
  {
    id: 'trigger-points',
    category: 'therapy',
    name: 'Ošetření spoušťových bodů',
    description:
      'Terapeutická technika zaměřená na uvolnění svalových uzlů a zmírnění bolesti prostřednictvím tlaku na specifické body v těle',
    duration: '50 min',
    price: 'od 800 Kč',
  },
  {
    id: 'mbs-chiro',
    category: 'therapy',
    name: 'Náprava a korekce metodou z MBS s prvky chiropraxe',
    description:
      'Terapeutická technika, která pomocí cílených manuálních zásahů obnovuje správné postavení těla a pohybový aparát',
    duration: '50 min',
    price: 'od 800 Kč',
  },
  {
    id: 'deep-tissue',
    category: 'therapy',
    name: 'Deep tissue massage',
    description:
      'Hloubková masáž zaměřená na uvolnění chronického napětí ve svalech a pojivových tkáních pomocí pomalých, intenzivních tahů',
    duration: '60 min',
    price: 'od 850 Kč',
  },
  {
    id: 'spinal',
    category: 'therapy',
    name: 'Spinální masáž',
    description:
      'Terapeutická masáž zaměřená na oblast páteře, která uvolňuje svalové napětí, podporuje správné držení těla a zlepšuje funkci nervového systému',
    duration: '60 min',
    price: 'od 800 Kč',
  },
  {
    id: 'kinesio',
    category: 'therapy',
    name: 'Kineziotaping',
    description:
      'Terapeutická metoda, při které se na pokožku aplikují elastické pásky s cílem podpořit hojení, zmírnit bolest a zlepšit funkci svalů a kloubů',
    duration: '',
    price: '100 Kč + 2 Kč za cm',
  },
  {
    id: 'acupuncture',
    category: 'therapy',
    name: 'Akupunktura – metodou TČM',
    description:
      'Tradiční terapie jemným vpichem jehel do specifických bodů na těle, která podporuje uvolnění, zmírnění bolesti a obnovení rovnováhy organismu',
    duration: '',
    price: 'dle dohody',
  },
  {
    id: 'thai-feet',
    category: 'relax',
    name: 'Thajská masáž nohou',
    description:
      'Tradiční technika, která kombinuje akupresuru, stimulaci reflexních bodů a protahování pro uvolnění napětí a podporu celkového zdraví',
    duration: '60 min',
    price: 'od 900 Kč',
  },
  {
    id: 'sensory-tactile',
    category: 'relax',
    name: 'Senzorická a taktilní stimulace svalů',
    description:
      'Senzorická stimulace jemným přikusováním svalů hluboce prokrvuje tkáně, pomáhá uvolnit zatuhlé svalové snopce a přináší úlevu od nahromaděného stresu',
    duration: '60 min',
    price: 'od 1 200 Kč',
  },
  {
    id: 'ayurvedic-head',
    category: 'relax',
    name: 'Ájurvédská masáž hlavy',
    description:
      'Jemná, hluboce uvolňující technika s teplým olejem, harmonizující mysl, nervový systém i tok energie v těle',
    duration: '50 min',
    price: 'od 800 Kč',
  },
  {
    id: 'honey-detox',
    category: 'relax',
    name: 'Medová detoxikační masáž',
    description:
      'Relaxační technika, při které se pomocí teplého medu a speciálních hmatů odstraňují toxiny z těla a zlepšuje se prokrvení pokožky',
    duration: '60 min',
    price: 'od 800 Kč',
  },
  {
    id: 'anti-migraine',
    category: 'relax',
    name: 'Protimigrénová masáž',
    description:
      'Cílená relaxační technika zaměřená na uvolnění napětí v oblasti hlavy, krku a ramen s cílem zmírnit nebo předejít migrénám',
    duration: '50 min',
    price: 'od 700 Kč',
  },
  {
    id: 'pregnancy',
    category: 'family',
    name: 'Těhotenská masáž',
    description:
      'Jemná masáž určená těhotným ženám, která pomáhá uvolnit napětí, zlepšit prokrvení a zmírnit bolesti spojené s těhotenstvím',
    duration: '60 min',
    price: 'od 850 Kč',
  },
  {
    id: 'baby',
    category: 'family',
    name: 'Baby masáže',
    description:
      'Jemné dotykové techniky určené pro miminka, které podporují jejich zdravý vývoj, zlepšují spánek a posilují vazbu mezi rodičem a dítětem',
    duration: '45 min',
    price: '950 Kč za 3 sezení',
  },
]

/** Page order. The active section, the URL hash and the menu mark all follow it. */
export const PAGE_SECTIONS = ['hero', 'services', 'studio', 'booking', 'about', 'vouchers', 'contact'] as const

export const siteContent = {
  brand: {
    name: SITE_IDENTITY.name,
    therapistName: PRACTITIONER.name,
    phone: BUSINESS.phoneDisplay,
    phoneDigits: BUSINESS.phoneE164.replace('+', ''),
    email: BUSINESS.email,
    addressLine1: 'Národní tř. 383/15',
    addressLine2: '695 01 Hodonín',
    facebook: BUSINESS.socialProfiles[0],
    instagram: BUSINESS.socialProfiles[1],
    mapsLink: BUSINESS.mapsLink,
    mapsEmbed: BUSINESS.mapsEmbed,
  },
  navigation: {
    logoAlt: `${SITE_IDENTITY.name} – masáže a terapie těla`,
    navLabel: 'Hlavní',
    openMenu: 'Menu',
    closeMenu: 'Zavřít',
    bookCta: 'Vybrat termín',
    scrollTopLabel: 'Zpět nahoru',
    items: [
      // The studio photographs belong to the services, so the mark does not blink out there.
      { id: 'services', label: 'Služby', href: '#services', covers: ['services', 'studio'] },
      { id: 'booking', label: 'Termíny', href: '#booking', covers: ['booking'] },
      { id: 'about', label: 'O mně', href: '#about', covers: ['about'] },
      { id: 'vouchers', label: 'Poukazy', href: '#vouchers', covers: ['vouchers'] },
      { id: 'contact', label: 'Kontakt', href: '#contact', covers: ['contact'] },
    ] as NavigationItem[],
  },
  hero: {
    title: 'Masážní salon v Hodoníně',
    lead: 'Dotek, který uleví a obnoví',
    cta: 'Vybrat termín',
    secondaryCta: 'Služby a ceny',
    towelAlt: 'Srolovaný oranžový ručník',
    candleAlt: 'Zapálená svíčka a dřevěný andílek',
    scrollCue: 'Posuňte dolů',
  },
  services: {
    heading: 'Jak Vám mohu pomoci?',
    selectCta: 'Vybrat termín',
    question: 'Ráda zodpovím všechny Vaše dotazy',
    groups: [
      { id: 'therapy', title: 'Terapeutické ošetření' },
      { id: 'relax', title: 'Relaxace a regenerace' },
      { id: 'family', title: 'Pro maminky a miminka' },
    ] as { id: ServiceCategory; title: string }[],
    items: servicesItems,
  },
  studio: {
    heading: 'Autentické zázemí, kde si odpočinete',
    lightboxLabel: 'Fotografie ze studia',
    enlarge: 'Zvětšit fotografii',
    close: 'Zavřít',
    previous: 'Předchozí fotografie',
    previousShort: 'Předchozí',
    next: 'Další fotografie',
    nextShort: 'Další',
    loading: 'Načítání fotografie',
    failed: 'Fotografii se nepodařilo načíst',
    images: [
      {
        id: 'table',
        alt: 'Masážní lehátko s ručníky ve studiu, na zdi certifikáty a obraz anděla',
        caption: 'Tělo si lehne',
      },
      { id: 'chair', alt: 'Masážní křeslo a lehátko s růžovým ručníkem', caption: 'Šíje povolí.' },
      { id: 'oils', alt: 'Masážní oleje na poličce: levandulový a kokosový', caption: 'A duše pookřeje.' },
    ],
  },
  calendar: {
    heading: 'Volné termíny',
    intro: 'Termíny jsou flexibilní a ráda je přizpůsobím Vašim možnostem',
    demoNotice: 'Ukázková data pro náhled. Termíny jsou vymyšlené a rezervace se nikam neodesílá',
    demoDone: 'Ukázková rezervace uložena jen v tomto okně. Nic se neodeslalo',
    demoCta: 'Vyzkoušet rezervaci',
    serviceStep: '1. Služba',
    dayStep: '2. Den a čas',
    bookStep: '3. Rezervace',
    servicePlaceholder: 'Vyberte službu',
    previousDays: 'Dřívější dny',
    nextDays: 'Další dny',
    slotBusy: 'obsazeno',
    promptAll: 'Vyberte službu, den a čas',
    promptTime: 'Zbývá vybrat den a čas',
    serviceLater: 'Službu domluvíme přes WhatsApp',
    unavailableMessage: 'Kalendář není aktuálně dostupný',
    unavailableHelp: 'Pro rezervaci mě, prosím, kontaktujte přímo',
    dayNames: ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'],
    whatsappDefaultTemplate: 'Dobrý den, chtěl(a) bych si rezervovat masáž na {date} v čase {time}',
    whatsappServiceTemplate: 'Dobrý den, mám zájem o: {service}\n\nRezervace na {date} v {time}',
    whatsappNoCalendar:
      'Dobrý den, chtěl(a) bych se informovat o masáži.\n\nMoje jméno: [Vyplňte prosím]\nTelefon: [Vyplňte prosím]',
    whatsappNoCalendarService:
      'Dobrý den, mám zájem o: {service}\n\nMoje jméno: [Vyplňte prosím]\nTelefon: [Vyplňte prosím]',
    whatsappCta: 'Rezervovat přes WhatsApp',
    goodToKnow: [
      'Termín lze zrušit či změnit nejpozději 24 hodin předem',
      'Pokud se neomluvíte včas, budu Vám termín účtovat při další návštěvě',
      'Přijďte, prosím, včas – zpoždění se odečítá z času masáže',
    ],
  },
  about: {
    heading: 'Ke každému přistupuji jako k jedinečné bytosti',
    role: 'terapeutka a masérka',
    // Bound by hand: the number stays with its noun.
    experience: 'Více než 16\u00a0let zkušeností a\u00a01\u00a0500\u00a0spokojených\u00a0klientů',
    text: 'Ráda bych, abyste se mnou zapomněli na každodenní starosti a užili si chvíli určenou jen a jen Vám',
    portraitAlt: `${PRACTITIONER.name} s rukama na dece masážního lehátka`,
    credentialsHeading: 'Vzdělání a praxe',
    education: {
      heading: 'Vzdělání',
      items: [
        'Magisterské studium ošetřovatelství na VŠZaSP sv. Alžbety v Bratislavě',
        'Specializace v oboru geriatrie',
      ],
    },
    practice: {
      heading: 'Praxe',
      items: [
        'Dlouholetá masérka pro zdravotnictví a terapeutka',
        'Učitelka zdravotnických předmětů',
        'Lektorka v sociální sféře',
        'Zkušenosti se zařízeními sociální a zdravotní péče',
        'Zajišťuji zdravotní dozor a první pomoc na akcích',
      ],
    },
  },
  vouchers: {
    heading: 'Dárkové poukazy',
    description:
      'Darujte svým blízkým chvíle plné relaxace a pohody. Hodnotu poukazu si zvolíte sami a využít jej lze na všechny služby',
    cta: 'Objednat dárkový poukaz',
    whatsappMessage: 'Dobrý den, mám zájem o dárkový poukaz',
    imageAlt: 'Tištěný dárkový poukaz salonu',
  },
  contact: {
    heading: 'Těším se na Vaši návštěvu',
    contactHeading: 'Kontakt',
    whatsappCta: 'Napsat na WhatsApp',
    whatsappMessage: 'Dobrý den, chtěl(a) bych se informovat o masáži',
    openingHoursHeading: 'Otevírací doba',
    openingHours: [
      { day: 'Po–Pá', hours: '15:00–21:00' },
      { day: 'So', hours: 'dle objednání' },
      { day: 'Ne', hours: 'zavřeno' },
    ],
    openInMaps: 'Otevřít v mapách',
    showMap: 'Zobrazit mapu',
    mapNote: 'Mapu načte Google až po kliknutí',
    mapTitle: 'Mapa: Pohlazení po těle a duši, Hodonín',
    doorAlt: 'Vstup do studia: dveře, věšák a přezůvky',
  },
  footer: {
    cityLabel: 'Hodonín',
    icoLabel: 'IČO',
    ico: BUSINESS.ico,
    analyticsDisclosure: 'Anonymní statistiky návštěvnosti, bez cookies',
    facebook: 'Facebook',
    instagram: 'Instagram',
  },
}

/** WhatsApp chat with the salon, the message prefilled. */
export const whatsappUrl = (message: string) =>
  `https://wa.me/${siteContent.brand.phoneDigits}?text=${encodeURIComponent(message)}`
