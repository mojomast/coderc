'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

interface SessionUser {
  userId: string;
  username: string;
  role: 'OWNER' | 'EDITOR' | 'VIEWER';
  cursorPosition?: { line: number; column: number };
}

interface SessionState {
  sessionId: string | null;
  name: string | null;
  users: SessionUser[];
  cpuState: any;
  memoryState: string | null; // base64
  currentCode: string;
  isRecording: boolean;
  isConnected: boolean;
}

interface CollaborativeSessionContextValue {
  session: SessionState;
  socket: Socket | null;
  
  // Session management
  createSession: (name: string, computerId: string, description?: string) => Promise<string>;
  joinSession: (sessionIdOrCode: string) => Promise<void>;
  leaveSession: () => Promise<void>;
  
  // State updates
  updateCpuState: (cpuState: any) => void;
  updateMemory: (address: number, data: Buffer) => void;
  updateCode: (code: string, cursorPosition?: { line: number; column: number }) => void;
  updateCursor: (position: { line: number; column: number }) => void;
  
  // Recording
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<void>;
  
  // Snapshots
  createSnapshot: (description?: string) => Promise<string>;
  loadSnapshot: (snapshotId: string) => Promise<void>;
}

const CollaborativeSessionContext = createContext<CollaborativeSessionContextValue | undefined>(undefined);

interface Props {
  children: React.ReactNode;
  userId: string;
  username: string;
  serverUrl?: string;
}

