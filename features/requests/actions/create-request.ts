"use server";

export async function createRequest(_type: "album" | "artist", _title: string, _artistName: string | null) {
  throw new Error("Requests require user identity — not available in this build");
}

export async function toggleVote(_requestId: number) {
  throw new Error("Voting requires user identity — not available in this build");
}
