export type Language = 'uz' | 'ar';

export interface MediaAsset {
  webp: string;
  fallback: string;
  width: number;
  height: number;
}

export interface GalleryItemCopy {
  id: string;
  plate: string;
  title: string;
  caption: string;
  alt: string;
  media: MediaAsset;
  aspectRatio: '3 / 4' | '4 / 3';
}

export interface PersonalMoment {
  id: string;
  numeral: string;
  text: string;
  layout: 'center' | 'offset' | 'culmination';
}

export interface LocalizedContent {
  meta: {
    documentTitle: string;
    dir: 'ltr' | 'rtl';
    lang: Language;
  };
  loader: {
    title: string;
    subtitle: string;
  };
  brand: string;
  navigation: Array<{id: string; label: string}>;
  cinema: {
    scenes: Array<{id: 'gift' | 'rose' | 'sister' | 'finale'; num: string; label: string}>;
    openGallery: string;
    sendLove: string;
    replay: string;
    hideDock: string;
    showDock: string;
    scrollPrompt: string;
    fallbackNote: string;
  };
  music: {
    play: string;
    pause: string;
    ready: string;
    loading: string;
    playing: string;
    paused: string;
    error: string;
    sourceUrl: string;
  };
  langSwitch: {
    ariaLabel: string;
    uzLabel: string;
    arLabel: string;
  };
  arrival: {
    dateLabel: string;
    title: string;
    subtitle: string;
    openAction: string;
    closeAction: string;
    scrollAction: string;
    sealAriaLabel: string;
    sealHint: string;
    captionClosed: string;
    captionOpened: string;
    yearLabel: string;
    revealedKicker: string;
    revealedMessage: string;
    boxAlt: string;
    scrollCueLabel: string;
  };
  reveal: {
    chapter: string;
    heading: string;
    intro: string;
    imageAlt: string;
    imageCaption: string;
    personalHeading: string;
    personalMoments: PersonalMoment[];
  };
  gallery: {
    chapter: string;
    heading: string;
    subtitle: string;
    expandHint: string;
    closeLabel: string;
    prevLabel: string;
    nextLabel: string;
    items: GalleryItemCopy[];
  };
  atmosphere: {
    chapter: string;
    quote: string;
    subtext: string;
    hint: string;
  };
  finale: {
    chapter: string;
    heading: string;
    imageAlt: string;
    message: string;
    signature: string;
    footerLeft: string;
    footerRight: string;
  };
}

// Optimized WebP assets with JPEG fallback and exact natural dimensions (CLS = 0)
export const MEDIA_ASSETS = {
  arrivalGiftBox: {
    webp: '/src/assets/optimized/arrival_gift_box.webp',
    fallback: '/src/assets/images/arrival_gift_box_1798008868912.jpg',
    width: 1200,
    height: 896,
  },
  revealRoses: {
    webp: '/src/assets/optimized/reveal_burgundy_roses.webp',
    fallback: '/src/assets/images/reveal_burgundy_roses_1798008870656.jpg',
    width: 896,
    height: 1200,
  },
  galleryHijabSilk: {
    webp: '/src/assets/optimized/modest_silk_hijab_drape.webp',
    fallback: '/src/assets/images/modest_silk_hijab_drape_1798010061598.jpg',
    width: 896,
    height: 1200,
  },
  galleryArchShadows: {
    webp: '/src/assets/optimized/modest_arch_shadows.webp',
    fallback: '/src/assets/images/modest_arch_shadows_1798010063704.jpg',
    width: 1200,
    height: 896,
  },
  galleryCrescentTray: {
    webp: '/src/assets/optimized/modest_crescent_tray.webp',
    fallback: '/src/assets/images/modest_crescent_tray_1798010062902.jpg',
    width: 1200,
    height: 896,
  },
  finaleCake: {
    webp: '/src/assets/optimized/modest_finale_cake_roses.webp',
    fallback: '/src/assets/images/modest_finale_cake_roses_1798010063986.jpg',
    width: 1376,
    height: 768,
  },
} as const;

export const MUSIC_CONFIG = {
  youtubeVideoId: '2RQWehJD4ac',
  startSeconds: 9,
  sourceUrl: 'https://youtu.be/2RQWehJD4ac?t=9',
} as const;

/**
 * Editable localized content for Uzbek (default) and Arabic (RTL).
 */