export function CollaborativeSessionProvider({ children, userId, username, serverUrl = 'http://localhost:4000' }: Props) {
  const [session, setSession] = useState<SessionState>({
    sessionId: null,
    name: null,
    users: [],
    cpuState: null,
    memoryState: null,
    currentCode: '',
    isRecording: false,
    isConnected: false,
  });

  const socketRef = useRef<Socket | null>(null);

  // Initialize Socket.IO connection
  useEffect(() => {
    const socket = io(serverUrl, {
      auth: { userId, username },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    // Connection events
    socket.on('connect', () => {
      console.log('Socket.IO connected');
      setSession((prev) => ({ ...prev, isConnected: true }));
    });

    socket.on('disconnect', () => {
      console.log('Socket.IO disconnected');
      setSession((prev) => ({ ...prev, isConnected: false }));
    });

    // Session events
    socket.on('session:joined', (data) => {
      console.log('Joined session:', data);
      setSession((prev) => ({
        ...prev,
        sessionId: data.sessionId,
        name: data.name,
        users: data.users,
        cpuState: data.cpuState,
        memoryState: data.memoryState,
        currentCode: data.currentCode,
        isRecording: data.isRecording,
      }));
    });

    socket.on('user:joined', (data) => {
      console.log('User joined:', data);
      setSession((prev) => ({
        ...prev,
        users: [
          ...prev.users,
          {
            userId: data.userId,
            username: data.username,
            role: data.role,
          },
        ],
      }));
    });

    socket.on('user:left', (data) => {
      console.log('User left:', data);
      setSession((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.userId !== data.userId),
      }));
    });

    // Batch sync updates
    socket.on('sync:batch', (data) => {
      const { updates } = data;

      setSession((prev) => {
        const newState = { ...prev };

        // Apply CPU state updates
        if (updates.cpu_state && updates.cpu_state.length > 0) {
          newState.cpuState = updates.cpu_state[updates.cpu_state.length - 1].data;
        }

        // Apply memory updates
        if (updates.memory_update) {
          // Memory updates will be handled separately by simulator
        }

        // Apply code updates
        if (updates.code_update && updates.code_update.length > 0) {
          const lastUpdate = updates.code_update[updates.code_update.length - 1];
          newState.currentCode = lastUpdate.data.code;
        }

        // Apply cursor updates
        if (updates.cursor_move) {
          for (const update of updates.cursor_move) {
            const userIndex = newState.users.findIndex((u) => u.userId === update.userId);
            if (userIndex !== -1) {
              newState.users[userIndex].cursorPosition = update.data;
            }
          }
        }

        return newState;
      });
    });

    // Recording events
    socket.on('recording:started', () => {
      setSession((prev) => ({ ...prev, isRecording: true }));
    });

    socket.on('recording:stopped', () => {
      setSession((prev) => ({ ...prev, isRecording: false }));
    });

    // Snapshot events
    socket.on('snapshot:loaded', (data) => {
      setSession((prev) => ({
        ...prev,
        currentCode: data.code,
        cpuState: data.cpuState,
        memoryState: data.memoryState,
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, [serverUrl, userId, username]);

  // Create session
  const createSession = useCallback(
    async (name: string, computerId: string, description?: string): Promise<string> => {
      return new Promise((resolve, reject) => {
        if (!socketRef.current) {
          return reject(new Error('Socket not connected'));
        }

        socketRef.current.emit('session:create', { name, computerId, description }, (response: any) => {
          if (response.error) {
            reject(new Error(response.error));
          } else {
            resolve(response.sessionId);
          }
        });
      });
    },
    []
  );

  // Join session
  const joinSession = useCallback(async (sessionIdOrCode: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current) {
        return reject(new Error('Socket not connected'));
      }

      socketRef.current.emit('session:join', { sessionIdOrCode }, (response: any) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve();
        }
      });
    });
  }, []);

  // Leave session
  const leaveSession = useCallback(async (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current || !session.sessionId) {
        return reject(new Error('Not in a session'));
      }

      socketRef.current.emit('session:leave', { sessionId: session.sessionId }, (response: any) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          setSession((prev) => ({
            ...prev,
            sessionId: null,
            name: null,
            users: [],
          }));
          resolve();
        }
      });
    });
  }, [session.sessionId]);

  // Update CPU state
  const updateCpuState = useCallback(
    (cpuState: any) => {
      if (!socketRef.current || !session.sessionId) return;

      socketRef.current.emit('session:cpu_update', {
        sessionId: session.sessionId,
        cpuState,
      });
    },
    [session.sessionId]
  );

  // Update memory
  const updateMemory = useCallback(
    (address: number, data: Buffer) => {
      if (!socketRef.current || !session.sessionId) return;

      socketRef.current.emit('session:memory_update', {
        sessionId: session.sessionId,
        address,
        data: data.toString('base64'),
      });
    },
    [session.sessionId]
  );

  // Update code
  const updateCode = useCallback(
    (code: string, cursorPosition?: { line: number; column: number }) => {
      if (!socketRef.current || !session.sessionId) return;

      socketRef.current.emit('session:code_update', {
        sessionId: session.sessionId,
        code,
        cursorPosition,
      });
    },
    [session.sessionId]
  );

  // Update cursor
  const updateCursor = useCallback(
    (position: { line: number; column: number }) => {
      if (!socketRef.current || !session.sessionId) return;

      socketRef.current.emit('session:cursor_move', {
        sessionId: session.sessionId,
        position,
      });
    },
    [session.sessionId]
  );

  // Start recording
  const startRecording = useCallback(async (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current || !session.sessionId) {
        return reject(new Error('Not in a session'));
      }

      socketRef.current.emit('session:start_recording', { sessionId: session.sessionId }, (response: any) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve();
        }
      });
    });
  }, [session.sessionId]);

  // Stop recording
  const stopRecording = useCallback(async (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current || !session.sessionId) {
        return reject(new Error('Not in a session'));
      }

      socketRef.current.emit('session:stop_recording', { sessionId: session.sessionId }, (response: any) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve();
        }
      });
    });
  }, [session.sessionId]);

  // Create snapshot
  const createSnapshot = useCallback(
    async (description?: string): Promise<string> => {
      return new Promise((resolve, reject) => {
        if (!socketRef.current || !session.sessionId) {
          return reject(new Error('Not in a session'));
        }

        socketRef.current.emit('session:create_snapshot', { sessionId: session.sessionId, description }, (response: any) => {
          if (response.error) {
            reject(new Error(response.error));
          } else {
            resolve(response.snapshotId);
          }
        });
      });
    },
    [session.sessionId]
  );

  // Load snapshot
  const loadSnapshot = useCallback(
    async (snapshotId: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (!socketRef.current || !session.sessionId) {
          return reject(new Error('Not in a session'));
        }

        socketRef.current.emit('session:load_snapshot', { sessionId: session.sessionId, snapshotId }, (response: any) => {
          if (response.error) {
            reject(new Error(response.error));
          } else {
            resolve();
          }
        });
      });
    },
    [session.sessionId]
  );

  const value: CollaborativeSessionContextValue = {
    session,
    socket: socketRef.current,
    createSession,
    joinSession,
    leaveSession,
    updateCpuState,
    updateMemory,
    updateCode,
    updateCursor,
    startRecording,
    stopRecording,
    createSnapshot,
    loadSnapshot,
  };

  return (
    <CollaborativeSessionContext.Provider value={value}>
      {children}
    </CollaborativeSessionContext.Provider>
  );
}

export function useCollaborativeSession() {
  const context = useContext(CollaborativeSessionContext);
  if (!context) {
    throw new Error('useCollaborativeSession must be used within CollaborativeSessionProvider');
  }
  return context;
}
