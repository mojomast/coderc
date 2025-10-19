import { Socket } from 'socket.io';
import { CollaborativeSessionManager } from '../CollaborativeSessionManager.js';
import { logger } from '../../utils/logger.js';

/**
 * Register session-related Socket.IO event handlers
 */
export function registerSessionHandlers(
  socket: Socket,
  sessionManager: CollaborativeSessionManager,
  userId: string,
  username: string
) {
  // Create a new session
  socket.on('session:create', async (data, callback) => {
    try {
      const { name, computerId, description } = data;
      
      if (!name || !computerId) {
        return callback({ error: 'Name and computerId are required' });
      }

      const sessionId = await sessionManager.createSession(
        name,
        computerId,
        userId,
        description
      );

      callback({ success: true, sessionId });
      logger.info(`User ${username} created session ${sessionId}`);
    } catch (error: any) {
      logger.error('Error creating session:', error);
      callback({ error: error.message });
    }
  });

  // Join an existing session
  socket.on('session:join', async (data, callback) => {
    try {
      const { sessionIdOrCode } = data;

      if (!sessionIdOrCode) {
        return callback({ error: 'Session ID or invite code is required' });
      }

      await sessionManager.joinSession(
        socket,
        sessionIdOrCode,
        userId,
        username
      );

      callback({ success: true });
    } catch (error: any) {
      logger.error('Error joining session:', error);
      callback({ error: error.message });
    }
  });

  // Leave session
  socket.on('session:leave', async (data, callback) => {
    try {
      const { sessionId } = data;

      if (!sessionId) {
        return callback({ error: 'Session ID is required' });
      }

      await sessionManager.leaveSession(socket, sessionId, userId);
      callback({ success: true });
    } catch (error: any) {
      logger.error('Error leaving session:', error);
      callback({ error: error.message });
    }
  });

  // Update CPU state
  socket.on('session:cpu_update', async (data) => {
    try {
      const { sessionId, cpuState } = data;

      if (!sessionId || !cpuState) {
        return;
      }

      await sessionManager.updateCpuState(sessionId, userId, cpuState);
    } catch (error: any) {
      logger.error('Error updating CPU state:', error);
    }
  });

  // Update memory
  socket.on('session:memory_update', async (data) => {
    try {
      const { sessionId, address, data: memoryData } = data;

      if (!sessionId || address === undefined || !memoryData) {
        return;
      }

      const buffer = Buffer.from(memoryData, 'base64');
      await sessionManager.updateMemory(sessionId, userId, address, buffer);
    } catch (error: any) {
      logger.error('Error updating memory:', error);
    }
  });

  // Update code
  socket.on('session:code_update', async (data) => {
    try {
      const { sessionId, code, cursorPosition } = data;

      if (!sessionId || !code) {
        return;
      }

      await sessionManager.updateCode(
        sessionId,
        userId,
        code,
        cursorPosition
      );
    } catch (error: any) {
      logger.error('Error updating code:', error);
    }
  });

  // Update cursor position
  socket.on('session:cursor_move', async (data) => {
    try {
      const { sessionId, position } = data;

      if (!sessionId || !position) {
        return;
      }

      await sessionManager.updateCursor(sessionId, userId, position);
    } catch (error: any) {
      logger.error('Error updating cursor:', error);
    }
  });

  // Start recording
  socket.on('session:start_recording', async (data, callback) => {
    try {
      const { sessionId } = data;

      if (!sessionId) {
        return callback({ error: 'Session ID is required' });
      }

      await sessionManager.startRecording(sessionId);
      callback({ success: true });
    } catch (error: any) {
      logger.error('Error starting recording:', error);
      callback({ error: error.message });
    }
  });

  // Stop recording
  socket.on('session:stop_recording', async (data, callback) => {
    try {
      const { sessionId } = data;

      if (!sessionId) {
        return callback({ error: 'Session ID is required' });
      }

      await sessionManager.stopRecording(sessionId);
      callback({ success: true });
    } catch (error: any) {
      logger.error('Error stopping recording:', error);
      callback({ error: error.message });
    }
  });

  // Create snapshot
  socket.on('session:create_snapshot', async (data, callback) => {
    try {
      const { sessionId, description } = data;

      if (!sessionId) {
        return callback({ error: 'Session ID is required' });
      }

      const snapshotId = await sessionManager.createSnapshot(
        sessionId,
        description
      );

      callback({ success: true, snapshotId });
    } catch (error: any) {
      logger.error('Error creating snapshot:', error);
      callback({ error: error.message });
    }
  });

  // Load snapshot
  socket.on('session:load_snapshot', async (data, callback) => {
    try {
      const { sessionId, snapshotId } = data;

      if (!sessionId || !snapshotId) {
        return callback({ error: 'Session ID and snapshot ID are required' });
      }

      await sessionManager.loadSnapshot(sessionId, snapshotId);
      callback({ success: true });
    } catch (error: any) {
      logger.error('Error loading snapshot:', error);
      callback({ error: error.message });
    }
  });

  // Handle disconnection
  socket.on('disconnect', async () => {
    try {
      await sessionManager.handleDisconnect(socket, userId);
      logger.info(`User ${username} disconnected`);
    } catch (error: any) {
      logger.error('Error handling disconnect:', error);
    }
  });
}
