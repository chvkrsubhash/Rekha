import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type Konva from 'konva';
import { Hand, Send, LogOut, Mic, MicOff, Eye, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { WhiteboardCanvas } from '@/components/whiteboard/WhiteboardCanvas';
import { useAuthStore, useWhiteboardStore } from '@/store';
import { sessionsAPI } from '@/lib/api';
import { showError, showInfo } from '@/components/ui/Toast';
import type { CanvasObject } from '@/types';
import { cn } from '@/utils/cn';

interface ChatItem {
  id: string;
  user_id: string;
  user_name: string;
  role: string;
  message: string;
  created_at: string;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export function StudentView() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const stageRef = useRef<Konva.Stage | null>(null);

  const user = useAuthStore((s) => s.user);
  const { initLesson } = useWhiteboardStore();

  const [handRaised, setHandRaised] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatItem[]>([]);
  const [watchingCount, setWatchingCount] = useState(1);
  const [connected, setConnected] = useState(false);
  const [chatOpen, setChatOpen] = useState(true);

  const lastChatTimeRef = useRef<string | undefined>(undefined);
  const lastSignalTimeRef = useRef<string | undefined>(undefined);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initLesson(sessionId || 'student-view', [], []);
  }, [sessionId, initLesson]);

  const stopMic = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    pcRef.current?.close();
    pcRef.current = null;
    setMicEnabled(false);
    if (sessionId) {
      sessionsAPI.presence(sessionId, { action: 'heartbeat', mic_enabled: false }).catch(() => {});
    }
  }, [sessionId]);

  // Presence & heartbeat for live attendance
  useEffect(() => {
    if (!sessionId) return;
    sessionsAPI
      .presence(sessionId, { action: 'join', hand_raised: false, mic_enabled: false })
      .then(() => setConnected(true))
      .catch(() => {});

    const hb = setInterval(() => {
      sessionsAPI
        .presence(sessionId, { action: 'heartbeat' })
        .catch(() => {});
    }, 5000);

    return () => {
      clearInterval(hb);
      stopMic();
      sessionsAPI.presence(sessionId, { action: 'leave' }).catch(() => {});
    };
  }, [sessionId, stopMic]);

  // Poll session state: canvas updates, watching count, chat, WebRTC signals
  useEffect(() => {
    if (!sessionId) return;
    let active = true;

    const poll = async () => {
      try {
        const state = await sessionsAPI.getState(sessionId, {
          since_chat: lastChatTimeRef.current,
          since_signal: lastSignalTimeRef.current,
        });
        if (!active) return;

        setConnected(true);
        setWatchingCount(state.watching_students_count ?? 1);

        if (state.session_status === 'ended') {
          showInfo('The teacher has ended the live session.');
          navigate('/student');
          return;
        }

        if (state.canvas?.objects) {
          const objs: CanvasObject[] = state.canvas.objects;
          const store = useWhiteboardStore.getState();
          store.initLesson(sessionId, store.pages, objs);
        }

        if (Array.isArray(state.chat) && state.chat.length > 0) {
          setChatMessages((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            const next = [...prev];
            for (const m of state.chat) {
              if (!seen.has(m.id)) next.push(m);
            }
            return next;
          });
          lastChatTimeRef.current = state.chat[state.chat.length - 1].created_at;
        }

        if (Array.isArray(state.signals) && state.signals.length > 0) {
          lastSignalTimeRef.current = state.signals[state.signals.length - 1].created_at;
          for (const sig of state.signals) {
            if (sig.kind === 'answer' && pcRef.current) {
              await pcRef.current
                .setRemoteDescription(new RTCSessionDescription(sig.payload as RTCSessionDescriptionInit))
                .catch(() => {});
            } else if (sig.kind === 'ice' && pcRef.current && sig.payload) {
              await pcRef.current
                .addIceCandidate(new RTCIceCandidate(sig.payload as RTCIceCandidateInit))
                .catch(() => {});
            } else if (sig.kind === 'mute_request') {
              stopMic();
              showInfo('The teacher muted your microphone.');
            }
          }
        }
      } catch {
        if (active) setConnected(false);
      }
    };

    poll();
    const id = setInterval(poll, 1500);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [sessionId, navigate, stopMic]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const toggleHand = async () => {
    if (!sessionId) return;
    const next = !handRaised;
    setHandRaised(next);
    await sessionsAPI.presence(sessionId, { action: 'heartbeat', hand_raised: next }).catch(() => {});
  };

  const toggleMic = async () => {
    if (!sessionId) return;
    if (micEnabled) {
      stopMic();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sessionsAPI
            .sendSignal(sessionId, {
              to_user_id: 'teacher',
              kind: 'ice',
              payload: event.candidate.toJSON(),
            })
            .catch(() => {});
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sessionsAPI.sendSignal(sessionId, {
        to_user_id: 'teacher',
        kind: 'offer',
        payload: offer,
      });

      setMicEnabled(true);
      await sessionsAPI.presence(sessionId, { action: 'heartbeat', mic_enabled: true });
      showInfo('Microphone on — teacher can hear you');
    } catch {
      showError('Microphone permission denied or unavailable.');
      stopMic();
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId || !chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    try {
      const msg = await sessionsAPI.sendChat(sessionId, text);
      setChatMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      lastChatTimeRef.current = msg.created_at;
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-white">
      <header className="flex h-12 items-center justify-between border-b border-slate-200 px-4">
        <div className="flex items-center gap-2">
          <Badge variant={connected ? 'success' : 'warning'}>
            {connected ? 'Connected to Class' : 'Connecting...'}
          </Badge>
          <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
            <Eye className="h-3.5 w-3.5 text-primary" />
            {watchingCount} watching
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={micEnabled ? 'primary' : 'secondary'}
            onClick={toggleMic}
            leftIcon={micEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
          >
            {micEnabled ? 'Mic On' : 'Speak'}
          </Button>
          <Button
            size="sm"
            variant={handRaised ? 'primary' : 'secondary'}
            onClick={toggleHand}
            leftIcon={<Hand className="h-3.5 w-3.5" />}
          >
            {handRaised ? 'Hand Raised' : 'Raise Hand'}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setChatOpen((o) => !o)}
            leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
          >
            Chat ({chatMessages.length})
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => navigate('/student')}
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
          >
            Leave
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <div className="relative flex-1">
          <WhiteboardCanvas stageRef={stageRef} readOnly />
        </div>

        {chatOpen && (
          <aside className="flex w-72 flex-col border-l border-slate-200 bg-slate-50">
            <div className="border-b border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800">
              Class Chat
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {chatMessages.length === 0 ? (
                <p className="mt-4 text-center text-[11px] text-slate-500">
                  Ask questions or chat with your class here.
                </p>
              ) : (
                chatMessages.map((m) => {
                  const isMe = m.user_id === user?.id;
                  return (
                    <div
                      key={m.id}
                      className={cn(
                        'rounded-lg border p-2 text-xs',
                        isMe ? 'border-teal-200 bg-teal-50/60' : 'border-slate-200 bg-white'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {m.user_name} {m.role !== 'student' && '(Teacher)'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-700 break-words">{m.message}</p>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendChat} className="flex items-center gap-1.5 border-t border-slate-200 bg-white p-2.5">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                className="h-8 flex-1 rounded-md border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-primary focus:outline-none"
              />
              <Button type="submit" size="sm" leftIcon={<Send className="h-3.5 w-3.5" />}>
                Send
              </Button>
            </form>
          </aside>
        )}
      </div>
    </div>
  );
}
