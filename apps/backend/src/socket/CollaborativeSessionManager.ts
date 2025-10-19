import { Socket, Server } from 'socket.io';
import { PrismaClient, SessionStatus, ParticipantRole } from '@prisma/client';
import { logger } from '../utils/logger.js';
import crypto from 'crypto';

interface SessionUser {
  userId: string;
  username: string;
  socketId: string;
  role: ParticipantRole;
  cursorPosition?: { line: number; column: number };
  lastActivity: Date;
}

interface ActiveSession {
  id: string;
  users: Map<string, SessionUser>;
  cpuState: any;
  memoryState: Buffer | null;
  currentCode: string;
  isRecording: boolean;
  recordingEvents: Array<{ timestamp: number; type: string; data: any }>;
  recordingStartTime?: number;
}

interface SyncMessage {
  type: 'cpu_state' | 'memory_update' | 'code_update' | 'cursor_move';
  data: any;
  userId: string;
  timestamp: number;
}

export class CollaborativeSessionManager {
  private sessions: Map<string, ActiveSession> = new Map();
  private prisma: PrismaClient;
  private io: Server;
  private messageQueues: Map<string, SyncMessage[]> = new Map();
  private batchInterval = 50; // Batch updates every 50ms

  constructor(io: Server, prisma: PrismaClient) {
    this.io = io;
    this.prisma = prisma;
    this.startBatchProcessor();
  }

  /**
   * Create a new collaborative session
   */
  async createSession(
    name: string,
    computerId: string,
    ownerId: string,
    description?: string
  ): Promise<string> {
    const inviteCode = this.generateInviteCode();

    const session = await this.prisma.session.create({
      data: {
        name,
        description,
        computerId,
        inviteCode,
        status: SessionStatus.ACTIVE,
        participants: {
          create: {
            userId: ownerId,
            role: ParticipantRole.OWNER,
          },
        },
      },
      include: {
        participants: {
          include: {
            user: true,
          },
        },
      },
    });

    // Initialize in-memory session
    this.sessions.set(session.id, {
      id: session.id,
      users: new Map(),
      cpuState: null,
      memoryState: null,
      currentCode: '',
      isRecording: false,
      recordingEvents: [],
    });

    logger.info(`Created session ${session.id} with invite code ${inviteCode}`);
    return session.id;
  }

