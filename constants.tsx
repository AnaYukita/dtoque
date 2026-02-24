
import { Book } from './types';

export const BOOKS: Book[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    title: 'Luz para o Caminho',
    author: 'Elena S. Thorne',
    price: 49.90,
    progress: 0,
    category: 'Devocionais',
    image_url: 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?q=80&w=800&auto=format&fit=crop',
    tag: 'Destaque'
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    title: '365 Dias de Oração',
    author: 'Coletivo Fé',
    price: 29.90,
    progress: 0,
    category: 'Orações',
    image_url: 'https://images.unsplash.com/photo-1490730141103-6ac277a5bf4e?q=80&w=800&auto=format&fit=crop',
    tag: 'Novo'
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    title: 'O Silêncio de Deus',
    author: 'Marcus Vane',
    price: 38.50,
    progress: 0,
    category: 'Estudos Bíblicos',
    image_url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?q=80&w=800&auto=format&fit=crop',
    tag: 'Profundo'
  },
  {
    id: '00000000-0000-0000-0000-000000000004',
    title: 'Coração em Adoração',
    author: 'S. J. Bloom',
    price: 55.00,
    progress: 0,
    category: 'Inspiração',
    image_url: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?q=80&w=800&auto=format&fit=crop',
    tag: 'Poético'
  }
];

export const CATEGORIES = [
  { name: 'Livros Cristãos', icon: 'menu_book' },
  { name: 'Camisetas', icon: 'apparel' },
  { name: 'Canecas', icon: 'coffee' },
];
