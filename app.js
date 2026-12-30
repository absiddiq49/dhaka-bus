(() => {
  'use strict';

  const STOPS = window.DHAKA_STOPS || [];
  const BASE_ROUTES = window.DHAKA_ROUTES || [];
  const POPULAR = window.POPULAR_ROUTES || [];

  const STORAGE_KEYS = {
    lang: 'dhakabus_lang',
    theme: 'dhakabus_theme',
    saved: 'dhakabus_saved_routes',
    reports: 'dhakabus_community_reports',
    customBuses: 'dhakabus_custom_buses'
  };

  function readJSON(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  }

  let customBuses = readJSON(STORAGE_KEYS.customBuses, []);
  let ROUTES = [...BASE_ROUTES, ...customBuses];
  let routeMap = new Map(ROUTES.map((r) => [r.id, r]));
  const stopMap = new Map(STOPS.map((s) => [s.id, s]));
  let newBusSelectedStops = [];

  function syncRoutes() {
    ROUTES = [...BASE_ROUTES, ...customBuses];
    routeMap = new Map(ROUTES.map((r) => [r.id, r]));
    updateStatsBadges();
  }

  function updateStatsBadges() {
    const badge = document.getElementById('routeCountBadge');
    const foot = document.getElementById('footerStats');
    if (badge) badge.textContent = state.lang === 'bn' ? `${ROUTES.length} রুট` : `${ROUTES.length} routes`;
    if (foot) foot.textContent = state.lang === 'bn' ? `${STOPS.length} স্টপেজ • ${ROUTES.length} রুট` : `${STOPS.length} stops • ${ROUTES.length} routes`;
  }

  const BRTA_RATE_PER_KM = 2.45;
  const MIN_BUS_FARE = 10;
  const METRO_RATE_PER_KM = 5.0;
  const MIN_METRO_FARE = 20;

  const ICONS = {
    bus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="14" rx="3"/><path d="M4 11h16M8 18v2M16 18v2"/><circle cx="8" cy="14.5" r="1"/><circle cx="16" cy="14.5" r="1"/></svg>',
    metro: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14M9 17l-2 4M15 17l2 4"/><circle cx="9" cy="13.5" r="1"/><circle cx="15" cy="13.5" r="1"/></svg>',
    swap: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3l4 4-4 4"/><path d="M20 7H4"/><path d="M8 21l-4-4 4-4"/><path d="M4 17h16"/></svg>',
    bookmark: (filled) => `<svg width="15" height="15" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
    chat: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    list: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
    flag: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>',
    shield: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>'
  };

  let state = {
    lang: localStorage.getItem(STORAGE_KEYS.lang) || 'bn',
    theme: localStorage.getItem(STORAGE_KEYS.theme) || 'light',
    view: 'search',
    fromId: null,
    toId: null,
    studentMode: false,
    resultFilter: 'all',
    busTypeFilter: 'all',
    currentResults: [],
    saved: readJSON(STORAGE_KEYS.saved, []),
    reports: readJSON(STORAGE_KEYS.reports, {})
  };

  const I18N = {
    bn: {
      brandSub: 'রুট • ভাড়া • মেট্রো',
      navSearch: 'রুট খুঁজুন',
      navBuses: 'সব বাস',
      navMetro: 'মেট্রো ও ক্যালকুলেটর',
      navSaved: 'সেভড',
      mNavSearch: 'খুঁজুন',
      mNavBuses: 'সব বাস',
      mNavMetro: 'মেট্রো/ভাড়া',
      mNavSaved: 'সেভড',
      heroTitle: 'ঢাকার কোন বাস কোথায় যায়, আসল ভাড়া কত?',
      heroDesc: 'বাংলা, English বা Banglish-এ স্টপেজ লিখুন — BRTA ভাড়া, বাস্তব ভাড়া, স্টুডেন্ট হাফ ও মেট্রো রেল কম্বো এক জায়গায়।',
      fromPlaceholder: 'কোথা থেকে? (যেমন: মিরপুর ১০ / mirpur 10)',
      toPlaceholder: 'কোথায় যাবেন? (যেমন: মতিঝিল / motijheel)',
      studentMode: 'স্টুডেন্ট হাফ ভাড়া',
      searchBtn: 'বাস ও ভাড়া দেখুন',
      popularLabel: 'জনপ্রিয় রুট:',
      saveRoute: 'সেভ করুন',
      savedRoute: 'সেভড আছে',
      shareRoute: 'শেয়ার',
      filterAll: 'সব অপশন',
      filterCheapest: 'কম ভাড়া',
      filterFastest: 'দ্রুততম',
      filterMetro: 'শুধু মেট্রো',
      filterTransfer: '১-ট্রান্সফার কম্বো',
      tip1Title: 'BRTA বনাম বাস্তব ভাড়া',
      tip1Desc: 'কাগজের চার্ট আর কন্ডাক্টরের বাস্তব ভাড়া পাশাপাশি দেখুন এবং বেশি নিলে রিপোর্ট করুন।',
      tip2Title: 'বাস + মেট্রো ১-ট্রান্সফার',
      tip2Desc: 'সরাসরি বাস না থাকলে কোথায় নামবেন এবং কোন বাস বা মেট্রোতে উঠবেন তা সহজেই দেখুন।',
      tip3Title: 'কমিউনিটি লাইভ আপডেট',
      tip3Desc: 'কোন রুটে এখন জ্যাম, বাস কম বা বাড়তি ভাড়া নেওয়া হচ্ছে—যাত্রীদের রিপোর্টে সব তাজা থাকে।',
      allBusesTitle: 'ঢাকার সকল বাস ও রুট লিস্ট',
      allBusesDesc: 'বাসের নাম বা এলাকার নাম লিখে ফিল্টার করুন। যেকোনো কার্ডে ট্যাপ করে সব স্টপেজ দেখুন।',
      typeAll: 'সব',
      typeLocal: 'লোকাল',
      typeSeating: 'সিটিং / গেটলক',
      typeBrtc: 'BRTC / ট্রাস্ট',
      typeMetro: 'মেট্রো রেল',
      calcBadge: 'তাৎক্ষণিক যাচাই',
      calcTitle: 'BRTA বাস ভাড়া ক্যালকুলেটর',
      calcDesc: 'কন্ডাক্টরের সাথে ভাড়া নিয়ে তর্ক হলে সাথে সাথে দূরত্ব (কিমি) দিয়ে আসল ভাড়া মিলিয়ে নিন।',
      distanceLabel: 'দূরত্ব (কিলোমিটার)',
      brtaRateLabel: 'BRTA নির্ধারিত (~৳2.45/কিমি)',
      studentRateLabel: 'স্টুডেন্ট হাফ (ID সহ)',
      typicalRealLabel: 'সিটিং / বাস্তব আনুমানিক',
      metroCalcTitle: 'মেট্রো রেল (MRT Line-6) ভাড়া',
      metroSingleLabel: 'সিঙ্গেল টিকিট (~৳5/কিমি)',
      metroPassLabel: 'MRT / Rapid Pass (১০% ছাড়)',
      metroStationCalcLabel: 'স্টেশন দিয়ে মেট্রো ভাড়া যাচাই করুন:',
      disputeTitle: 'যাত্রী অধিকার নোট:',
      disputeBody: 'সর্বনিম্ন বাস ভাড়া ৳১০। স্টুডেন্ট হাফ ভাড়ার জন্য বৈধ শিক্ষাপ্রতিষ্ঠানের আইডি কার্ড সাথে রাখা জরুরি। অতিরিক্ত ভাড়া চাইলে BRTA বা ৯৯৯-এ অভিযোগ জানানো যায়।',
      metroTitle: 'ঢাকা মেট্রো রেল স্টেশন তালিকা',
      metroDesc: 'উত্তরা উত্তর → মতিঝিল (২০.১ কিমি • আনুমানিক সময় ৩২–৩৫ মিনিট)। MRT/Rapid Pass-এ ১০% ছাড়।',
      savedTitle: 'সেভ করা প্রতিদিনের রুট',
      savedDesc: 'আপনার ব্রাউজারে সেভ থাকে — ইন্টারনেট স্লো থাকলেও এক ক্লিকে খুলে যাবে।',
      disclaimer: 'ডিসক্লেইমার: এখানে দেখানো রুট ও ভাড়ার হিসাব BRTA রেট ও প্রচলিত ঢাকা সিটি রুটের ওপর ভিত্তি করে আনুমানিক তথ্য। বাস্তব ভাড়া ও রুট সময়ে সময়ে পরিবর্তিত হতে পারে — ইউজার রিপোর্ট দিয়ে আপডেট রাখুন।',
      reportTitle: 'ভাড়া বা লাইভ আপডেট রিপোর্ট করুন',
      reportStatusLabel: 'এখন এই রুটের অবস্থা কেমন?',
      stNormal: 'স্বাভাবিক (বাস পাওয়া যাচ্ছে)',
      stTraffic: 'তীব্র জ্যাম / দেরি হচ্ছে',
      stLow: 'বাস কম / ভিড় বেশি',
      stIssue: 'রুট পরিবর্তন / বন্ধ',
      reportFareLabel: 'আপনি বাস্তবে কত ভাড়া দিলেন? (ঐচ্ছিক, ৳)',
      reportNoteLabel: 'ছোট টিপস (ঐচ্ছিক)',
      submitReport: 'রিপোর্ট সেভ করুন',
      addBusBtn: '＋ নতুন বাস যোগ করুন',
      addBusTitle: 'নতুন/মিসিং বাস যোগ করুন',
      addBusSub: 'যে বাস এখানে নেই, তার রুট যোগ করলে সাথে সাথে সার্চে দেখাবে।',
      newBusNameLabel: 'বাসের নাম (বাংলা বা English) *',
      newBusTypeLabel: 'বাসের ধরন',
      newBusStopsLabel: 'স্টপেজ নির্বাচন করুন (ক্রমানুসারে কমপক্ষে ২টি) *',
      newBusNoteLabel: 'সংক্ষিপ্ত নোট / টিপস (ঐচ্ছিক)',
      saveNewBusBtn: 'বাসটি সেভ করুন',
      footerTagline: 'ঢাকার যাত্রীদের জন্য সহজ বাস রুট, BRTA বনাম বাস্তব ভাড়া এবং মেট্রো রেল কম্বো গাইড।',
      footerLocation: 'ঢাকা, বাংলাদেশ',
      footerQuickLinks: 'দ্রুত লিংক',
      footerOfficial: 'জরুরি ও সরকারি তথ্য',
      footerEmergency: 'জাতীয় জরুরি সেবা: 999',
      footerCopy: '© 2026–2027 DhakaBus • ঢাকার যাত্রীদের সুবিধার্থে নির্মিত',
      fareCardTitle: 'BRTA ভাড়া যাচাই কার্ড',
      fareCardSub: 'বাসের ভেতরে যেকোনো সময় কন্ডাক্টরকে দেখাতে পারবেন'
    },
    en: {
      brandSub: 'Routes • Fares • Metro',
      navSearch: 'Find Route',
      navBuses: 'All Buses',
      navMetro: 'Metro & Calculator',
      navSaved: 'Saved',
      mNavSearch: 'Search',
      mNavBuses: 'Buses',
      mNavMetro: 'Metro/Fare',
      mNavSaved: 'Saved',
      heroTitle: 'Which Dhaka bus goes where & what is the real fare?',
      heroDesc: 'Search stops in Bangla, English, or Banglish — compare BRTA fare, actual charged fare, student half fare, and Metro Rail combos.',
      fromPlaceholder: 'From where? (e.g., Mirpur 10 / মিরপুর ১০)',
      toPlaceholder: 'Where to? (e.g., Motijheel / মতিঝিল)',
      studentMode: 'Student Half Fare',
      searchBtn: 'Find Buses & Fares',
      popularLabel: 'Popular routes:',
      saveRoute: 'Save',
      savedRoute: 'Saved',
      shareRoute: 'Share',
      filterAll: 'All Options',
      filterCheapest: 'Cheapest',
      filterFastest: 'Fastest',
      filterMetro: 'Metro Only',
      filterTransfer: '1-Transfer Combos',
      tip1Title: 'BRTA vs Real Fare',
      tip1Desc: 'See official distance fares alongside typical conductor charges and report overcharging.',
      tip2Title: 'Bus + Metro 1-Transfer',
      tip2Desc: 'When no direct bus exists, see exactly where to switch and which combo saves time.',
      tip3Title: 'Community Live Updates',
      tip3Desc: 'Stay aware of heavy traffic, low bus frequency, or route issues reported by commuters.',
      allBusesTitle: 'All Dhaka Buses & Routes',
      allBusesDesc: 'Filter by bus name or area. Tap any card to inspect the full stop-by-stop timeline.',
      typeAll: 'All',
      typeLocal: 'Local',
      typeSeating: 'Seating / Gate-lock',
      typeBrtc: 'BRTC / Trust',
      typeMetro: 'Metro Rail',
      calcBadge: 'Instant Check',
      calcTitle: 'BRTA Bus Fare Calculator',
      calcDesc: 'Quickly verify the official distance-based fare when arguing over ticket prices.',
      distanceLabel: 'Distance (km)',
      brtaRateLabel: 'BRTA Official (~৳2.45/km)',
      studentRateLabel: 'Student Half (with ID)',
      typicalRealLabel: 'Seating / Typical Real',
      metroCalcTitle: 'Metro Rail (MRT Line-6) Fare',
      metroSingleLabel: 'Single Ticket (~৳5/km)',
      metroPassLabel: 'MRT / Rapid Pass (10% off)',
      metroStationCalcLabel: 'Check exact station-to-station fare:',
      disputeTitle: 'Passenger Rights Note:',
      disputeBody: 'Minimum city bus fare is ৳10. Carry a valid student ID for half fare. Overcharging can be reported to BRTA or 999.',
      metroTitle: 'Dhaka Metro Rail Stations',
      metroDesc: 'Uttara North → Motijheel (20.1 km • ~32–35 min). 10% off with MRT/Rapid Pass.',
      savedTitle: 'Saved Daily Routes',
      savedDesc: 'Stored locally in your browser — opens instantly even on slow connections.',
      disclaimer: 'Disclaimer: Routes and fares shown here are curated estimates based on BRTA distance guidelines and typical Dhaka services. Verify locally and submit reports to keep data fresh.',
      reportTitle: 'Report Real Fare or Live Status',
      reportStatusLabel: 'How is this route right now?',
      stNormal: 'Normal (Buses available)',
      stTraffic: 'Heavy Traffic / Delayed',
      stLow: 'Low Frequency / Crowded',
      stIssue: 'Route Changed / Closed',
      reportFareLabel: 'Actual fare you paid (optional, ৳)',
      reportNoteLabel: 'Short commuter tip (optional)',
      submitReport: 'Save Report',
      addBusBtn: '+ Add Missing Bus',
      addBusTitle: 'Add a Missing Bus',
      addBusSub: 'Add any missing bus route and it will appear instantly in search results.',
      newBusNameLabel: 'Bus name (Bangla or English) *',
      newBusTypeLabel: 'Service type',
      newBusStopsLabel: 'Select stops in order (min 2) *',
      newBusNoteLabel: 'Short note / tip (optional)',
      saveNewBusBtn: 'Save Bus',
      footerTagline: 'Easy local bus routes, BRTA vs real fare comparison, and Metro Rail combos for Dhaka commuters.',
      footerLocation: 'Dhaka, Bangladesh',
      footerQuickLinks: 'Quick Links',
      footerOfficial: 'Emergency & Official Info',
      footerEmergency: 'National Emergency: 999',
      footerCopy: '© 2026–2027 DhakaBus • Built for Dhaka commuters',
      fareCardTitle: 'BRTA Fare Verification Card',
      fareCardSub: 'Show this card anytime to verify official distance-based fare'
    }
  };

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.bn[key] || key;
  }

  function stopName(id) {
    const s = stopMap.get(id);
    if (!s) return id;
    return state.lang === 'bn' ? s.bn : s.en;
  }

  function routeName(route) {
    return state.lang === 'bn' ? route.nameBn : route.nameEn;
  }

  function typeLabel(type) {
    const map = {
      bn: { local: 'লোকাল', seating: 'সিটিং / গেটলক', brtc: 'BRTC / ট্রাস্ট', metro: 'মেট্রো রেল' },
      en: { local: 'Local', seating: 'Seating', brtc: 'BRTC / Trust', metro: 'Metro Rail' }
    };
    return map[state.lang][type] || type;
  }

  function statusInfo(status) {
    const map = {
      bn: {
        normal: '● স্বাভাবিক',
        traffic: '● জ্যাম / দেরি',
        low: '● বাস কম',
        issue: '● রুট সমস্যা'
      },
      en: {
        normal: '● Normal',
        traffic: '● Heavy Traffic',
        low: '● Low Frequency',
        issue: '● Route Issue'
      }
    };
    return map[state.lang][status] || map[state.lang].normal;
  }

  function getRouteCommunityData(routeId) {
    const base = routeMap.get(routeId);
    const rep = state.reports[routeId];
    return {
      status: (rep && rep.status) || base.status || 'normal',
      tip: rep && rep.note ? rep.note : '',
      fares: (rep && Array.isArray(rep.fares)) ? rep.fares : [],
      updatedAt: rep && rep.updatedAt ? rep.updatedAt : null
    };
  }

  function roundTo5(n) {
    return Math.round(n / 5) * 5;
  }

  function computeFares(route, km) {
    const dist = Math.max(0.5, Number(km.toFixed(1)));
    if (route.type === 'metro') {
      const raw = Math.max(MIN_METRO_FARE, Math.ceil((dist * METRO_RATE_PER_KM) / 10) * 10);
      const fare = Math.min(100, raw);
      const passFare = Math.round(fare * 0.9);
      return {
        km: dist,
        brta: fare,
        real: fare,
        student: passFare,
        passLabel: state.lang === 'bn' ? 'MRT পাস' : 'MRT Pass',
        votes: 0
      };
    }

    const brtaRaw = Math.max(MIN_BUS_FARE, Math.round(dist * BRTA_RATE_PER_KM));
    const brta = Math.max(MIN_BUS_FARE, brtaRaw);
    const defaultReal = Math.max(brta, roundTo5(brta + (route.fareMarkup || 0)));
    const student = Math.max(MIN_BUS_FARE, Math.round(brta * 0.5));

    const comm = getRouteCommunityData(route.id);
    let real = defaultReal;
    if (comm.fares.length > 0) {
      const avg = comm.fares.reduce((a, b) => a + b, 0) / comm.fares.length;
      real = Math.round((defaultReal + avg) / 2);
    }

    return {
      km: dist,
      brta,
      real,
      student,
      passLabel: state.lang === 'bn' ? 'স্টুডেন্ট হাফ' : 'Student Half',
      votes: comm.fares.length
    };
  }

  function estimateMinutes(route, km) {
    const speed = route.avgSpeedKmh || 12;
    const baseWait = route.type === 'metro' ? 4 : 6;
    return Math.max(5, Math.round((km / speed) * 60 + baseWait));
  }

  function findLeg(route, fromId, toId) {
    const i1 = route.stops.findIndex((s) => s.id === fromId);
    const i2 = route.stops.findIndex((s) => s.id === toId);
    if (i1 === -1 || i2 === -1 || i1 === i2) return null;
    const km = Math.abs(route.stops[i2].km - route.stops[i1].km);
    const slice = i1 < i2
      ? route.stops.slice(i1, i2 + 1)
      : route.stops.slice(i2, i1 + 1).reverse();
    const fares = computeFares(route, km);
    const minutes = estimateMinutes(route, km);
    return {
      route,
      fromId,
      toId,
      stops: slice,
      stopCount: slice.length - 1,
      km: fares.km,
      fares,
      minutes
    };
  }

  function searchRoutes(fromId, toId) {
    const direct = [];
    for (const route of ROUTES) {
      const leg = findLeg(route, fromId, toId);
      if (leg) {
        direct.push({
          kind: 'direct',
          legs: [leg],
          totalKm: leg.km,
          totalBrta: leg.fares.brta,
          totalReal: leg.fares.real,
          totalStudent: leg.fares.student,
          totalMinutes: leg.minutes,
          hasMetro: route.type === 'metro'
        });
      }
    }

    // 1-transfer combos (prioritizing Metro or short total distance)
    const fromRoutes = ROUTES.filter((r) => r.stops.some((s) => s.id === fromId));
    const toRoutes = ROUTES.filter((r) => r.stops.some((s) => s.id === toId));
    const combos = [];
    const seen = new Set();

    for (const r1 of fromRoutes) {
      for (const r2 of toRoutes) {
        if (r1.id === r2.id) continue;
        // find best transfer stop minimizing total km
        let best = null;
        for (const s1 of r1.stops) {
          if (s1.id === fromId || s1.id === toId) continue;
          const s2 = r2.stops.find((x) => x.id === s1.id);
          if (!s2) continue;
          const l1 = findLeg(r1, fromId, s1.id);
          const l2 = findLeg(r2, s1.id, toId);
          if (!l1 || !l2) continue;
          const totalKm = Number((l1.km + l2.km).toFixed(1));
          const key = `${r1.id}>${r2.id}`;
          if (!best || totalKm < best.totalKm) {
            best = {
              key,
              kind: 'transfer',
              transferStop: s1.id,
              legs: [l1, l2],
              totalKm,
              totalBrta: l1.fares.brta + l2.fares.brta,
              totalReal: l1.fares.real + l2.fares.real,
              totalStudent: l1.fares.student + l2.fares.student,
              totalMinutes: l1.minutes + l2.minutes + 6,
              hasMetro: r1.type === 'metro' || r2.type === 'metro'
            };
          }
        }
        if (best && !seen.has(best.key)) {
          // filter out wildly inefficient detours compared to direct
          const minDirectKm = direct.length ? Math.min(...direct.map((d) => d.totalKm)) : Infinity;
          if (direct.length === 0 || best.totalKm <= minDirectKm * 1.38 || best.hasMetro) {
            seen.add(best.key);
            combos.push(best);
          }
        }
      }
    }

    // Keep top combos sorted by speed (with metro preference) then distance
    // Skip redundant combos when direct Metro already exists between origin and destination
    const hasDirectMetro = direct.some((d) => d.hasMetro);
    const filteredCombos = hasDirectMetro
      ? combos.filter((c) => !c.hasMetro)
      : combos;
    filteredCombos.sort((a, b) => (a.totalMinutes - b.totalMinutes) || (a.totalKm - b.totalKm));
    const topCombos = filteredCombos.slice(0, direct.length ? 4 : 8);

    return [...direct, ...topCombos];
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const moon = document.getElementById('themeIconMoon');
    const sun = document.getElementById('themeIconSun');
    if (moon && sun) {
      moon.style.display = state.theme === 'dark' ? 'none' : 'block';
      sun.style.display = state.theme === 'dark' ? 'block' : 'none';
    }
  }

  function applyLanguage() {
    document.documentElement.lang = state.lang;
    document.getElementById('langToggle').textContent = state.lang === 'bn' ? 'EN' : 'বাংলা';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = t(key);
    });
    document.getElementById('fromInput').placeholder = t('fromPlaceholder');
    document.getElementById('toInput').placeholder = t('toPlaceholder');
    document.getElementById('busFilterInput').placeholder =
      state.lang === 'bn' ? 'বাস বা এলাকা খুঁজুন...' : 'Search bus or area...';
    if (state.fromId) document.getElementById('fromInput').value = stopName(state.fromId);
    if (state.toId) document.getElementById('toInput').value = stopName(state.toId);
    renderPopularChips();
    renderMetroStationList();
    populateMetroCalcSelects();
    updateCalculator();
    populateStopSelect();
    updateStatsBadges();
    renderAllBuses();
    renderSaved();
    if (state.currentResults.length && state.fromId && state.toId) {
      renderResults();
    }
  }

  function switchView(viewName) {
    state.view = viewName;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    document.getElementById(`view-${viewName}`).classList.add('active');
    document.querySelectorAll('.nav-tab, .bottom-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === viewName);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* Fuzzy Stop Matching */
  function matchStops(query) {
    const q = query.trim().toLowerCase();
    if (!q) return STOPS.slice(0, 10);
    return STOPS.filter((s) => {
      if (s.bn.toLowerCase().includes(q)) return true;
      if (s.en.toLowerCase().includes(q)) return true;
      return s.aliases.some((a) => a.toLowerCase().includes(q));
    }).slice(0, 8);
  }

  function setupAutocomplete(inputId, dropdownId, onSelect) {
    const input = document.getElementById(inputId);
    const dd = document.getElementById(dropdownId);
    const group = input.closest('.input-group');

    function render(items) {
      if (!items.length) {
        dd.classList.remove('open');
        dd.innerHTML = '';
        return;
      }
      dd.innerHTML = items
        .map(
          (s) =>
            `<div class="ac-item" data-id="${s.id}">
              <span>${state.lang === 'bn' ? s.bn : s.en}</span>
              <span class="ac-sub">${state.lang === 'bn' ? s.en : s.bn}</span>
            </div>`
        )
        .join('');
      dd.classList.add('open');
    }

    input.addEventListener('focus', () => {
      render(matchStops(input.value));
    });
    input.addEventListener('input', () => {
      group.classList.toggle('has-val', input.value.length > 0);
      if (!input.value.trim()) onSelect(null);
      render(matchStops(input.value));
    });
    dd.addEventListener('mousedown', (e) => {
      const item = e.target.closest('.ac-item');
      if (!item) return;
      const id = item.dataset.id;
      onSelect(id);
      input.value = stopName(id);
      group.classList.add('has-val');
      dd.classList.remove('open');
    });
    input.addEventListener('blur', () => {
      setTimeout(() => dd.classList.remove('open'), 150);
    });
  }

  function renderPopularChips() {
    const wrap = document.getElementById('popularChips');
    wrap.innerHTML = POPULAR.map(
      (p) =>
        `<button type="button" class="route-chip" data-from="${p.from}" data-to="${p.to}">
          ${stopName(p.from)} → ${stopName(p.to)}
        </button>`
    ).join('');
  }

  function executeSearch(fromId, toId) {
    if (!fromId || !toId) {
      showToast(state.lang === 'bn' ? 'দয়া করে শুরু ও গন্তব্য স্টপেজ সিলেক্ট করুন' : 'Please select both origin and destination');
      return;
    }
    if (fromId === toId) {
      showToast(state.lang === 'bn' ? 'শুরু ও গন্তব্য একই হতে পারে না' : 'Origin and destination cannot be the same');
      return;
    }
    state.fromId = fromId;
    state.toId = toId;
    document.getElementById('fromInput').value = stopName(fromId);
    document.getElementById('toInput').value = stopName(toId);
    document.getElementById('fromInput').closest('.input-group').classList.add('has-val');
    document.getElementById('toInput').closest('.input-group').classList.add('has-val');

    state.currentResults = searchRoutes(fromId, toId);
    state.resultFilter = 'all';
    document.querySelectorAll('#resultsSection .filter-chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.filter === 'all');
    });

    document.getElementById('homeTips').style.display = 'none';
    const resultsEl = document.getElementById('resultsSection');
    resultsEl.style.display = 'block';
    updateSaveButton();
    renderResults();
    // Scroll directly to the bus list so users immediately see results without scrolling manually
    requestAnimationFrame(() => {
      resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function isRoutePairSaved(fromId, toId) {
    return state.saved.some((s) => s.from === fromId && s.to === toId);
  }

  function updateSaveButton() {
    const btn = document.getElementById('saveSearchBtn');
    const saved = isRoutePairSaved(state.fromId, state.toId);
    btn.classList.toggle('saved', saved);
    btn.innerHTML = `${ICONS.bookmark(saved)} <span>${saved ? t('savedRoute') : t('saveRoute')}</span>`;
  }

  function renderResults() {
    const title = document.getElementById('resultsTitle');
    const sub = document.getElementById('resultsSubtitle');
    const list = document.getElementById('resultsList');

    title.textContent = `${stopName(state.fromId)} → ${stopName(state.toId)}`;

    let items = [...state.currentResults];
    if (state.resultFilter === 'metro') {
      items = items.filter((r) => r.hasMetro);
    } else if (state.resultFilter === 'transfer') {
      items = items.filter((r) => r.kind === 'transfer');
    } else if (state.resultFilter === 'cheapest') {
      items.sort((a, b) => {
        const fa = state.studentMode ? a.totalStudent : a.totalReal;
        const fb = state.studentMode ? b.totalStudent : b.totalReal;
        return fa - fb;
      });
    } else if (state.resultFilter === 'fastest') {
      items.sort((a, b) => a.totalMinutes - b.totalMinutes);
    } else {
      // default: direct first, metro/fastest prioritized
      items.sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'direct' ? -1 : 1;
        return a.totalMinutes - b.totalMinutes;
      });
    }

    sub.textContent =
      state.lang === 'bn'
        ? `${items.length}টি অপশন পাওয়া গেছে • ${state.studentMode ? 'স্টুডেন্ট হাফ / MRT পাস চালু' : 'সাধারণ যাত্রী ভাড়া'}`
        : `${items.length} option(s) found • ${state.studentMode ? 'Student half / MRT Pass mode' : 'Regular fare mode'}`;

    if (!items.length) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon-wrap">${ICONS.bus}</div>
          <h3>${state.lang === 'bn' ? 'এই ফিল্টারে কোনো রুট পাওয়া যায়নি' : 'No routes match this filter'}</h3>
          <p>${state.lang === 'bn' ? '“সব অপশন” ট্যাবে গিয়ে ১-ট্রান্সফার কম্বো দেখুন।' : 'Try switching to “All Options” to view 1-transfer combos.'}</p>
        </div>`;
      return;
    }

    list.innerHTML = items.map((item, idx) => renderResultCard(item, idx)).join('');
  }

  function renderResultCard(item, idx) {
    const primaryFare = state.studentMode ? item.totalStudent : item.totalReal;
    if (item.kind === 'direct') {
      const leg = item.legs[0];
      const r = leg.route;
      const comm = getRouteCommunityData(r.id);
      const previewStops = leg.stops.map((s) => stopName(s.id)).join(' → ');
      const iconGlyph = r.type === 'metro' ? ICONS.metro : ICONS.bus;
      return `
        <article class="route-card ${r.type === 'metro' ? 'is-metro' : ''}">
          <div class="route-card-top">
            <div class="bus-identity">
              <div class="bus-icon-box" style="background:${r.color}">${iconGlyph}</div>
              <div>
                <h3 class="bus-name">${routeName(r)}</h3>
                <div class="tag-row">
                  <span class="tag tag-${r.type}">${typeLabel(r.type)}</span>
                  <span class="tag tag-status-${comm.status}">${statusInfo(comm.status)}</span>
                </div>
                <div class="meta-line">
                  ${leg.km} km • ~${leg.minutes} ${state.lang === 'bn' ? 'মিনিট' : 'min'} • ${leg.stopCount} ${state.lang === 'bn' ? 'স্টপেজ' : 'stops'}
                </div>
              </div>
            </div>
            <div class="fare-box">
              <div class="fare-main">৳${primaryFare}</div>
              <div class="fare-sub">${state.studentMode ? leg.fares.passLabel : (r.type === 'metro' ? 'MRT-6' : (state.lang === 'bn' ? 'বাস্তব আনুমানিক' : 'Est. real'))}</div>
            </div>
          </div>

          <div class="fare-grid">
            <div class="fare-pill">
              <span class="fare-pill-label">${state.lang === 'bn' ? 'BRTA চার্ট' : 'BRTA'}</span>
              <span class="fare-pill-val">৳${leg.fares.brta}</span>
            </div>
            <div class="fare-pill is-accent">
              <span class="fare-pill-label">${state.lang === 'bn' ? 'বাস্তব' : 'Real'}${leg.fares.votes ? ` (${leg.fares.votes})` : ''}</span>
              <span class="fare-pill-val">৳${leg.fares.real}</span>
            </div>
            <div class="fare-pill">
              <span class="fare-pill-label">${leg.fares.passLabel}</span>
              <span class="fare-pill-val">৳${leg.fares.student}</span>
            </div>
          </div>

          ${comm.tip ? `<div class="user-tip tip-inline">${ICONS.chat}<span>${escapeHtml(comm.tip)}</span></div>` : ''}

          <div class="route-stops-preview">${previewStops}</div>

          <div class="card-actions">
            <button class="ghost-btn" data-action="fare-card" data-route="${r.id}" data-from="${leg.fromId}" data-to="${leg.toId}">
              ${ICONS.shield} ${state.lang === 'bn' ? 'ভাড়া কার্ড' : 'Fare Card'}
            </button>
            <button class="ghost-btn" data-action="details" data-route="${r.id}" data-from="${leg.fromId}" data-to="${leg.toId}">
              ${ICONS.list} ${state.lang === 'bn' ? 'সব স্টপেজ' : 'Stops'}
            </button>
            <button class="ghost-btn" data-action="report" data-route="${r.id}">
              ${ICONS.flag} ${state.lang === 'bn' ? 'রিপোর্ট' : 'Report'}
            </button>
          </div>
        </article>`;
    }

    // 1-transfer combo card
    const [l1, l2] = item.legs;
    const f1 = state.studentMode ? l1.fares.student : l1.fares.real;
    const f2 = state.studentMode ? l2.fares.student : l2.fares.real;
    return `
      <article class="route-card">
        <span class="transfer-badge">⇄ ${state.lang === 'bn' ? `১-ট্রান্সফার: ${stopName(item.transferStop)}-এ বদলান` : `1 Transfer at ${stopName(item.transferStop)}`}</span>
        <div class="route-card-top">
          <div class="bus-identity">
            <div class="bus-icon-box" style="background:linear-gradient(135deg, ${l1.route.color}, ${l2.route.color})">${ICONS.swap}</div>
            <div>
              <h3 class="bus-name">${routeName(l1.route)} + ${routeName(l2.route)}</h3>
              <div class="meta-line">
                ${item.totalKm} km • ~${item.totalMinutes} ${state.lang === 'bn' ? 'মিনিট (বদলসহ)' : 'min (incl. transfer)'}
              </div>
            </div>
          </div>
          <div class="fare-box">
            <div class="fare-main">৳${primaryFare}</div>
            <div class="fare-sub">${state.lang === 'bn' ? 'মোট আনুমানিক' : 'Total est.'}</div>
          </div>
        </div>

        <div class="transfer-legs">
          <div class="transfer-leg">
            <span class="leg-num" style="background:${l1.route.color}">1</span>
            <div class="leg-body">
              <div class="leg-top">
                <span class="leg-name">${routeName(l1.route)}</span>
                <span class="leg-fare">৳${f1}</span>
              </div>
              <div class="leg-path">${stopName(l1.fromId)} → ${stopName(l1.toId)}</div>
            </div>
          </div>
          <div class="transfer-leg">
            <span class="leg-num" style="background:${l2.route.color}">2</span>
            <div class="leg-body">
              <div class="leg-top">
                <span class="leg-name">${routeName(l2.route)}</span>
                <span class="leg-fare">৳${f2}</span>
              </div>
              <div class="leg-path">${stopName(l2.fromId)} → ${stopName(l2.toId)}</div>
            </div>
          </div>
        </div>

        <div class="card-actions">
          <button class="ghost-btn" data-action="details" data-route="${l1.route.id}" data-from="${l1.fromId}" data-to="${l1.toId}">
            ${routeName(l1.route)}
          </button>
          <button class="ghost-btn" data-action="details" data-route="${l2.route.id}" data-from="${l2.fromId}" data-to="${l2.toId}">
            ${routeName(l2.route)}
          </button>
        </div>
      </article>`;
  }

  function renderAllBuses() {
    const grid = document.getElementById('allBusesGrid');
    const q = (document.getElementById('busFilterInput').value || '').trim().toLowerCase();

    const filtered = ROUTES.filter((r) => {
      if (state.busTypeFilter !== 'all' && r.type !== state.busTypeFilter) return false;
      if (!q) return true;
      if (r.nameBn.toLowerCase().includes(q) || r.nameEn.toLowerCase().includes(q)) return true;
      return r.stops.some((st) => {
        const s = stopMap.get(st.id);
        return s && (s.bn.toLowerCase().includes(q) || s.en.toLowerCase().includes(q) || s.aliases.some((a) => a.includes(q)));
      });
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state"><h3>${state.lang === 'bn' ? 'কোনো বাস পাওয়া যায়নি' : 'No buses found'}</h3></div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((r) => {
        const comm = getRouteCommunityData(r.id);
        const start = stopName(r.stops[0].id);
        const end = stopName(r.stops[r.stops.length - 1].id);
        return `
          <article class="route-card ${r.type === 'metro' ? 'is-metro' : ''}">
            <div class="route-card-top">
              <div class="bus-identity">
                <div class="bus-icon-box" style="background:${r.color}">${r.type === 'metro' ? ICONS.metro : ICONS.bus}</div>
                <div>
                  <h3 class="bus-name">${routeName(r)}</h3>
                  <div class="tag-row">
                    <span class="tag tag-${r.type}">${typeLabel(r.type)}</span>
                    <span class="tag tag-status-${comm.status}">${statusInfo(comm.status)}</span>
                  </div>
                  <div class="meta-line">${start} ⇄ ${end}</div>
                </div>
              </div>
            </div>
            <div class="route-stops-preview">${state.lang === 'bn' ? r.noteBn : r.noteEn}</div>
            ${comm.tip ? `<div class="user-tip tip-inline">${ICONS.chat}<span>${escapeHtml(comm.tip)}</span></div>` : ''}
            <div class="card-actions">
              <button class="ghost-btn" data-action="details" data-route="${r.id}">
                ${ICONS.list} ${state.lang === 'bn' ? `সব স্টপেজ (${r.stops.length})` : `All stops (${r.stops.length})`}
              </button>
              <button class="ghost-btn" data-action="report" data-route="${r.id}">
                ${ICONS.flag} ${state.lang === 'bn' ? 'রিপোর্ট করুন' : 'Report'}
              </button>
              ${r.isCustom ? `<button class="ghost-btn" style="color:var(--danger)" data-action="delete-bus" data-route="${r.id}">${ICONS.trash} ${state.lang === 'bn' ? 'মুছুন' : 'Delete'}</button>` : ''}
            </div>
          </article>`;
      })
      .join('');
  }

  function renderMetroStationList() {
    const mrt = routeMap.get('mrt-6');
    const container = document.getElementById('metroStationList');
    if (!mrt || !container) return;
    container.innerHTML = mrt.stops
      .map(
        (s) =>
          `<div class="timeline-stop">
            <span>${stopName(s.id)}</span>
            <span class="timeline-km">${s.km.toFixed(1)} km</span>
          </div>`
      )
      .join('');
  }

  function updateCalculator() {
    const slider = document.getElementById('kmSlider');
    const km = parseFloat(slider.value);
    const brta = Math.max(MIN_BUS_FARE, Math.round(km * BRTA_RATE_PER_KM));
    const student = Math.max(MIN_BUS_FARE, Math.round(brta * 0.5));
    const real = Math.max(brta, roundTo5(brta + 5));
    const metro = Math.min(100, Math.max(MIN_METRO_FARE, Math.ceil((km * METRO_RATE_PER_KM) / 10) * 10));
    const metroPass = Math.round(metro * 0.9);
    document.getElementById('kmValue').textContent = `${km.toFixed(1)} km`;
    document.getElementById('calcBrtaFare').textContent = `৳${brta}`;
    document.getElementById('calcStudentFare').textContent = `৳${student}`;
    document.getElementById('calcRealFare').textContent = `৳${real}`;
    document.getElementById('calcMetroFare').textContent = `৳${metro}`;
    document.getElementById('calcMetroPassFare').textContent = `৳${metroPass}`;
  }

  function populateMetroCalcSelects() {
    const mrt = routeMap.get('mrt-6');
    const fromSel = document.getElementById('mrtFromSelect');
    const toSel = document.getElementById('mrtToSelect');
    if (!mrt || !fromSel || !toSel) return;
    const prevFrom = fromSel.value || 'mirpur-10';
    const prevTo = toSel.value || 'motijheel';
    const opts = mrt.stops.map((s) => `<option value="${s.id}">${stopName(s.id)}</option>`).join('');
    fromSel.innerHTML = opts;
    toSel.innerHTML = opts;
    fromSel.value = prevFrom;
    toSel.value = prevTo;
    updateMetroStationFare();
  }

  function updateMetroStationFare() {
    const mrt = routeMap.get('mrt-6');
    const fromId = document.getElementById('mrtFromSelect').value;
    const toId = document.getElementById('mrtToSelect').value;
    const out = document.getElementById('mrtStationFareResult');
    if (!mrt || !out) return;
    if (fromId === toId) {
      out.textContent = state.lang === 'bn' ? 'আলাদা ২টি স্টেশন নির্বাচন করুন' : 'Select two different stations';
      return;
    }
    const leg = findLeg(mrt, fromId, toId);
    if (!leg) return;
    out.textContent = state.lang === 'bn'
      ? `${leg.km} km • ~${leg.minutes} মিনিট → সিঙ্গেল: ৳${leg.fares.real} | MRT পাস: ৳${leg.fares.student}`
      : `${leg.km} km • ~${leg.minutes} min → Single: ৳${leg.fares.real} | MRT Pass: ৳${leg.fares.student}`;
  }

  function renderSaved() {
    const grid = document.getElementById('savedList');
    if (!state.saved.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon-wrap">${ICONS.bookmark(false)}</div>
          <h3>${state.lang === 'bn' ? 'এখনো কোনো রুট সেভ করা হয়নি' : 'No saved routes yet'}</h3>
          <p>${state.lang === 'bn' ? 'রুট খুঁজে “সেভ করুন” বাটনে ট্যাপ করলে এখানে থাকবে।' : 'Search a route and tap Save to keep it here for quick access.'}</p>
        </div>`;
      return;
    }

    grid.innerHTML = state.saved
      .map(
        (s, i) => `
          <article class="route-card">
            <h3 class="bus-name">${stopName(s.from)} → ${stopName(s.to)}</h3>
            <p class="muted">${state.lang === 'bn' ? 'দ্রুত সার্চ করতে নিচে ট্যাপ করুন।' : 'Tap below to open fares and live options.'}</p>
            <div class="card-actions">
              <button class="primary-btn" style="height:38px;padding:0 16px;font-size:0.9rem" data-saved-open="${i}">
                ${state.lang === 'bn' ? 'রুট খুলুন' : 'Open route'}
              </button>
              <button class="ghost-btn" data-saved-del="${i}">
                ${state.lang === 'bn' ? 'মুছে ফেলুন' : 'Remove'}
              </button>
            </div>
          </article>`
      )
      .join('');
  }

  function openDetailModal(routeId, fromId, toId) {
    const r = routeMap.get(routeId);
    if (!r) return;
    const comm = getRouteCommunityData(r.id);
    document.getElementById('detailModalTitle').innerHTML = `
      <h3>${routeName(r)}</h3>
      <p class="muted">${typeLabel(r.type)} • ${r.hours} • ${r.frequencyMin}</p>
    `;
    const timelineHtml = r.stops
      .map((s) => {
        const cls = s.id === fromId ? 'hl-from' : s.id === toId ? 'hl-to' : '';
        const badge = s.id === fromId
          ? (state.lang === 'bn' ? ' (ওঠার স্টপ)' : ' (Board)')
          : s.id === toId
            ? (state.lang === 'bn' ? ' (নামার স্টপ)' : ' (Drop)')
            : '';
        return `
          <div class="timeline-stop ${cls}">
            <span>${stopName(s.id)}${badge}</span>
            <span class="timeline-km">${s.km.toFixed(1)} km</span>
          </div>`;
      })
      .join('');

    document.getElementById('detailModalBody').innerHTML = `
      <p class="muted" style="margin-bottom:10px">${state.lang === 'bn' ? r.noteBn : r.noteEn}</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px">
        <span class="tag tag-status-${comm.status}">${statusInfo(comm.status)}</span>
        ${fromId && toId ? `<button class="ghost-btn" data-action="fare-card" data-route="${r.id}" data-from="${fromId}" data-to="${toId}">${ICONS.shield} ${state.lang === 'bn' ? 'BRTA ভাড়া কার্ড দেখান' : 'Show BRTA Fare Card'}</button>` : ''}
      </div>
      <div class="metro-timeline" style="border-color:${r.color}">${timelineHtml}</div>
    `;
    document.getElementById('detailModal').style.display = 'flex';
  }

  function openFareCardModal(routeId, fromId, toId) {
    const r = routeMap.get(routeId);
    if (!r) return;
    const leg = findLeg(r, fromId, toId);
    if (!leg) return;
    const isMetro = r.type === 'metro';
    document.getElementById('fareCardBody').innerHTML = `
      <div class="proof-banner">
        <div class="proof-route">${stopName(fromId)} → ${stopName(toId)}</div>
        <div class="proof-bus">${routeName(r)} • ${leg.km} ${state.lang === 'bn' ? 'কিমি' : 'km'}</div>
      </div>
      <div class="proof-grid">
        <div class="proof-box main">
          <span class="lbl">${isMetro ? (state.lang === 'bn' ? 'সিঙ্গেল টিকিট' : 'Single Ticket') : (state.lang === 'bn' ? 'BRTA নির্ধারিত' : 'BRTA Rate')}</span>
          <span class="val">৳${leg.fares.brta}</span>
        </div>
        <div class="proof-box">
          <span class="lbl">${leg.fares.passLabel}</span>
          <span class="val">৳${leg.fares.student}</span>
        </div>
        <div class="proof-box">
          <span class="lbl">${state.lang === 'bn' ? 'সর্বনিম্ন ভাড়া' : 'Min. Fare'}</span>
          <span class="val">৳${isMetro ? MIN_METRO_FARE : MIN_BUS_FARE}</span>
        </div>
      </div>
      <div class="info-callout">
        ${isMetro
          ? (state.lang === 'bn'
              ? 'মেট্রো রেল (MRT Line-6)-এর দূরত্বভিত্তিক আনুমানিক ভাড়া। MRT/Rapid Pass ব্যবহারে ১০% ছাড় পাওয়া যায়।'
              : 'Estimated MRT Line-6 distance-based fare. 10% discount applies with MRT/Rapid Pass.')
          : (state.lang === 'bn'
              ? `BRTA গাইডলাইন অনুযায়ী ঢাকা সিটি বাসে আনুমানিক ৳${BRTA_RATE_PER_KM}/কিমি এবং সর্বনিম্ন ভাড়া ৳১০। স্টুডেন্ট হাফ ভাড়ার জন্য বৈধ আইডি দেখান। অতিরিক্ত ভাড়া দাবি করলে ৯৯৯-এ অভিযোগ করুন।`
              : `Per BRTA guidelines (~৳${BRTA_RATE_PER_KM}/km, minimum ৳10). Valid student ID required for half fare. Report overcharging to 999.`)}
      </div>
      <div class="proof-actions">
        <a href="tel:999" class="proof-call-btn"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg> ${state.lang === 'bn' ? 'অভিযোগ: 999' : 'Call 999'}</a>
        <a href="https://brta.gov.bd" target="_blank" rel="noopener noreferrer" class="proof-brta-btn">${state.lang === 'bn' ? 'BRTA চার্ট ↗' : 'BRTA Chart ↗'}</a>
      </div>
    `;
    document.getElementById('detailModal').style.display = 'none';
    document.getElementById('fareCardModal').style.display = 'flex';
  }

  function openReportModal(routeId) {
    const r = routeMap.get(routeId);
    if (!r) return;
    const comm = getRouteCommunityData(r.id);
    document.getElementById('reportRouteId').value = r.id;
    document.getElementById('reportBusName').textContent = routeName(r);
    document.getElementById('reportStatus').value = comm.status;
    document.getElementById('reportFare').value = '';
    document.getElementById('reportNote').value = '';
    document.getElementById('reportModal').style.display = 'flex';
  }

  function populateStopSelect() {
    const sel = document.getElementById('newBusStopSelect');
    if (!sel) return;
    sel.innerHTML = STOPS.map(
      (s) => `<option value="${s.id}">${state.lang === 'bn' ? `${s.bn} (${s.en})` : `${s.en} (${s.bn})`}</option>`
    ).join('');
  }

  function renderSelectedStopsChips() {
    const wrap = document.getElementById('selectedStopsChips');
    if (!wrap) return;
    if (!newBusSelectedStops.length) {
      wrap.innerHTML = `<span class="muted" style="font-size:0.8rem">${state.lang === 'bn' ? 'এখনো কোনো স্টপেজ যোগ করা হয়নি' : 'No stops selected yet'}</span>`;
      return;
    }
    wrap.innerHTML = newBusSelectedStops
      .map(
        (id, i) =>
          `<span class="stop-order-chip">${i + 1}. ${stopName(id)} <button type="button" data-rm-stop="${i}" aria-label="Remove">×</button></span>`
      )
      .join('');
  }

  function openAddBusModal() {
    newBusSelectedStops = [];
    document.getElementById('addBusForm').reset();
    populateStopSelect();
    renderSelectedStopsChips();
    document.getElementById('addBusModal').style.display = 'flex';
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  /* Event Wiring */
  document.addEventListener('DOMContentLoaded', () => {
    const splash = document.getElementById('splashScreen');
    if (splash) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        splash.classList.add('hide');
        document.body.style.overflow = '';
        setTimeout(() => splash.remove(), 550);
      }, 2100);
    }

    applyTheme();
    applyLanguage();

    setupAutocomplete('fromInput', 'fromDropdown', (id) => { state.fromId = id; });
    setupAutocomplete('toInput', 'toDropdown', (id) => { state.toId = id; });

    document.querySelectorAll('.clear-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.target);
        target.value = '';
        target.closest('.input-group').classList.remove('has-val');
        if (btn.dataset.target === 'fromInput') state.fromId = null;
        if (btn.dataset.target === 'toInput') state.toId = null;
        target.focus();
      });
    });

    document.getElementById('swapBtn').addEventListener('click', () => {
      const tmp = state.fromId;
      state.fromId = state.toId;
      state.toId = tmp;
      const fi = document.getElementById('fromInput');
      const ti = document.getElementById('toInput');
      const tv = fi.value;
      fi.value = ti.value;
      ti.value = tv;
      fi.closest('.input-group').classList.toggle('has-val', !!fi.value);
      ti.closest('.input-group').classList.toggle('has-val', !!ti.value);
      if (state.fromId && state.toId) executeSearch(state.fromId, state.toId);
    });

    document.getElementById('routeSearchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      // auto-match text if user typed without clicking dropdown
      if (!state.fromId) {
        const m = matchStops(document.getElementById('fromInput').value);
        if (m.length) state.fromId = m[0].id;
      }
      if (!state.toId) {
        const m = matchStops(document.getElementById('toInput').value);
        if (m.length) state.toId = m[0].id;
      }
      executeSearch(state.fromId, state.toId);
    });

    document.getElementById('studentModeToggle').addEventListener('change', (e) => {
      state.studentMode = e.target.checked;
      if (state.currentResults.length) renderResults();
    });

    document.getElementById('popularChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.route-chip');
      if (!chip) return;
      executeSearch(chip.dataset.from, chip.dataset.to);
    });

    document.querySelectorAll('#resultsSection .filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.resultFilter = chip.dataset.filter;
        document.querySelectorAll('#resultsSection .filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        renderResults();
      });
    });

    document.querySelectorAll('#view-buses .filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.busTypeFilter = chip.dataset.type;
        document.querySelectorAll('#view-buses .filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        renderAllBuses();
      });
    });

    document.getElementById('busFilterInput').addEventListener('input', renderAllBuses);
    document.getElementById('kmSlider').addEventListener('input', updateCalculator);
    document.getElementById('mrtFromSelect').addEventListener('change', updateMetroStationFare);
    document.getElementById('mrtToSelect').addEventListener('change', updateMetroStationFare);

    document.getElementById('saveSearchBtn').addEventListener('click', () => {
      if (!state.fromId || !state.toId) return;
      const idx = state.saved.findIndex((s) => s.from === state.fromId && s.to === state.toId);
      if (idx >= 0) {
        state.saved.splice(idx, 1);
        showToast(state.lang === 'bn' ? 'সেভড লিস্ট থেকে সরানো হয়েছে' : 'Removed from saved routes');
      } else {
        state.saved.unshift({ from: state.fromId, to: state.toId });
        showToast(state.lang === 'bn' ? 'রুট সেভ করা হয়েছে!' : 'Route saved!');
      }
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(state.saved));
      updateSaveButton();
      renderSaved();
    });

    document.getElementById('shareSearchBtn').addEventListener('click', async () => {
      if (!state.currentResults.length) return;
      const top = state.currentResults[0];
      const text = `DhakaBus: ${stopName(state.fromId)} → ${stopName(state.toId)}\n` +
        (top.kind === 'direct'
          ? `${routeName(top.legs[0].route)} | BRTA: ৳${top.totalBrta} | Real: ৳${top.totalReal} | Student/Pass: ৳${top.totalStudent}`
          : `${routeName(top.legs[0].route)} + ${routeName(top.legs[1].route)} | Est: ৳${top.totalReal}`);
      try {
        await navigator.clipboard.writeText(text);
        showToast(state.lang === 'bn' ? 'রুটের তথ্য কপি হয়েছে!' : 'Route copied to clipboard!');
      } catch {
        showToast(text);
      }
    });

    document.body.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (btn) {
        if (btn.dataset.action === 'fare-card') {
          openFareCardModal(btn.dataset.route, btn.dataset.from, btn.dataset.to);
        } else if (btn.dataset.action === 'details') {
          openDetailModal(btn.dataset.route, btn.dataset.from || null, btn.dataset.to || null);
        } else if (btn.dataset.action === 'report') {
          openReportModal(btn.dataset.route);
        } else if (btn.dataset.action === 'delete-bus') {
          const rid = btn.dataset.route;
          customBuses = customBuses.filter((b) => b.id !== rid);
          localStorage.setItem(STORAGE_KEYS.customBuses, JSON.stringify(customBuses));
          syncRoutes();
          renderAllBuses();
          if (state.currentResults.length && state.fromId && state.toId) {
            state.currentResults = searchRoutes(state.fromId, state.toId);
            renderResults();
          }
          showToast(state.lang === 'bn' ? 'বাসটি তালিকা থেকে মুছে ফেলা হয়েছে' : 'Bus removed');
        }
        return;
      }

      const openSaved = e.target.closest('[data-saved-open]');
      if (openSaved) {
        const s = state.saved[Number(openSaved.dataset.savedOpen)];
        if (s) {
          switchView('search');
          executeSearch(s.from, s.to);
        }
        return;
      }

      const delSaved = e.target.closest('[data-saved-del]');
      if (delSaved) {
        state.saved.splice(Number(delSaved.dataset.savedDel), 1);
        localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(state.saved));
        renderSaved();
        if (state.fromId && state.toId) updateSaveButton();
      }
    });

    document.getElementById('reportForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const routeId = document.getElementById('reportRouteId').value;
      const status = document.getElementById('reportStatus').value;
      const fareVal = parseInt(document.getElementById('reportFare').value, 10);
      const note = document.getElementById('reportNote').value.trim();

      const existing = state.reports[routeId] || { fares: [] };
      existing.status = status;
      if (note) existing.note = note;
      if (!isNaN(fareVal) && fareVal >= 5 && fareVal <= 200) {
        existing.fares = [...(existing.fares || []).slice(-19), fareVal];
      }
      existing.updatedAt = new Date().toISOString();
      state.reports[routeId] = existing;
      localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(state.reports));

      document.getElementById('reportModal').style.display = 'none';
      showToast(state.lang === 'bn' ? 'ধন্যবাদ! আপনার রিপোর্ট আপডেট হয়েছে।' : 'Thanks! Community update saved.');
      if (state.currentResults.length && state.fromId && state.toId) {
        state.currentResults = searchRoutes(state.fromId, state.toId);
        renderResults();
      }
      renderAllBuses();
    });

    document.getElementById('closeDetailModal').addEventListener('click', () => {
      document.getElementById('detailModal').style.display = 'none';
    });
    document.getElementById('closeReportModal').addEventListener('click', () => {
      document.getElementById('reportModal').style.display = 'none';
    });
    document.getElementById('openAddBusBtn').addEventListener('click', openAddBusModal);
    document.getElementById('closeAddBusModal').addEventListener('click', () => {
      document.getElementById('addBusModal').style.display = 'none';
    });
    document.getElementById('closeFareCardModal').addEventListener('click', () => {
      document.getElementById('fareCardModal').style.display = 'none';
    });
    document.getElementById('addStopToBusBtn').addEventListener('click', () => {
      const id = document.getElementById('newBusStopSelect').value;
      if (!id) return;
      if (newBusSelectedStops.includes(id)) {
        showToast(state.lang === 'bn' ? 'এই স্টপেজটি আগেই যোগ করা হয়েছে' : 'Stop already added');
        return;
      }
      newBusSelectedStops.push(id);
      renderSelectedStopsChips();
    });
    document.getElementById('selectedStopsChips').addEventListener('click', (e) => {
      const rm = e.target.closest('[data-rm-stop]');
      if (!rm) return;
      newBusSelectedStops.splice(Number(rm.dataset.rmStop), 1);
      renderSelectedStopsChips();
    });
    document.getElementById('addBusForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('newBusName').value.trim();
      const type = document.getElementById('newBusType').value;
      const note = document.getElementById('newBusNote').value.trim();
      if (!name || newBusSelectedStops.length < 2) {
        showToast(state.lang === 'bn' ? 'বাসের নাম এবং কমপক্ষে ২টি স্টপেজ দিন' : 'Enter a bus name and at least 2 stops');
        return;
      }
      const palette = ['#0284c7', '#059669', '#7c3aed', '#db2777', '#ea580c', '#0d9488'];
      const color = palette[customBuses.length % palette.length];
      const stops = newBusSelectedStops.map((id, idx) => ({ id, km: Number((idx * 2.2).toFixed(1)) }));
      const newBus = {
        id: 'custom-' + Date.now(),
        nameBn: name,
        nameEn: name,
        type,
        color,
        fareMarkup: type === 'seating' ? 5 : 0,
        avgSpeedKmh: 12,
        frequencyMin: '—',
        hours: 'User submitted',
        studentHalf: true,
        noteBn: note || 'ইউজার দ্বারা যোগ করা বাস রুট।',
        noteEn: note || 'User-submitted bus route.',
        status: 'normal',
        isCustom: true,
        stops
      };
      customBuses.unshift(newBus);
      localStorage.setItem(STORAGE_KEYS.customBuses, JSON.stringify(customBuses));
      syncRoutes();
      document.getElementById('addBusModal').style.display = 'none';
      renderAllBuses();
      if (state.currentResults.length && state.fromId && state.toId) {
        state.currentResults = searchRoutes(state.fromId, state.toId);
        renderResults();
      }
      showToast(state.lang === 'bn' ? `"${name}" বাসটি যোগ করা হয়েছে!` : `"${name}" added!`);
    });
    ['detailModal', 'reportModal', 'addBusModal', 'fareCardModal'].forEach((id) => {
      document.getElementById(id).addEventListener('click', (e) => {
        if (e.target.id === id) e.target.style.display = 'none';
      });
    });

    document.querySelectorAll('.nav-tab, .bottom-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.querySelectorAll('[data-footer-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.footerView));
    });
    document.getElementById('brandHome').addEventListener('click', (e) => {
      e.preventDefault();
      switchView('search');
    });

    document.getElementById('langToggle').addEventListener('click', () => {
      state.lang = state.lang === 'bn' ? 'en' : 'bn';
      localStorage.setItem(STORAGE_KEYS.lang, state.lang);
      applyLanguage();
    });

    document.getElementById('themeToggle').addEventListener('click', () => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      localStorage.setItem(STORAGE_KEYS.theme, state.theme);
      applyTheme();
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})();
