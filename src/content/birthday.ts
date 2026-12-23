/**
 * Local editable content for Sevinch's birthday experience.
 *
 * Edit any heading, wish, gallery caption, or closing message here
 * without touching layout or component code.
 */

export interface GalleryItem {
  id: string;
  plate: string;
  title: string;
  caption: string;
  image: string;
  alt: string;
  layout: 'portrait' | 'landscape-top' | 'landscape-bottom';
  aspectRatio: '3 / 4' | '4 / 3';
}

export interface WishItem {
  id: string;
  index: string;
  text: string;
}

export const BIRTHDAY_CONTENT = {
  recipient: {
    brand: 'Sevinch',
    title: 'Sevinch opa',
    birthDateIso: '2009-12-25',
    dateLabel: '25 DECEMBER',
    yearLabel: '2009',
  },

  music: {
    youtubeVideoId: '2RQWehJD4ac',
    startSeconds: 9,
    sourceUrl: 'https://youtu.be/2RQWehJD4ac?t=9',
    labels: {
      play: 'Musiqa',
      pause: "To'xtatish",
      ready: 'Musiqa tayyor',
      loading: 'Yuklanmoqda',
      playing: 'Ijro etilmoqda',
      paused: "To'xtatilgan",
      error: "Musiqani ochib bo'lmadi",
    },
  },

  navigation: [
    {id: 'arrival', label: 'Boshlanish'},
    {id: 'reveal', label: 'Tilaklar'},
    {id: 'gallery', label: 'Galereya'},
    {id: 'finale', label: 'Yakun'},
  ],

  arrival: {
    subtitle: 'Bugun sizning kuningiz.',
    boxImage: '/src/assets/images/arrival_gift_box_1798008868912.jpg',
    boxAlt: "Shampan rangli ipak lenta bilan bog'langan to'q bordo rangli sovg'a qutisi va atirgul",
    openAction: "Lenta ochish",
    closeAction: 'Qayta yopish',
    scrollAction: "Tilaklarga o'tish",
    revealedKicker: '25 dekabr, 2009',
    revealedMessage:
      'Ushbu kun yorug‘ tabassum, xotirjamlik va eng go‘zal ezgu niyatlarga to‘lsin.',
  },

  reveal: {
    chapter: '02. Tilaklar',
    heading: 'Eng samimiy tilaklar',
    intro:
      "Bu kun — sizning hayotingizdagi yana bir go'zal va yorug' bosqichning boshlanishi.",
    image: '/src/assets/images/reveal_burgundy_roses_1798008870656.jpg',
    imageAlt: "Oq-krem zig'ir qog'ozga o'ralgan to'q bordo atirgullar guldastasi",
    imageCaption: 'Bordo atirgullar — iliqlik va ezgu niyat timsoli.',
    // Edit your personal birthday wishes right below:
    wishes: [
      {
        id: 'wish-1',
        index: 'I',
        text: "Har bir kuningiz xotirjamlik, quvonch va yorug' lahzalarga to'la bo'lsin.",
      },
      {
        id: 'wish-2',
        index: 'II',
        text: "Qalbingizdagi barcha ezgu orzu va niyatlaringiz birma-bir amalga oshsin.",
      },
      {
        id: 'wish-3',
        index: 'III',
        text: "Mustahkam sog'lik, go'zal muvaffaqiyatlar va samimiy insonlar doimo hamrohingiz bo'lsin.",
      },
      {
        id: 'wish-4',
        index: 'IV',
        text: "Tabassumingiz va iliqligingiz hayotingizning har bir fasliga nur ulashib tursin.",
      },
    ] satisfies WishItem[],
  },

  gallery: {
    chapter: '03. Galereya',
    heading: 'Nafis lahzalar',
    subtitle: 'Rang, nur va xotirjamlik uyg‘unligi.',
    items: [
      {
        id: 'plate-i',
        plate: 'Lavha I',
        title: 'Ipak va nur',
        caption: "Tonggi deraza soyalarida shampan rangli billur shisha va atirgul yaproqlari.",
        image: '/src/assets/images/gallery_silk_perfume_1798008869441.jpg',
        alt: "Ipak mato va to'q bordo atirgul yaproqlari yonidagi billur atir shishasi",
        layout: 'portrait',
        aspectRatio: '3 / 4',
      },
      {
        id: 'plate-ii',
        plate: 'Lavha II',
        title: 'Sham nuri',
        caption: "Yorug' shamlar va bordo atirgullar bilan bezatilgan sokin bayram dasturxoni.",
        image: '/src/assets/images/gallery_champagne_table_1798008870087.jpg',
        alt: "Shamlar, shampan bokali va to'q bordo atirgullar bilan bezatilgan bayram dasturxoni",
        layout: 'landscape-top',
        aspectRatio: '4 / 3',
      },
      {
        id: 'plate-iii',
        plate: 'Lavha III',
        title: 'Muhrlangan maktub',
        caption: "Qo'lda yasalgan qog'oz, shampan ipak lenta va bordo mum muhr.",
        image: '/src/assets/images/gallery_velvet_ribbon_1798008871514.jpg',
        alt: "Bordo mum muhrli konvert, shampan ipak lenta va atirgul yaproqlari",
        layout: 'landscape-bottom',
        aspectRatio: '4 / 3',
      },
    ] satisfies GalleryItem[],
  },

  atmosphere: {
    chapter: '04. Ruhiyat',
    quote:
      "Ba'zi kunlar shovqin bilan emas, balki sokin nafislik va chin ko'ngildan chiqqan iliqlik bilan esda qoladi.",
    subtext: "Yengil atirgul yaproqlari ostida bir lahza tin oling.",
    hint: 'Yaproq uchirish uchun bosing',
  },

  finale: {
    chapter: '05. Yakun',
    heading: "Tug'ilgan kuningiz muborak",
    image: '/src/assets/images/finale_cake_roses_1798008871757.jpg',
    imageAlt: "To'q bordo atirgullar bilan bezatilgan nafis krem rangli tug'ilgan kun torti",
    // Edit your final personal birthday message below:
    message:
      "Hayotingizning har bir sahifasi go'zal kunlar, chin quvonch va yorug' umidlarga boy bo'lsin. Doimo sog'-omon, baxtiyor va tabassum bilan yuring.",
    signature: 'Mehr bilan, Abdullo ukangiz.',
    footerLeft: 'Sevinch opa',
    footerRight: '25 December 2009',
  },
} as const;