export const TRANSLATIONS: Record<Language, LocalizedContent> = {
  uz: {
    meta: {
      documentTitle: "Sevinch — Tug'ilgan Kun",
      dir: 'ltr',
      lang: 'uz',
    },
    loader: {
      title: 'Sevinch',
      subtitle: '25 December 2009',
    },
    brand: 'Sevinch',
    navigation: [
      {id: 'arrival', label: 'Boshlanish'},
      {id: 'reveal', label: 'Tilaklar'},
      {id: 'gallery', label: 'Galereya'},
      {id: 'finale', label: 'Yakun'},
    ],
    cinema: {
      scenes: [
        {id: 'gift', num: '01', label: "Sovg'a"},
        {id: 'rose', num: '02', label: 'Atirgullar'},
        {id: 'sister', num: '03', label: 'Ehtirom'},
        {id: 'finale', num: '04', label: 'Yakun'},
      ],
      openGallery: 'Galereya',
      sendLove: 'Mehr yuborish',
      replay: "Qayta ko'rish",
      hideDock: 'Yashirish',
      showDock: "Sahnalar",
      scrollPrompt: 'Sayr uchun pastga aylantiring',
      fallbackNote: 'Foto-tahrir ko‘rinishi',
    },
    music: {
      play: 'Musiqa',
      pause: "To'xtatish",
      ready: 'Musiqa tayyor',
      loading: 'Yuklanmoqda',
      playing: 'Ijro etilmoqda',
      paused: "To'xtatilgan",
      error: "Musiqani ochib bo'lmadi",
      sourceUrl: MUSIC_CONFIG.sourceUrl,
    },
    langSwitch: {
      ariaLabel: 'Tilni tanlash',
      uzLabel: 'UZ',
      arLabel: 'عربي',
    },
    arrival: {
      dateLabel: '25 DECEMBER',
      title: 'Sevinch opa',
      subtitle: 'Bugun sizning kuningiz.',
      openAction: 'Lenta ochish',
      closeAction: 'Qayta yopish',
      scrollAction: "Tilaklarga o'tish",
      sealAriaLabel: "Sovg'a qutisi lentasini ochish",
      sealHint: 'Ochish',
      captionClosed: 'Lentani ochish uchun muhrni bosing',
      captionOpened: "Sovg'a ochildi",
      yearLabel: '2009',
      revealedKicker: '25 dekabr, 2009',
      revealedMessage:
        "Alloh umringizni barakali, qalbingizni sokin va yo'llaringizni nurli qilsin.",
      boxAlt:
        "Shampan rangli ipak lenta bilan bog'langan to'q bordo rangli sovg'a qutisi va atirgul",
      scrollCueLabel: 'Pastga',
    },
    reveal: {
      chapter: '02. Tilaklar',
      heading: 'Qalbimdan chiqqan so‘zlar',
      intro:
        "Ushbu kun munosabati bilan sizga chin ko'ngildan eng samimiy tilaklarimni yo'llayman.",
      imageAlt:
        "Oq-krem zig'ir qog'ozga o'ralgan to'q bordo atirgullar guldastasi",
      imageCaption: 'Bordo atirgullar — ehtirom, iliqlik va ezgu niyat timsoli.',
      personalHeading: 'Sizga atalgan tilaklar',
      // Abdullo's exact heartfelt words — each rendered as its own scroll-choreographed visual moment:
      personalMoments: [
        {
          id: 'moment-1',
          numeral: 'I',
          text: "Opajon, Payg'ambarimizning ummati, Allohning bandasi bo'lgan kuningiz muborak bo'lsin.",
          layout: 'center',
        },
        {
          id: 'moment-2',
          numeral: 'II',
          text: "Doimo esli-hushli opa bo'lib yuring.",
          layout: 'offset',
        },
        {
          id: 'moment-3',
          numeral: 'III',
          text: 'Siz mening ikkinchi onam va mening sirdoshimsiz.',
          layout: 'culmination',
        },
      ],
    },
    gallery: {
      chapter: '03. Galereya',
      heading: 'Nafis lahzalar',
      subtitle: 'Hayo, sokinlik va go‘zallik uyg‘unligi.',
      expandHint: 'Kattalashtirish',
      closeLabel: 'Yopish',
      prevLabel: 'Oldingi surat',
      nextLabel: 'Keyingi surat',
      items: [
        {
          id: 'plate-i',
          plate: 'Lavha I',
          title: 'Ipak va iffat',
          caption:
            "Krem va to'q bordo rangli nafis ipak ro'mollar hamda yangi atirgul uyg'unligi.",
          alt: "Tosh poydevorda nafis taxlangan krem va bordo ipak ro'mollar hamda atirgul",
          media: MEDIA_ASSETS.galleryHijabSilk,
          aspectRatio: '3 / 4',
        },
        {
          id: 'plate-ii',
          plate: 'Lavha II',
          title: 'Ravoq va nur',
          caption:
            "Sharqona naqshli ravoqdan tushgan quyosh soyalari va bordo atirgullar guldastasi.",
          alt: "Sharqona naqshli ravoq derazasi soyalari ostidagi bordo atirgullar vazasi",
          media: MEDIA_ASSETS.galleryArchShadows,
          aspectRatio: '4 / 3',
        },
        {
          id: 'plate-iii',
          plate: 'Lavha III',
          title: 'Hilol va maktub',
          caption:
            "Nozik jez hilol belgisi, bordo mum muhrli konvert va atirgul yaproqlari.",
          alt: "Jez patnis ustidagi nozik hilol belgisi, mum muhrli maktub va atirgul yaproqlari",
          media: MEDIA_ASSETS.galleryCrescentTray,
          aspectRatio: '4 / 3',
        },
      ],
    },
    atmosphere: {
      chapter: '04. Sokinlik',
      quote:
        "Haqiqiy go'zallik sokinlikda, hayoda va chin qalbdan chiqqan mehrda mujassam.",
      subtext: 'Yengil atirgul yaproqlari ostida bir lahza tin oling.',
      hint: 'Yaproq uchirish uchun bosing',
    },
    finale: {
      chapter: '05. Yakun',
      heading: "Tug'ilgan kuningiz muborak",
      imageAlt:
        "Yorug' ravoq deraza qarshisida to'q bordo atirgullar bilan bezatilgan nafis krem rangli tort",
      message:
        "Alloh sizni doimo panohida asrasin. Har bir yilingiz imon, salomatlik, baraka va yorug' quvonchlarga boy bo'lsin.",
      signature: 'Mehr bilan, Abdullo ukangiz.',
      footerLeft: 'Sevinch opa',
      footerRight: '25 December 2009',
    },
  },

  ar: {
    meta: {
      documentTitle: 'سيفينش — يوم ميلاد مبارك',
      dir: 'rtl',
      lang: 'ar',
    },
    loader: {
      title: 'سيفينش',
      subtitle: '٢٥ ديسمبر ٢٠٠٩',
    },
    brand: 'سيفينش',
    navigation: [
      {id: 'arrival', label: 'البداية'},
      {id: 'reveal', label: 'التهاني'},
      {id: 'gallery', label: 'المعرض'},
      {id: 'finale', label: 'الختام'},
    ],
    cinema: {
      scenes: [
        {id: 'gift', num: '٠١', label: 'الهدية'},
        {id: 'rose', num: '٠٢', label: 'الورود'},
        {id: 'sister', num: '٠٣', label: 'الوقار'},
        {id: 'finale', num: '٠٤', label: 'الختام'},
      ],
      openGallery: 'المعرض',
      sendLove: 'إرسال محبّة',
      replay: 'إعادة الرحلة',
      hideDock: 'إخفاء',
      showDock: 'المشاهد',
      scrollPrompt: 'مرّري للأسفل لبدء الرحلة',
      fallbackNote: 'عرضٌ تصويري هادئ',
    },
    music: {
      play: 'موسيقى',
      pause: 'إيقاف',
      ready: 'الموسيقى جاهزة',
      loading: 'جارٍ التحميل',
      playing: 'قيد التشغيل',
      paused: 'متوقفة',
      error: 'تعذّر تشغيل الموسيقى',
      sourceUrl: MUSIC_CONFIG.sourceUrl,
    },
    langSwitch: {
      ariaLabel: 'اختيار اللغة',
      uzLabel: 'UZ',
      arLabel: 'عربي',
    },
    arrival: {
      dateLabel: '٢٥ ديسمبر',
      title: 'أختي سيفينش',
      subtitle: 'هذا اليوم لكِ وحدكِ.',
      openAction: 'فتح الشريط',
      closeAction: 'إغلاق الهدية',
      scrollAction: 'الانتقال إلى التهاني',
      sealAriaLabel: 'فتح شريط صندوق الهدية',
      sealHint: 'افتحي',
      captionClosed: 'اضغطي على الختم لفتح الشريط',
      captionOpened: 'فُتحت الهدية',
      yearLabel: '٢٠٠٩',
      revealedKicker: '٢٥ ديسمبر ٢٠٠٩',
      revealedMessage:
        'بارك الله في عمركِ، وأدام السكينة في قلبكِ، والنور في دربكِ.',
      boxAlt: 'صندوق هدية بلون عنّابي داكن مربوط بشريط حريري بلون الشامبين بجانب وردة',
      scrollCueLabel: 'للأسفل',
    },
    reveal: {
      chapter: '٠٢. التهاني',
      heading: 'كلماتٌ من صميم القلب',
      intro: 'بمناسبة هذا اليوم المبارك، أبعث إليكِ أصدق التهاني وأجمل الدعوات.',
      imageAlt: 'باقة ورد جوري عنّابي ملفوفة بورق كتان عاجي ناعم',
      imageCaption: 'الورد العنّابي — رمزُ التقدير والدفء والأمنيات الصادقة.',
      personalHeading: 'دعواتٌ وأمنياتٌ لكِ',
      // Exact Arabic translations requested for Abdullo's personal wishes:
      personalMoments: [
        {
          id: 'moment-1',
          numeral: '١',
          text: 'مباركٌ يومُ ميلادكِ يا أختي، يا من أنتِ من أمة نبينا ومن عباد الله.',
          layout: 'center',
        },
        {
          id: 'moment-2',
          numeral: '٢',
          text: 'أتمنى أن تبقي دائمًا أختًا حكيمةً ورزينة.',
          layout: 'offset',
        },
        {
          id: 'moment-3',
          numeral: '٣',
          text: 'أنتِ أمي الثانية وموضعُ أسراري.',
          layout: 'culmination',
        },
      ],
    },
    gallery: {
      chapter: '٠٣. المعرض',
      heading: 'لحظاتٌ راقية',
      subtitle: 'انسجامٌ بين الحشمة والسكينة والجمال.',
      expandHint: 'تكبير الصورة',
      closeLabel: 'إغلاق',
      prevLabel: 'الصورة السابقة',
      nextLabel: 'الصورة التالية',
      items: [
        {
          id: 'plate-i',
          plate: 'اللوحة ١',
          title: 'حريرٌ ووقار',
          caption: 'تدرّجاتٌ هادئة من أوشحة الحرير العاجية والعنّابية بجانب وردة طازجة.',
          alt: 'أوشحة حريرية محتشمة باللونين العاجي والعنّابي بجانب وردة عنّابية',
          media: MEDIA_ASSETS.galleryHijabSilk,
          aspectRatio: '3 / 4',
        },
        {
          id: 'plate-ii',
          plate: 'اللوحة ٢',
          title: 'القوس والنور',
          caption: 'ظلالٌ هندسية ناعمة تتسلّل عبر مشربية القوس نحو مزهرية الورد العنّابي.',
          alt: 'قوس معماري إسلامي تتسلّل منه أشعة الشمس على مزهرية ورد عنّابي',
          media: MEDIA_ASSETS.galleryArchShadows,
          aspectRatio: '4 / 3',
        },
        {
          id: 'plate-iii',
          plate: 'اللوحة ٣',
          title: 'الهلال والرسالة',
          caption: 'صينية نحاسية مطروقة تحمل هلالًا ناعمًا وظرفًا مختومًا بشمعٍ عنّابي.',
          alt: 'صينية نحاسية عليها هلال دقيق وظرف مختوم بالشمع العنّابي وبتلات ورد',
          media: MEDIA_ASSETS.galleryCrescentTray,
          aspectRatio: '4 / 3',
        },
      ],
    },
    atmosphere: {
      chapter: '٠٤. السكينة',
      quote: 'الجمالُ الحقيقي يَكمنُ في الهدوء، والحياء، والمحبّة الصادقة.',
      subtext: 'خُذي لحظةَ سكونٍ تحت تساقط بتلات الورد الهادئة.',
      hint: 'اضغطي لنثر بتلة ورد',
    },
    finale: {
      chapter: '٠٥. الختام',
      heading: 'كلّ عامٍ وأنتِ بخير',
      imageAlt: 'كعكة عيد ميلاد عاجية ناعمة مزينة بورود عنّابية أمام نافذة مقوسة مضيئة',
      message:
        'حفظكِ الله دومًا برعايته، وجعل أعوامكِ القادمة مليئةً بالإيمان والصحة والبركة والفرح.',
      signature: 'بكلّ محبّةٍ ومودّة، أخوكِ عبد الله.',
      footerLeft: 'أختي سيفينش',
      footerRight: '٢٥ ديسمبر ٢٠٠٩',
    },
  },
};
