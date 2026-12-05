import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type Konva from 'konva';
import {
  Hand,
  MessageSquare,
  PhoneOff,
  Users,
  Volume2,
  VolumeX,
  Send,
  Mic,
  MicOff,
  Download,
  Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { WhiteboardCanvas } from '@/components/whiteboard/WhiteboardCanvas';
import { TeachingToolbar } from '@/components/whiteboard/toolbar/TeachingToolbar';
import { ImageInserter } from '@/components/whiteboard/resources/ImageInserter';
import { useAuthStore, useWhiteboardStore } from '@/store';
import { sessionsAPI } from '@/lib/api';
import { showInfo, showSuccess } from '@/components/ui/Toast';
import { cn } from '@/utils/cn';

interface AttendanceRecord {
  user_id: string;
  user_name: string;
  role: string;
  status: 'watching' | 'left';
  is_watching: boolean;
  hand_raised: boolean;
  mic_enabled: boolean;
  is_speaking: boolean;
  joined_at: string;
  last_seen_at: string;
}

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

export function LiveSession() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const stageRef = useRef<Konva.Stage | null>(null);

  const user = useAuthStore((s) => s.user);
  const { initLesson, objects, currentPageId } = useWhiteboardStore();

  const [connected, setConnected] = useState(false);
  const [watchingStudentsCount, setWatchingStudentsCount] = useState(0);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatItem[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [activeTab, setActiveTab] = useState<'attendance' | 'chat'>('attendance');
  const [hearStudents, setHearStudents] = useState(true);
  const [imgModalOpen, setImgModalOpen] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});

  const lastChatTimeRef = useRef<string | undefined>(undefined);
  const lastSignalTimeRef = useRef<string | undefined>(undefined);
  const peerConnectionsRef = useRef<Record<string, RTCPeerConnection>>({});
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initLesson(sessionId || 'live-session', [], []);
  }, [sessionId, initLesson]);

  // Teacher presence & heartbeat
  useEffect(() => {
    if (!sessionId) return;
    sessionsAPI.presence(sessionId, { action: 'join' }).then(() => setConnected(true)).catch(() => {});
    const hb = setInterval(() => {
      sessionsAPI.presence(sessionId, { action: 'heartbeat' }).catch(() => {});
    }, 5000);
    return () => {
      clearInterval(hb);
      sessionsAPI.presence(sessionId, { action: 'leave' }).catch(() => {});
    };
  }, [sessionId]);

  // Handle incoming WebRTC signals from students who want to speak
  const handleSignal = useCallback(
    async (sig: { from_user_id: string; from_user_name?: string; kind: string; payload: unknown }) => {
      if (!sessionId) return;
      const peerId = sig.from_user_id;

      if (sig.kind === 'offer') {
        peerConnectionsRef.current[peerId]?.close();
        const pc = new RTCPeerConnection(RTC_CONFIG);
        peerConnectionsRef.current[peerId] = pc;

        pc.ontrack = (event) => {
          const stream = event.streams[0];
          if (stream) {
            setRemoteStreams((prev) => ({ ...prev, [peerId]: stream }));
          }
        };

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            sessionsAPI
              .sendSignal(sessionId, {
                to_user_id: peerId,
                kind: 'ice',
                payload: event.candidate.toJSON(),
              })
              .catch(() => {});
          }
        };

        await pc.setRemoteDescription(new RTCSessionDescription(sig.payload as RTCSessionDescriptionInit));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await sessionsAPI.sendSignal(sessionId, {
          to_user_id: peerId,
          kind: 'answer',
          payload: answer,
        });
      } else if (sig.kind === 'ice') {
        const pc = peerConnectionsRef.current[peerId];
        if (pc && sig.payload) {
          await pc.addIceCandidate(new RTCIceCandidate(sig.payload as RTCIceCandidateInit)).catch(() => {});
        }
      }
    },
    [sessionId]
  );

  // Poll session state: attendance, live watching count, chat, WebRTC signals
  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    const prevHands = new Set<string>();

    const poll = async () => {
      try {
        const state = await sessionsAPI.getState(sessionId, {
          since_chat: lastChatTimeRef.current,
          since_signal: lastSignalTimeRef.current,
        });
        if (!active) return;
        setConnected(true);
        setWatchingStudentsCount(state.watching_students_count ?? 0);

        const list: AttendanceRecord[] = state.attendance || [];
        setAttendance(list);

        // Notify on newly raised hands
        list.forEach((a) => {
          if (a.hand_raised && a.is_watching && !prevHands.has(a.user_id)) {
            showInfo(`${a.user_name} raised their hand`);
          }
          if (a.hand_raised && a.is_watching) prevHands.add(a.user_id);
          else prevHands.delete(a.user_id);
        });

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
            handleSignal(sig);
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
      Object.values(peerConnectionsRef.current).forEach((pc) => pc.close());
      peerConnectionsRef.current = {};
    };
  }, [sessionId, handleSignal]);

  // Scroll chat to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Sync canvas objects to watching students (debounced)
  useEffect(() => {
    if (!sessionId) return;
    const timer = setTimeout(() => {
      sessionsAPI
        .syncCanvas(sessionId, {
          page_id: currentPageId,
          objects: Object.values(objects),
        })
        .catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [sessionId, objects, currentPageId]);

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

  const handleMuteStudent = async (studentId: string) => {
    if (!sessionId) return;
    await sessionsAPI
      .sendSignal(sessionId, {
        to_user_id: studentId,
        kind: 'mute_request',
        payload: { muted: true },
      })
      .catch(() => {});
    showInfo('Mute request sent to student');
  };

  const handleExportAttendance = () => {
    const rows = [
      ['Name', 'Role', 'Status', 'Joined At', 'Last Seen'],
      ...attendance.map((a) => [
        a.user_name,
        a.role,
        a.is_watching ? 'Watching' : 'Left',
        new Date(a.joined_at).toLocaleString(),
        new Date(a.last_seen_at).toLocaleString(),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-${sessionId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showSuccess('Attendance CSV exported');
  };

  const handleEndSession = async () => {
    if (sessionId) {
      await sessionsAPI.endSession(sessionId).catch(() => {});
    }
    showSuccess('Live session ended');
    navigate('/dashboard');
  };

  const studentAttendance = attendance.filter((a) => a.user_id !== user?.id && a.role === 'student');
  const raisedHands = studentAttendance.filter((a) => a.is_watching && a.hand_raised);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white">
      {/* Hidden audio elements so teacher hears watching students */}
      {Object.entries(remoteStreams).map(([peerId, stream]) => (
        <StudentAudioPlayer key={peerId} stream={stream} muted={!hearStudents} />
      ))}

      <div className="relative flex-1">
        <div className="fixed left-4 top-3 z-[110] flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
          <Badge variant={connected ? 'success' : 'warning'}>
            {connected ? 'Live Class' : 'Connecting...'}
          </Badge>
          <span
            className="flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800"
            title="Students currently watching the canvas"
          >
            <Eye className="h-3.5 w-3.5" />
            {watchingStudentsCount} watching
          </span>
          <button
            type="button"
            onClick={() => setHearStudents((h) => !h)}
            title={hearStudents ? 'Hearing watching students (click to mute)' : 'Student audio muted (click to hear)'}
            className={cn(
              'flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium',
              hearStudents
                ? 'border-teal-200 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-slate-100 text-slate-600'
            )}
          >
            {hearStudents ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {hearStudents ? 'Audio On' : 'Audio Muted'}
          </button>
          <Button size="sm" variant="danger" onClick={handleEndSession} leftIcon={<PhoneOff className="h-3.5 w-3.5" />}>
            End
          </Button>
        </div>

        <WhiteboardCanvas stageRef={stageRef} />
        <TeachingToolbar
          onOpenEquationEditor={() => {}}
          onOpenGraphPlotter={() => {}}
          onOpenImageUpload={() => setImgModalOpen(true)}
          onOpenPDFUpload={() => {}}
        />
        <ImageInserter open={imgModalOpen} onOpenChange={setImgModalOpen} />
      </div>

      {/* Teacher Live Sidebar: Attendance + Chat */}
      <aside className="flex w-80 flex-col border-l border-slate-200 bg-slate-50">
        <div className="flex border-b border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setActiveTab('attendance')}
            className={cn(
              'flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors',
              activeTab === 'attendance'
                ? 'border-primary text-primary-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            )}
          >
            <Users className="h-3.5 w-3.5" />
            Attendance ({watchingStudentsCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={cn(
              'flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors',
              activeTab === 'chat'
                ? 'border-primary text-primary-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Chat ({chatMessages.length})
          </button>
        </div>

        {activeTab === 'attendance' ? (
          <div className="flex flex-1 flex-col overflow-y-auto p-3 gap-4">
            {/* Raised Hands */}
            {raisedHands.length > 0 && (
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                  <Hand className="h-3.5 w-3.5 text-amber-500" />
                  Raised Hands ({raisedHands.length})
                </h3>
                <div className="mt-1.5 space-y-1">
                  {raisedHands.map((h) => (
                    <div
                      key={h.user_id}
                      className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-medium text-amber-900">{h.user_name}</span>
                      <span className="text-[10px] text-amber-700">Hand up</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Attendance List */}
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-800">
                  Class Attendance ({studentAttendance.length})
                </h3>
                {studentAttendance.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportAttendance}
                    className="flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    <Download className="h-3 w-3" />
                    CSV
                  </button>
                )}
              </div>

              <div className="mt-2 space-y-1.5">
                {studentAttendance.length === 0 ? (
                  <p className="text-[11px] text-slate-500">No students have joined yet.</p>
                ) : (
                  studentAttendance.map((s) => (
                    <div
                      key={s.user_id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              'h-2 w-2 rounded-full',
                              s.is_watching ? 'bg-emerald-500' : 'bg-slate-300'
                            )}
                          />
                          <span className="truncate font-medium text-slate-900">{s.user_name}</span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-500">
                          {s.is_watching ? 'Watching' : 'Left'} · Joined {new Date(s.joined_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {s.mic_enabled && s.is_watching ? (
                          <button
                            type="button"
                            onClick={() => handleMuteStudent(s.user_id)}
                            title="Mic active — click to mute student"
                            className="rounded-md bg-teal-50 p-1.5 text-teal-700 hover:bg-red-50 hover:text-red-600"
                          >
                            <Mic className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <span className="p-1.5 text-slate-300" title="Mic muted">
                            <MicOff className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {chatMessages.length === 0 ? (
                <p className="text-center text-[11px] text-slate-500 mt-4">
                  No chat messages yet. Say hello to your class!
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
                placeholder="Message class..."
                className="h-8 flex-1 rounded-md border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-primary focus:outline-none"
              />
              <Button type="submit" size="sm" leftIcon={<Send className="h-3.5 w-3.5" />}>
                Send
              </Button>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
}

function StudentAudioPlayer({ stream, muted }: { stream: MediaStream; muted: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.srcObject = stream;
      audioRef.current.muted = muted;
    }
  }, [stream, muted]);
  return <audio ref={audioRef} autoPlay playsInline className="hidden" />;
}