  /**
   * Join a session by ID or invite code
   */
  async joinSession(
    socket: Socket,
    sessionIdOrCode: string,
    userId: string,
    username: string
  ): Promise<void> {
    // Find session by ID or invite code
    const session = await this.prisma.session.findFirst({
      where: {
        OR: [
          { id: sessionIdOrCode },
          { inviteCode: sessionIdOrCode },
        ],
        status: SessionStatus.ACTIVE,
      },
      include: {
        participants: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!session) {
      throw new Error('Session not found or inactive');
    }

    // Check if user is already a participant
    let participant = session.participants.find((p) => p.userId === userId);

    if (!participant) {
      // Add as viewer by default
      participant = await this.prisma.sessionParticipant.create({
        data: {
          sessionId: session.id,
          userId,
          role: ParticipantRole.VIEWER,
        },
        include: {
          user: true,
        },
      });
    } else {
      // Update last activity
      await this.prisma.sessionParticipant.update({
        where: { id: participant.id },
        data: {
          leftAt: null,
          lastActivity: new Date(),
        },
      });
    }

    // Get or create active session
    let activeSession = this.sessions.get(session.id);
    if (!activeSession) {
      activeSession = {
        id: session.id,
        users: new Map(),
        cpuState: session.cpuState || null,
        memoryState: session.memoryState || null,
        currentCode: session.currentCode || '',
        isRecording: session.isRecording,
        recordingEvents: [],
      };
      this.sessions.set(session.id, activeSession);
    }

    // Add user to active session
    activeSession.users.set(userId, {
      userId,
      username,
      socketId: socket.id,
      role: participant.role,
      lastActivity: new Date(),
    });

    // Join Socket.IO room
    await socket.join(`session:${session.id}`);

    // Send current session state to joining user
    socket.emit('session:joined', {
      sessionId: session.id,
      name: session.name,
      users: Array.from(activeSession.users.values()).map((u) => ({
        userId: u.userId,
        username: u.username,
        role: u.role,
        cursorPosition: u.cursorPosition,
      })),
      cpuState: activeSession.cpuState,
      memoryState: activeSession.memoryState?.toString('base64'),
      currentCode: activeSession.currentCode,
      isRecording: activeSession.isRecording,
    });

    // Notify others that user joined
    socket.to(`session:${session.id}`).emit('user:joined', {
      userId,
      username,
      role: participant.role,
      timestamp: new Date().toISOString(),
    });

    logger.info(`User ${username} joined session ${session.id}`);
  }

  /**
   * Leave a session
   */
  async leaveSession(
    socket: Socket,
    sessionId: string,
    userId: string
  ): Promise<void> {
    const activeSession = this.sessions.get(sessionId);
    if (!activeSession) return;

    const user = activeSession.users.get(userId);
    if (!user) return;

    // Remove from active session
    activeSession.users.delete(userId);

    // Update database
    await this.prisma.sessionParticipant.updateMany({
      where: {
        sessionId,
        userId,
        leftAt: null,
      },
      data: {
        leftAt: new Date(),
      },
    });

    // Leave Socket.IO room
    await socket.leave(`session:${sessionId}`);

    // Notify others
    socket.to(`session:${sessionId}`).emit('user:left', {
      userId,
      username: user.username,
      timestamp: new Date().toISOString(),
    });

    // Clean up empty sessions
    if (activeSession.users.size === 0) {
      await this.saveSessionState(sessionId);
      this.sessions.delete(sessionId);
      logger.info(`Session ${sessionId} is now empty, state saved`);
    }

    logger.info(`User ${user.username} left session ${sessionId}`);
  }

  /**
   * Broadcast CPU state update
   */
  async updateCpuState(
    sessionId: string,
    userId: string,
    cpuState: any
  ): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    session.cpuState = cpuState;

    // Add to message queue for batching
    this.queueMessage(sessionId, {
      type: 'cpu_state',
      data: cpuState,
      userId,
      timestamp: Date.now(),
    });

    // Record event if recording
    if (session.isRecording) {
      session.recordingEvents.push({
        timestamp: Date.now() - (session.recordingStartTime || 0),
        type: 'cpu_state',
        data: cpuState,
      });
    }
  }

  /**
   * Broadcast memory update (diff-based)
   */
  async updateMemory(
    sessionId: string,
    userId: string,
    address: number,
    data: Buffer
  ): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    // Apply update to session memory
    if (!session.memoryState) {
      session.memoryState = Buffer.alloc(65536);
    }
    data.copy(session.memoryState, address);

    // Queue diff update
    this.queueMessage(sessionId, {
      type: 'memory_update',
      data: {
        address,
        data: data.toString('base64'),
      },
      userId,
      timestamp: Date.now(),
    });

    // Record event
    if (session.isRecording) {
      session.recordingEvents.push({
        timestamp: Date.now() - (session.recordingStartTime || 0),
        type: 'memory_update',
        data: { address, data: data.toString('base64') },
      });
    }
  }

  /**
   * Update code in session
   */
  async updateCode(
    sessionId: string,
    userId: string,
    code: string,
    cursorPosition?: { line: number; column: number }
  ): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    const user = session.users.get(userId);
    if (!user || user.role === ParticipantRole.VIEWER) return;

    session.currentCode = code;

    if (cursorPosition) {
      user.cursorPosition = cursorPosition;
    }

    // Queue code update
    this.queueMessage(sessionId, {
      type: 'code_update',
      data: {
        code,
        cursorPosition,
      },
      userId,
      timestamp: Date.now(),
    });

