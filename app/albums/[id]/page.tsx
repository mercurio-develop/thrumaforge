import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getAlbum } from "@/features/album/queries/get-album";
import { getTracks } from "@/features/album/queries/get-tracks";
import { TrackList } from "@/features/album/components/track-list";
import { FormatBadge } from "@/features/album/components/format-badge";
import { VlcAlbumButton } from "@/features/album/components/vlc-album-button";
import { MoveAlbumDialog } from "@/features/album/components/move-album-dialog";
import { DeleteDialog } from "@/components/delete-dialog";
import { getPlaylists } from "@/features/playlist/queries/get-playlists";
import { getArtists } from "@/features/artist/queries/get-artists";
import { AlbumCover } from "@/features/album/components/album-cover";
import { Toaster } from "@/components/ui/sonner";
import { homePath, artistPath } from "@/paths";
import { getComments } from "@/features/comments/queries/get-comments";
import { CommentSection } from "@/features/comments/components/comment-section";
import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { getAlbumBadges } from "@/features/badges/queries/get-album-badges";
import { AlbumBadges } from "@/features/badges/components/album-badges";

function fmtDuration(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = Math.floor(totalSec % 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s}s`;
}

function fmtSampleRate(hz: number): string {
  const khz = hz / 1000;
  return khz % 1 === 0 ? `${khz} kHz` : `${khz.toFixed(1)} kHz`;
}

function fmtChannels(n: number): string {
  const map: Record<number, string> = { 1: "Mono", 2: "Stereo", 4: "Quad", 6: "5.1", 8: "7.1" };
  return map[n] ?? `${n} ch`;
}

interface AlbumPageProps {
  params: Promise<{ id: string }>;
}

export default async function AlbumPage({ params }: AlbumPageProps) {
  const { id } = await params;
  const albumId = parseInt(id, 10);
  if (isNaN(albumId)) notFound();

  const album = getAlbum(albumId);
  if (!album) notFound();

  const tracks = getTracks(albumId);
  const trackIds = tracks.map(t => t.id);
  const playlists = getPlaylists();
  const user = await getCurrentUser();
  const comments = getComments('album', albumId);
  const albumBadges = getAlbumBadges(albumId);
  
  // Fetch more artists for the move targets
  const { artists: allArtists } = getArtists(undefined, 1000);

  const totalDuration = tracks.reduce((s, t) => s + (t.duration_sec ?? 0), 0);

  const sampleRates = tracks.map(t => t.sample_rate).filter((v): v is number => v != null);
  const bitDepths = tracks.map(t => t.bit_depth).filter((v): v is number => v != null);
  const channelCounts = tracks.map(t => t.channels).filter((v): v is number => v != null);
  const sampleRate = sampleRates.length ? Math.max(...sampleRates) : null;
  const bitDepth = bitDepths.length ? Math.max(...bitDepths) : null;
  const channels = channelCounts.length ? channelCounts[0] : null;

  const composers = [...new Set(tracks.map(t => t.composer).filter((v): v is string => v != null))];
  const composer = composers.length === 1 ? composers[0] : null;

  const discNos = new Set(tracks.map(t => t.disc_no).filter((v): v is number => v != null));
  const discCount = discNos.size > 1 ? discNos.size : null;

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4">
          <Link
            href={homePath()}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to library
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Album hero */}
        <div className="flex gap-6 mb-8">
          <AlbumCover 
            albumId={album.id} 
            title={album.title} 
            coverPath={album.cover_path} 
          />
          <div className="flex flex-col justify-end gap-3 min-w-0">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FormatBadge format={album.is_flac ? "flac" : "mixed"} />
                {album.is_flac === 1 && sampleRate && bitDepth && (
                  <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                    {channels ? `${fmtChannels(channels)} · ` : ""}{fmtSampleRate(sampleRate)} / {bitDepth}-bit
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-bold truncate">{album.title}</h1>
              <Link
                href={artistPath(album.artist_id)}
                className="text-lg text-muted-foreground truncate hover:text-foreground transition-colors"
              >
                {album.artist_name}
              </Link>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted-foreground">
                {album.year && <span>{album.year}</span>}
                {album.year && <span>•</span>}
                {album.genre && <span>{album.genre}</span>}
                {album.genre && <span>•</span>}
                <span>{tracks.length} track{tracks.length !== 1 ? "s" : ""}</span>
                {discCount && <><span>•</span><span>{discCount} discs</span></>}
                {totalDuration > 0 && <><span>•</span><span>{fmtDuration(totalDuration)}</span></>}
                {composer && <><span>•</span><span>{composer}</span></>}
              </div>
            </div>

            <AlbumBadges
              albumId={album.id}
              initialBadges={albumBadges}
              currentUser={user}
            />

            <div className="flex items-center gap-2">
              {album.is_flac === 1 && <VlcAlbumButton trackIds={trackIds} title={album.title} />}
              <MoveAlbumDialog 
                albumId={album.id} 
                currentArtistId={album.artist_id} 
                allArtists={allArtists} 
              />
              <DeleteDialog
                label="Album"
                itemName={album.title}
                apiPath={`/api/albums/${album.id}`}
                redirectPath={artistPath(album.artist_id)}
              />
            </div>
          </div>
        </div>

        {/* Track list */}
        <TrackList 
          tracks={tracks} 
          isFlac={album.is_flac === 1} 
          playlists={playlists} 
          context={{ type: "album", id: album.id, name: album.title }}
        />

        <CommentSection 
          comments={comments} 
          targetType="album" 
          targetId={albumId} 
          currentUser={user} 
        />
      </main>

      <Toaster position="bottom-center" />
    </div>
  );
}
