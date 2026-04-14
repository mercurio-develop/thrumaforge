export const homePath = () => "/";
export const albumPath = (albumId: number) => `/albums/${albumId}`;
export const artistPath = (artistId: number) => `/artists/${artistId}`;
export const playlistsPath = () => "/playlists";
export const requestsPath = () => "/requests";
export const tavernPath = () => "/tavern";
export const playlistPath = (playlistId: number) => `/playlists/${playlistId}`;

export const apiAlbumsPath = (q?: string) =>
  q ? `/api/albums?q=${encodeURIComponent(q)}` : "/api/albums";
export const apiAlbumTracksPath = (albumId: number) =>
  `/api/albums/${albumId}/tracks`;
export const apiStreamPath = (trackId: number) => `/api/stream/${trackId}`;
export const apiVlcPath = () => "/api/player/vlc";

export const apiPlaylistsPath = () => "/api/playlists";
export const apiPlaylistTracksPath = (playlistId: number) =>
  `/api/playlists/${playlistId}/tracks`;
