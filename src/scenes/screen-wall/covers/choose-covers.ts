/** One line of data/thumbs.json, the videos whose covers can hang on the wall. */
export interface Video {
  id: string;
  title: string;
  views: number;
}

/**
 * Words that mark the title of a film, a series or a report from the set. The wall belongs to the
 * commercials and music videos, and to a few films that have none of these words.
 */
const FILM_TITLES = [
  'zumrasha',
  'yashil olma',
  'hokim buva',
  'ҳоким',
  'аким мырза',
  'devni minib',
  'dacha',
  'dushanba',
  'hot lunch (2022)',
  'fanikl',
  'серия',
  'backstage',
];

const isFilm = ({ title }: Video) => {
  const lowerCase = title.toLowerCase();
  return FILM_TITLES.some((words) => lowerCase.includes(words));
};

/** The ids of the most watched videos. Those in FILM_TITLES only fill the places that are left. */
export const chooseCovers = (videos: Video[], places: number) =>
  [...videos]
    .sort((a, b) => Number(isFilm(a)) - Number(isFilm(b)) || b.views - a.views)
    .slice(0, places)
    .map(({ id }) => id);

/** Shown when the list does not load. */
export const FEW_COVERS = [
  'nWQS38wkEzE',
  'uTAVjdj_TW0',
  'PjyLZW4TJAg',
  'wZCtjseBLso',
  'xmPz_IYh57w',
  'MMmeEPP4hak',
  'FqgPYtrAUW4',
  'gep-ilj8yFY',
  'HvFpaWQ8eoM',
  '-rcCYjzvgBM',
];

/** The taxi commercial. At its climax the whole wall shows this one cover. */
export const TAXI_COVER = 'xmPz_IYh57w';
