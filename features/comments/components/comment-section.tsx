"use client";

import { useState } from "react";
import { Comment, User } from "@/lib/types";
import { addComment } from "../actions/add-comment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDistanceToNow } from "date-fns";
import { MessageSquare, Send, Ghost, Trash2 } from "lucide-react";
import { deleteComment } from "../actions/delete-comment";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function CommentSection({ 
  comments, 
  targetType, 
  targetId, 
  currentUser 
}: { 
  comments: Comment[], 
  targetType: 'album' | 'playlist' | 'general',
  targetId: number,
  currentUser: User | null
}) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !currentUser) return;

    setLoading(true);
    try {
      await addComment(targetType, targetId, content);
      setContent("");
      toast.success("Your note has been etched into the walls.");
    } catch (error) {
      toast.error("Failed to leave the note.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteComment(id);
      toast.success("The note has been banished");
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  return (
    <div className="flex flex-col gap-6 mt-12">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-black uppercase tracking-widest italic">The Common Room</h3>
        <span className="text-[10px] font-bold text-muted-foreground ml-2">({comments.length} notes)</span>
      </div>

      {currentUser ? (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            placeholder="Etch a note..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="bg-muted/30 border-primary/5 h-10 text-xs font-medium"
          />
          <Button size="icon" disabled={!content.trim() || loading} className="h-10 w-10 rounded-xl shrink-0">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      ) : (
        <div className="bg-muted/5 border border-dashed border-primary/10 rounded-2xl p-4 text-center">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">Identify yourself to join the discussion</span>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {comments.map((comment) => (
          <div key={comment.id} className="flex flex-col gap-1.5 p-4 rounded-2xl bg-muted/10 border border-primary/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-widest text-primary/80">
                  {comment.username}
                </span>
                {comment.character_class && (
                  <span className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground/40 italic">
                    the {comment.character_class}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[9px] font-black uppercase tracking-tighter text-muted-foreground/30">
                  {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                </span>
                {comment.user_id === currentUser?.id && (
                  <button 
                    onClick={() => handleDelete(comment.id)}
                    className="text-muted-foreground/20 hover:text-destructive transition-colors"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {comment.content}
            </p>
          </div>
        ))}

        {comments.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-center gap-3 opacity-20 grayscale">
            <Ghost className="h-8 w-8" />
            <div className="font-black uppercase tracking-widest text-[9px]">Silence fills the room...</div>
          </div>
        )}
      </div>
    </div>
  );
}
