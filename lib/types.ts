export interface Artist {
  id: number;
  name: string;
  thumbnail_path: string | null;
}

export interface Album {
  id: number;
  library_id: number;
  artist_id: number;
  title: string;
  year: number | null;
  genre: string | null;
  cover_path: string | null;
  is_flac: number;
  artist_name: string;
}

export interface Track {
  id: number;
  album_id: number;
  title: string;
  track_no: number | null;
  disc_no: number | null;
  duration_sec: number | null;
  format: string;
  file_path: string;
  size_bytes: number | null;
  composer: string | null;
  sample_rate: number | null;
  bit_depth: number | null;
  channels: number | null;
  // Joined fields (may be absent when loaded via plain SELECT *)
  album_title?: string | null;
  album_year?: number | null;
  artist_name?: string | null;
}

export interface Playlist {
  id: number;
  name: string;
  cover_path: string | null;
  created_at: string;
}

export interface PlaylistTrack extends Track {
  playlist_id: number;
  track_id: number;
  position: number;
  added_at: string;
}

export interface User {
  id: string;
  username: string;
  email: string | null;
  password_hash: string | null;
  created_at: string;
  isAdmin?: boolean;
}

export interface AlbumRequest {
  id: number;
  user_id: string;
  type: "album" | "artist";
  title: string;
  artist_name: string | null;
  status: "pending" | "manifested" | "rejected";
  created_at: string;
  username?: string;
  votes?: number;
  has_voted?: number;
}

export interface ActivityItem {
  id: number;
  user_id: string;
  username: string;
  action: string;
  target_type: string | null;
  target_id: number | null;
  message: string;
  created_at: string;
}
