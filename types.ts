
export interface Book {
  id: string;
  title: string;
  author: string;
  price?: number;
  progress?: number;
  category: string;
  image_url: string;
  tag?: string;
  weight_g?: number;
  width_cm?: number;
  height_cm?: number;
  length_cm?: number;
}

export interface UserStats {
  streak: number;
  pagesToday: number;
  totalBooks: number;
}

export interface SocialPost {
  type: 'instagram' | 'stories';
  content: string;
  cta: string;
  brandColor: string;
}

export interface CarouselSlide {
  type: string;
  title: string;
  content: string;
  themeColor?: string;
}

export interface CarouselData {
  slides: CarouselSlide[];
  caption: string;
  hashtags: string[];
  date: string;
  themeColor?: string;
  format?: 'feed' | 'story';
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  instagram_access_token?: string | null;
  instagram_account_id?: string | null;
  cpf?: string;
  address?: string;
  phone?: string;
}
