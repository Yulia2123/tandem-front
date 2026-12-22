import { Story } from '@/types/story';

export interface User {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  articlesAmount: number;
  savedArticles: Story[];
}
