"use server";

import { getTracks } from "../queries/get-tracks";

export async function getAlbumTracksAction(albumId: number) {
  return getTracks(albumId);
}
