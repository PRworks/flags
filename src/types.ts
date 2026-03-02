export interface Country {
  code: string;
  name: string;
}

export type GameStatus = 'START' | 'PLAYING' | 'FINISHED';

export interface Question {
  flagUrl: string;
  correctAnswer: Country;
  options: Country[];
}

export type Rank = 'Tourist' | 'Explorer' | 'Global Ambassador';
