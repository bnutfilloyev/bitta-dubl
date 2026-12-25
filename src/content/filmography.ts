export interface Entry {
  year: string;
  title: string;
  details: string;
  /** YouTube id. The title is then a button that opens the video. */
  video?: string;
  /** what the video shows when it is not the whole work */
  videoShows?: string;
}

/** The lists of the end titles, newest first. */
export const FILMOGRAPHY: { heading: string; rows: Entry[] }[] = [
  {
    heading: 'Filmlar',
    rows: [
      {
        year: '2026',
        title: 'Farz',
        details: 'rejissyor, ssenariy hammuallifi',
        video: 'HvFpaWQ8eoM',
        videoShows: 'tizer',
      },
      {
        year: '2025',
        title: 'Sevgi sharbati',
        details: 'ssenariy, rejissura',
        video: 'gep-ilj8yFY',
        videoShows: 'treyler',
      },
      {
        year: '2023',
        title: 'Hokim buva',
        details: 'serial va toʻliq metrajli film, ssenariy, prodyuserlik, rejissura',
        video: 'FqgPYtrAUW4',
      },
      {
        year: '2018',
        title: 'Sarvqomat dilbarim',
        details: 'rejissyor, ssenariy hammuallifi',
        video: 'wZCtjseBLso',
      },
      {
        year: '2014',
        title: 'Sehrli qalpoqcha 2: Sariq devni minib',
        details: 'ssenariy, rejissura',
        video: 'uTAVjdj_TW0',
      },
      {
        year: '2014',
        title: 'Yoʻqotilgan vaqt',
        details: 'ssenariy, rejissura',
        video: 'CycAHA-q5-s',
      },
      {
        year: '2012',
        title: 'Sehrli qalpoqcha',
        details: 'ssenariy va rejissura, Nozim Jumayev bilan birga',
        video: 'nWQS38wkEzE',
      },
    ],
  },
  {
    heading: 'Qisqa metraj va turkumlar',
    rows: [
      { year: '2017', title: 'Podarok', details: 'ijtimoiy rolik, ssenariy va rejissura' },
      { year: '2016–2019', title: 'In Da House', details: 'rejissyor' },
      { year: '2015', title: 'Bir kuni', details: 'rejissyor, ssenariy hammuallifi' },
      {
        year: '2014–2019, 2025',
        title: 'Zumrasha',
        details: 'ssenariychi, 2015–2019-yillarda rejissyorlardan biri',
        video: 'yLnKptkT8KY',
      },
      { year: '2011', title: 'Prometey', details: 'ssenariy, rejissura', video: 'j7r_Snq9WW4' },
      { year: '2011', title: 'Jasad', details: 'ssenariy, rejissura', video: 'szJh2UmuMV0' },
      { year: '2009', title: 'Dars', details: 'ssenariy, rol ijrosi', video: 'qQWltVctyo8' },
      {
        year: '2008',
        title: 'Oʻlim hissi',
        details: 'ssenariy va montaj hammuallifi',
        video: '3MmleiEhooY',
      },
    ],
  },
  {
    heading: 'Sarvar Karimov ssenariysi asosida',
    rows: [
      { year: '2018', title: 'Quyonyurak', details: 'rejissyor Dilnoza Turdiqulova' },
      { year: '2017', title: 'Ajinatepa siri', details: 'rejissyor Husan Abdullayev' },
      { year: '2016', title: 'Kichkina izquvar', details: 'rejissyor Husan Abdullayev' },
    ],
  },
  {
    heading: 'Mukofotlar',
    rows: [
      {
        year: '2026',
        title: 'Eng yaxshi ssenariy, «Farz»',
        details: '«Oltin minbar» XXII Qozon xalqaro kinofestivali. Ochilbek Hamidov bilan birga',
      },
      {
        year: '2026',
        title: 'Eng yaxshi erkak roli, «Farz»',
        details: 'Matyoqub Matchonov. VI «Qoʻrqut ota» festivali, Istanbul',
      },
      {
        year: '2019',
        title: 'Eng yaxshi rejissyorlik ishi uchun nomzod, «Sarvqomat dilbarim»',
        details: '«Oltin Humo»',
      },
      {
        year: '2018',
        title: 'Eng yaxshi aktrisa, «Sarvqomat dilbarim»',
        details: 'Madina Talipbek. «Prolog» festivali',
      },
      {
        year: '2013',
        title: 'Billur kalit, «Sehrli qalpoqcha»',
        details: '«Ertakdagi yumor uchun». XV «Skazka» festivali, Moskva',
      },
      {
        year: '2013',
        title: 'Billur kalit, «Sehrli qalpoqcha»',
        details: 'Bunyod Rahmatullayev, eng yaxshi erkak roli. Oʻsha festival',
      },
    ],
  },
];
