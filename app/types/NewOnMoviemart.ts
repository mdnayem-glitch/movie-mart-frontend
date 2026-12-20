export interface Movie {
  id: number;
  title: string;
  poster: string;
  hoverPoster?: string;
  href?: string;
  badge?: string;
  year?: string;
  rating?: string;
  duration?: string;
  language?: string;
  description?: string;
  genres?: string[];
  subscription?: string;
}
export interface NewOnMoviemartProps {
  items?: Movie[];
  title?: string;
  onItemClick?: (item: Movie) => void;
}

export interface VerticalCardProps {
  item: Movie;
  onClick?: (item: Movie) => void;
}