    // Record event
    if (session.isRecording) {
      session.recordingEvents.push({
        timestamp: Date.now() - (session.recordingStartTime || 0),
        type: 'code_update',
        data: { code, userId },
      });
    }
  }

  /**
   * Update user cursor position
   */
  async updateCursor(
    sessionId: string,
    userId: string,
    position: { line: number; column: number }
  ): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    const user = session.users.get(userId);
    if (!user) return;

    user.cursorPosition = position;

    // Queue cursor update
    this.queueMessage(sessionId, {
      type: 'cursor_move',
      data: position,
      userId,
      timestamp: Date.now(),
    });
  }

  /**
   * Start recording session
   */
  async startRecording(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session || session.isRecording) return;

    session.isRecording = true;
    session.recordingStartTime = Date.now();
    session.recordingEvents = [];

    await this.prisma.session.update({
      where: { id: sessionId },
      data: { isRecording: true },
    });

    await this.prisma.sessionRecording.create({
      data: {
        sessionId,
        events: [],
        duration: 0,
        startedAt: new Date(),
      },
    });

    this.io.to(`session:${sessionId}`).emit('recording:started', {
      timestamp: new Date().toISOString(),
    });

    logger.info(`Started recording session ${sessionId}`);
  }

  /**
   * Stop recording session
   */
  async stopRecording(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session || !session.isRecording) return;

    session.isRecording = false;
    const duration = Date.now() - (session.recordingStartTime || 0);

    await this.prisma.sessionRecording.update({
      where: { sessionId },
      data: {
        events: session.recordingEvents,
        duration,
        endedAt: new Date(),
      },
    });

    await this.prisma.session.update({
      where: { id: sessionId },
      data: { isRecording: false },
    });

    this.io.to(`session:${sessionId}`).emit('recording:stopped', {
      duration,
      timestamp: new Date().toISOString(),
    });

    logger.info(`Stopped recording session ${sessionId}, duration: ${duration}ms`);
  }

  /**
   * Create a snapshot of current session state
   */
  async createSnapshot(
    sessionId: string,
    description?: string
  ): Promise<string> {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');

    const snapshot = await this.prisma.sessionSnapshot.create({
      data: {
        sessionId,
        code: session.currentCode,
        cpuState: session.cpuState || {},
        memoryState: session.memoryState || Buffer.alloc(0),
        description,
      },
    });

    logger.info(`Created snapshot ${snapshot.id} for session ${sessionId}`);
    return snapshot.id;
  }

  /**
   * Load a snapshot
   */
  async loadSnapshot(sessionId: string, snapshotId: string): Promise<void> {
    const snapshot = await this.prisma.sessionSnapshot.findUnique({
      where: { id: snapshotId },
    });

    if (!snapshot || snapshot.sessionId !== sessionId) {
      throw new Error('Snapshot not found');
    }

    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not active');

    session.currentCode = snapshot.code;
    session.cpuState = snapshot.cpuState;
    session.memoryState = snapshot.memoryState;

    // Broadcast snapshot load to all users
    this.io.to(`session:${sessionId}`).emit('snapshot:loaded', {
      code: snapshot.code,
      cpuState: snapshot.cpuState,
      memoryState: snapshot.memoryState.toString('base64'),
      timestamp: new Date().toISOString(),
    });

    logger.info(`Loaded snapshot ${snapshotId} in session ${sessionId}`);
  }

  /**
   * Handle socket disconnect
   */
  async handleDisconnect(socket: Socket, userId: string): Promise<void> {
    for (const [sessionId, session] of this.sessions) {
      const user = session.users.get(userId);
      if (user && user.socketId === socket.id) {
        await this.leaveSession(socket, sessionId, userId);
      }
    }
  }

  /**
   * Save session state to database
   */
  private async saveSessionState(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    await this.prisma.session.update({
      where: { id: sessionId },
      data: {
        currentCode: session.currentCode,
        cpuState: session.cpuState,
        memoryState: session.memoryState,
      },
    });

    logger.info(`Saved state for session ${sessionId}`);
  }

  /**
   * Queue a message for batching
   */
  private queueMessage(sessionId: string, message: SyncMessage): void {
    if (!this.messageQueues.has(sessionId)) {
      this.messageQueues.set(sessionId, []);
    }
    this.messageQueues.get(sessionId)!.push(message);
  }

  /**
   * Process message queues in batches
   */
  private startBatchProcessor(): void {
    setInterval(() => {
      for (const [sessionId, messages] of this.messageQueues) {
        if (messages.length === 0) continue;

        // Group messages by type for efficient processing
        const grouped: Record<string, SyncMessage[]> = {};
        for (const msg of messages) {
          if (!grouped[msg.type]) grouped[msg.type] = [];
          grouped[msg.type].push(msg);
        }

        // Broadcast batched updates
        this.io.to(`session:${sessionId}`).emit('sync:batch', {
          updates: grouped,
          timestamp: Date.now(),
        });

        // Clear queue
        messages.length = 0;
      }
    }, this.batchInterval);
  }

  /**
   * Generate a unique invite code
   */
  private generateInviteCode(): string {
    return crypto.randomBytes(4).toString('hex').toUpperCase();
  }

  /**
   * Get active session info
   */
  getSessionInfo(sessionId: string): ActiveSession | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Get all active sessions
   */
  getActiveSessions(): string[] {
    return Array.from(this.sessions.keys());
  }
}
