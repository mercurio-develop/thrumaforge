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
  added_by_user_id: number | null;
  added_by_username?: string | null;
  added_by_character_class?: string | null;
  added_at: string;
}

export interface Comment {
  id: number;
  user_id: number;
  username: string;
  character_class: string | null;
  target_type: 'album' | 'playlist' | 'general';
  target_id: number;
  content: string;
  created_at: string;
}

export interface User {
  id: number;
  username: string;
  email: string | null;
  password_hash: string | null;
  character_class: string | null;
  race: string | null;
  is_anonymous: number;
  xp: number;
  level: number;
  is_patron: number;
  patron_since: string | null;
  patron_tier: string | null;
  created_at: string;
}

export interface PasswordResetToken {
  id: number;
  token: string;
  user_id: number;
  expires_at: string;
  used: number;
  created_at: string;
}

export interface AlbumRequest {
  id: number;
  user_id: number;
  type: 'album' | 'artist';
  title: string;
  artist_name: string | null;
  status: 'pending' | 'manifested' | 'rejected';
  created_at: string;
  username?: string;
  votes?: number;
  has_voted?: number;
}

export interface AlbumBadge {
  album_id: number;
  badge_name: string;
  tagged_by_user_id: number | null;
  tagged_at: string;
  tagged_by_username?: string | null;
}

export interface RequestVote {
  request_id: number;
  user_id: number;
  created_at: string;
}
