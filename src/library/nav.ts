// Views of the Library part of the app, and the navigation callbacks the pages get from App.
export type IqTab = 'cats' | 'list' | 'firms' | 'rules';
export type ReadTab = 'profiles' | 'guides' | 'lists' | 'overviews' | 'examples' | 'site' | 'articles' | 'videos';
export type LibView =
  | { page: 'iq'; tab: IqTab; rule?: string; from?: string }
  | { page: 'q'; id: number; list?: number[]; session?: boolean }
  | { page: 'plans' }
  | { page: 'plan'; name: string }
  | { page: 'courses' }
  | { page: 'course'; c: number }
  | { page: 'lesson'; c: number; i: number; find?: string; from?: string }
  | { page: 'read'; tab: ReadTab }
  | { page: 'article'; i: number };

export interface LibNav {
  go: (v: LibView) => void;
  replace: (v: LibView) => void;
  /** switch a tab or menu: recorded in the back history (phone back gesture returns to the previous tab) */
  tab?: (v: LibView) => void;
  openGame: (id: string) => void;
  /** previous screen, as the Back button would (keeps the state of the screen you came from) */
  back?: () => void;
}

/** Filter state of the question list, kept between visits. */
export interface IqFilter { q: string; cat: string; sub: string; diff: string; firm: number; status: string }
export const NO_FILTER: IqFilter = { q: '', cat: '', sub: '', diff: '', firm: -1, status: '' };
