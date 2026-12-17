export interface Article {
  content: string;
  category: string;
  tags: string[];
  createdAt: string;
  title: string;
  updatedAt: string;
  id: number;
  top?: number;
  private: boolean;
  author?: string;
  authorUrl?:string;series?:string;chapter?:number;disableComments?:boolean;
  copyright?: string;
  pathname?: string;
  cover?: string;
}
