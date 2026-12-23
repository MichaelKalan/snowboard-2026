export type RiderName = 'Michael' | 'Rimma' | 'Roman' | 'Danna' | 'Paul' | 'Dan';

export type Look = {
  name: RiderName;
  /** UI color for the rider card and name tag; distinct even where the clothes are dark. */
  accent: string;
  /** Behind the face avatar; unlike the rider's own colors, so the face stands out. */
  backdrop: string;
  jacket: string;
  sleeves: string;
  pants: string;
  boots: string;
  gloves: string;
  board: string;
  stripe: string;
  /** Leather brown when left out. */
  belt?: string;
};

// Array order sets the 1–6 keys.
export const RIDERS: Look[] = [
  {
    name: 'Michael', accent: '#2f8fe8', backdrop: '#fff0c2', jacket: '#2a2b34', sleeves: '#2a2b34', pants: '#7a6242',
    boots: '#1c1d24', gloves: '#17181e', board: '#b9dd3a', stripe: '#23242b',
  },
  {
    name: 'Rimma', accent: '#ff3d86', backdrop: '#5fc9c0', jacket: '#c9818d', sleeves: '#c9818d', pants: '#ff2d78',
    boots: '#e8e2e4', gloves: '#e06aa8', board: '#eac4cd', stripe: '#8f3b55',
  },
  {
    name: 'Roman', accent: '#e63036', backdrop: '#a9ecc0', jacket: '#d92b2f', sleeves: '#d92b2f', pants: '#c8a466',
    boots: '#1c1d24', gloves: '#17181e', board: '#2c3654', stripe: '#8d97b5',
  },
  {
    name: 'Danna', accent: '#17a8b2', backdrop: '#ffd27a', jacket: '#90949e', sleeves: '#90949e', pants: '#2f3247',
    boots: '#4a3428', gloves: '#3b2c45', board: '#7a3575', stripe: '#1ea7b0',
  },
  {
    name: 'Paul', accent: '#e8792b', backdrop: '#8fc8ff', jacket: '#54463a', sleeves: '#54463a', pants: '#2c3040',
    boots: '#2a211c', gloves: '#2a211c', board: '#b3372f', stripe: '#f4e3c1',
  },
  {
    name: 'Dan', accent: '#8bb04a', backdrop: '#ff6b57', jacket: '#c6c8c6', sleeves: '#17181f', pants: '#3a4632',
    boots: '#17181e', gloves: '#eef0f2', board: '#2b2d35', stripe: '#c9ccd2', belt: '#c6c8c6',
  },
];

export const TRIP = {
  title: 'LEZ 2 ALPS',
  place: 'Les 2 Alpes',
  start: '2027-01-23',
  end: '2027-01-30',
  dates: '23–30 January 2027',
};
