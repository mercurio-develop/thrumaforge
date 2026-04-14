"use client";

import { useState, useEffect, useRef } from "react";
import { Comment, User } from "@/lib/types";
import { addComment } from "../actions/add-comment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { MessageSquare, Send, Ghost, Hash, Terminal, Trash2 } from "lucide-react";
import { deleteComment } from "../actions/delete-comment";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

export function TavernChat({ 
  initialComments, 
  currentUser 
}: { 
  initialComments: Comment[], 
  currentUser: User | null
}) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [comments, setComments] = useState(initialComments);
  const scrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Scroll to bottom on load and new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [comments]);

  // Simple polling for "real-time" feel (every 10 seconds)
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/comments?type=general&id=0');
        if (res.ok) {
          const data = await res.json();
          setComments(data);
        }
      } catch (err) {}
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !currentUser) return;

    const message = content.trim();
    setContent("");
    setLoading(true);
    
    try {
      await addComment('general', 0, message);
      // Refresh local state immediately for snappy feel
      const res = await fetch('/api/comments?type=general&id=0');
      if (res.ok) {
        const data = await res.json();
        setComments(data);
      }
    } catch (error) {
      toast.error("The whisper was lost in the wind");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteComment(id);
      // Immediate local update
      setComments(prev => prev.filter(c => c.id !== id));
      toast.success("Story banished from the table");
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  return (
    <div className="flex flex-col h-[600px] border border-primary/20 rounded-[2rem] bg-black/40 backdrop-blur-3xl overflow-hidden shadow-2xl relative">
      {/* Chat Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-primary/10 bg-primary/5">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-primary" />
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">tavern.shoutbox</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[8px] font-black uppercase tracking-widest text-green-500/70">Live Feed</span>
          </div>
          <span className="text-[9px] font-bold text-muted-foreground/40 font-mono">#{comments.length} MSG</span>
        </div>
      </div>

      {/* Message Log */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 flex flex-col gap-2 font-mono"
      >
        {comments.slice().reverse().map((comment) => (
          <div key={comment.id} className="group flex flex-col gap-1 hover:bg-white/[0.02] -mx-2 px-2 py-1 rounded-lg transition-colors">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-[10px] text-muted-foreground/30">[{format(new Date(comment.created_at), "HH:mm")}]</span>
              <span className={cn(
                "text-[11px] font-black uppercase tracking-tight",
                comment.user_id === currentUser?.id ? "text-primary" : "text-amber-500/80"
              )}>
                {comment.username}
              </span>
              {comment.character_class && (
                <span className="text-[8px] font-bold uppercase text-muted-foreground/20 italic">&lt;{comment.character_class}&gt;</span>
              )}
              <span className="text-xs text-muted-foreground/90 break-words leading-relaxed">
                {comment.content}
              </span>
              {comment.user_id === currentUser?.id && (
                <button 
                  onClick={() => handleDelete(comment.id)}
                  className="ml-auto opacity-0 group-hover:opacity-100 text-muted-foreground/20 hover:text-destructive transition-all"
                  title="Banish story"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              )}
              </div>
              </div>

        ))}

        {comments.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center opacity-10 grayscale gap-4">
            <Ghost className="h-12 w-12" />
            <span className="text-[10px] font-black uppercase tracking-[0.5em]">Waiting for first contact...</span>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-primary/10 bg-black/20">
        {currentUser ? (
          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="relative flex-1 group">
              <div className="absolute left-3 top-3.5 flex items-center gap-1 opacity-20 group-focus-within:opacity-100 transition-opacity">
                <Hash className="h-3 w-3 text-primary" />
              </div>
              <Input
                placeholder="Type a message to the tavern..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="bg-muted/10 border-primary/5 h-10 text-xs font-mono pl-8 focus-visible:ring-primary/20 placeholder:opacity-30"
                autoComplete="off"
              />
            </div>
            <Button size="icon" disabled={!content.trim() || loading} className="h-10 w-10 rounded-xl shrink-0 shadow-lg shadow-primary/10 transition-transform active:scale-90">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        ) : (
          <div className="h-10 flex items-center justify-center bg-muted/5 border border-dashed border-primary/10 rounded-xl">
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40">Identify yourself to speak</span>
          </div>
        )}
      </div>
    </div>
  );
}
