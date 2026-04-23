import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getArtist } from "@/features/artist/queries/get-artist";
import { getArtistAlbums } from "@/features/artist/queries/get-artist-albums";
import { getArtists } from "@/features/artist/queries/get-artists";
import { DraggableAlbumGrid } from "@/features/artist/components/draggable-album-grid";
import { ArtistAvatar } from "@/features/artist/components/artist-avatar";
import { AddAlbumDialog } from "@/features/artist/components/add-album-dialog";
import { RenameDialog } from "@/components/rename-dialog";
import { DeleteDialog } from "@/components/delete-dialog";
import { Toaster } from "@/components/ui/sonner";
import { homePath } from "@/paths";

interface ArtistPageProps {
  params: Promise<{ id: string }>;
}

export default async function ArtistPage({ params }: ArtistPageProps) {
  const { id } = await params;
  const artistId = parseInt(id, 10);
  if (isNaN(artistId)) notFound();

  const artist = getArtist(artistId);
  if (!artist) notFound();

  const albums = getArtistAlbums(artistId);
  // Fetch more artists for the drag targets
  const { artists: allArtists } = getArtists(undefined, 1000);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/95 backdrop-blur sticky top-[64px] z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <Link
            href={homePath()}
            scroll={false}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to library
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div className="flex items-end gap-4">
            <ArtistAvatar
              artistId={artist.id}
              thumbnailPath={artist.thumbnail_path}
              name={artist.name}
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Artist</p>
              <div className="flex items-center gap-2">
                <h1 className="text-4xl font-bold">{artist.name}</h1>
                <div className="flex items-center">
                  <RenameDialog
                    label="Artist"
                    currentName={artist.name}
                    apiPath={`/api/artists/${artist.id}`}
                  />
                  <DeleteDialog
                    label="Artist"
                    itemName={artist.name}
                    apiPath={`/api/artists/${artist.id}`}
                    redirectPath={homePath()}
                  />
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {albums.length} album{albums.length !== 1 ? "s" : ""} · drag to reassign
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AddAlbumDialog artistId={artistId} />
          </div>
        </div>

        <DraggableAlbumGrid
          albums={albums}
          allArtists={allArtists}
          currentArtistId={artistId}
        />
      </main>

      <Toaster position="bottom-center" />
    </div>
  );
}
