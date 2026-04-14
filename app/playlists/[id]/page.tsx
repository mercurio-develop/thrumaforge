import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPlaylistTracks } from "@/features/playlist/queries/get-playlist-tracks";
import { getDb } from "@/lib/db";
import { TrackList } from "@/features/album/components/track-list";
import { playlistsPath } from "@/paths";
import { getPlaylists } from "@/features/playlist/queries/get-playlists";
import { PlaylistCover } from "@/features/playlist/components/playlist-cover";
import { DeleteDialog } from "@/components/delete-dialog";
import { getComments } from "@/features/comments/queries/get-comments";
import { CommentSection } from "@/features/comments/components/comment-section";
import { getCurrentUser } from "@/features/user/actions/get-current-user";

interface PlaylistPageProps {
  params: Promise<{ id: string }>;
}

export default async function PlaylistPage({ params }: PlaylistPageProps) {
  const { id } = await params;
  const playlistId = parseInt(id, 10);
  if (isNaN(playlistId)) notFound();

  const db = getDb();
  const playlist = db.prepare("SELECT * FROM playlists WHERE id = ?").get(playlistId) as any;
  if (!playlist) notFound();

  const tracks = getPlaylistTracks(playlistId);
  const playlists = getPlaylists();
  const user = await getCurrentUser();
  const comments = getComments('playlist', playlistId);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4">
          <Link
            href={playlistsPath()}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to playlists
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex gap-6 mb-8 items-end">
          <PlaylistCover 
            playlistId={playlist.id} 
            coverPath={playlist.cover_path} 
            name={playlist.name} 
            size="lg"
            editable
          />
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold">{playlist.name}</h1>
              <DeleteDialog
                label="Playlist"
                itemName={playlist.name}
                apiPath={`/api/playlists/${playlist.id}`}
                redirectPath={playlistsPath()}
              />
            </div>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
              {tracks.length} track{tracks.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <TrackList 
          tracks={tracks} 
          isFlac={false} 
          playlists={playlists} 
          context={{ type: "playlist", id: playlist.id, name: playlist.name }}
        />

        <CommentSection 
          comments={comments} 
          targetType="playlist" 
          targetId={playlistId} 
          currentUser={user} 
        />
      </main>
    </div>
  );
}
