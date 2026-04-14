import { getDb } from "@/lib/db";
import { AlbumRequest } from "@/lib/types";

export function getRequests(userId?: number): AlbumRequest[] {
  const db = getDb();
  
  const query = `
    SELECT 
      r.*, 
      u.username,
      (SELECT COUNT(*) FROM request_votes rv WHERE rv.request_id = r.id) as votes,
      (SELECT COUNT(*) FROM request_votes rv WHERE rv.request_id = r.id AND rv.user_id = ?) as has_voted
    FROM requests r
    JOIN users u ON r.user_id = u.id
    ORDER BY votes DESC, r.created_at DESC
  `;
  
  return db.prepare(query).all(userId || 0) as AlbumRequest[];
}

export function getRequestById(id: number, userId?: number): AlbumRequest | null {
  const db = getDb();
  const query = `
    SELECT 
      r.*, 
      u.username,
      (SELECT COUNT(*) FROM request_votes rv WHERE rv.request_id = r.id) as votes,
      (SELECT COUNT(*) FROM request_votes rv WHERE rv.request_id = r.id AND rv.user_id = ?) as has_voted
    FROM requests r
    JOIN users u ON r.user_id = u.id
    WHERE r.id = ?
  `;
  return db.prepare(query).get(userId || 0, id) as AlbumRequest | null;
}
