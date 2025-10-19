'use client';

import React from 'react';
import { useCollaborativeSession } from '../../contexts/CollaborativeSessionProvider';

interface UserAvatarProps {
  username: string;
  role: 'OWNER' | 'EDITOR' | 'VIEWER';
  isActive?: boolean;
}

function UserAvatar({ username, role, isActive = true }: UserAvatarProps) {
  const initial = username.charAt(0).toUpperCase();
  
  const roleColors = {
    OWNER: 'bg-retro-amber',
    EDITOR: 'bg-retro-green',
    VIEWER: 'bg-retro-blue',
  };

  const roleLabels = {
    OWNER: '👑',
    EDITOR: '✏️',
    VIEWER: '👁️',
  };

  return (
    <div className="flex items-center gap-2 p-2 rounded border border-retro-green/30 bg-crt-black/50">
      <div
        className={`w-8 h-8 rounded-full ${roleColors[role]} flex items-center justify-center text-crt-black font-bold ${
          !isActive ? 'opacity-50' : ''
        }`}
      >
        {initial}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-retro-green truncate font-mono">{username}</div>
        <div className="text-xs text-retro-green/60 flex items-center gap-1">
          <span>{roleLabels[role]}</span>
          <span>{role}</span>
        </div>
      </div>
      {isActive && (
        <div className="w-2 h-2 bg-retro-green rounded-full animate-pulse" title="Active" />
      )}
    </div>
  );
}

export function UserPresencePanel() {
  const { session } = useCollaborativeSession();

  if (!session.sessionId) {
    return (
      <div className="bg-crt-black border-2 border-retro-green p-4 rounded">
        <div className="text-retro-green/50 text-center text-sm font-mono">
          Not in a session
        </div>
      </div>
    );
  }

  return (
    <div className="bg-crt-black border-2 border-retro-green rounded shadow-[0_0_10px_rgba(0,255,0,0.3)]">
      {/* Header */}
      <div className="border-b border-retro-green/30 p-3 bg-retro-green/5">
        <h3 className="text-retro-green font-bold text-sm font-mono flex items-center gap-2">
          <span className="text-lg">👥</span>
          <span>SESSION PARTICIPANTS</span>
          <span className="ml-auto bg-retro-green/20 px-2 py-0.5 rounded text-xs">
            {session.users.length}/{session.users.length + 10}
          </span>
        </h3>
      </div>

      {/* Session Info */}
      <div className="p-3 border-b border-retro-green/30 bg-crt-black/50">
        <div className="text-xs font-mono space-y-1">
          <div className="flex justify-between">
            <span className="text-retro-green/60">Session:</span>
            <span className="text-retro-green">{session.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-retro-green/60">Status:</span>
            <span className={`${session.isConnected ? 'text-retro-green' : 'text-red-500'} flex items-center gap-1`}>
              <span className={`w-2 h-2 rounded-full ${session.isConnected ? 'bg-retro-green' : 'bg-red-500'}`} />
              {session.isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          {session.isRecording && (
            <div className="flex justify-between">
              <span className="text-retro-green/60">Recording:</span>
              <span className="text-red-500 flex items-center gap-1 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                REC
              </span>
            </div>
          )}
        </div>
      </div>

      {/* User List */}
      <div className="p-3 space-y-2 max-h-[400px] overflow-y-auto">
        {session.users.length === 0 ? (
          <div className="text-retro-green/50 text-center text-xs font-mono py-4">
            No participants yet
          </div>
        ) : (
          session.users.map((user) => (
            <UserAvatar
              key={user.userId}
              username={user.username}
              role={user.role}
              isActive={true}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-retro-green/30 p-2 bg-retro-green/5">
        <div className="text-xs text-retro-green/60 font-mono text-center">
          Live collaboration enabled
        </div>
      </div>
    </div>
  );
}
