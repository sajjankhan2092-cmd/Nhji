import { useEffect, useRef, useCallback } from 'react';
import type Peer from 'peerjs';
import type { DataConnection } from 'peerjs';

export function useRelayPolling(peerId: string | null) {
  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);
  const onDataRef = useRef<(data: any) => void>(() => {});

  // Hybrid Server Relay State & Refs
  const relayChannelIdRef = useRef<string | null>(null);
  const lastRelayMsgIdRef = useRef<string | null>(null);
  const processedMsgIdsRef = useRef<Set<string>>(new Set());
  const processedPayloadIdsRef = useRef<Set<string>>(new Set());

  // Polling loop for server-side hybrid message relay
  useEffect(() => {
    let active = true;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;

    const pollRelay = async () => {
      if (!relayChannelIdRef.current || !peerId) {
        if (active) {
          pollTimer = setTimeout(pollRelay, 1000);
        }
        return;
      }

      try {
        const url = `/api/relay/messages?channelId=${encodeURIComponent(
          relayChannelIdRef.current
        )}&sinceId=${lastRelayMsgIdRef.current || ''}&peerId=${encodeURIComponent(peerId)}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.messages) && data.messages.length > 0) {
            data.messages.forEach((msg: any) => {
              if (!processedMsgIdsRef.current.has(msg.id)) {
                processedMsgIdsRef.current.add(msg.id);
                lastRelayMsgIdRef.current = msg.id;

                if (onDataRef.current) {
                  onDataRef.current(msg.payload);
                }
              }
            });
          }
        }
      } catch (err) {
        console.error('Error polling relay messages:', err);
      }

      if (active) {
        pollTimer = setTimeout(pollRelay, 650);
      }
    };

    pollRelay();

    return () => {
      active = false;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [peerId]);

  // Unified data sender for PeerJS and Hybrid Server Relay
  const sendNetworkData = useCallback(
    (payload: any) => {
      if (!payload.id) {
        payload.id = 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
      }
      if (peerId) {
        payload.senderPeerId = peerId;
        if (!payload.peerId) payload.peerId = peerId;
      }

      processedMsgIdsRef.current.add(payload.id);
      processedPayloadIdsRef.current.add(payload.id);

      // 1. Send via PeerJS (WebRTC) if connected and open
      if (connRef.current && connRef.current.open) {
        try {
          connRef.current.send(payload);
        } catch (err) {
          console.warn('PeerJS connection send failed, falling back to relay:', err);
        }
      }

      // 2. Always backup/relay through the Express Server Relay
      if (relayChannelIdRef.current && peerId) {
        fetch('/api/relay/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channelId: relayChannelIdRef.current,
            senderPeerId: peerId,
            payload,
          }),
        }).catch((err) => {
          console.error('Relay send failed:', err);
        });
      }
    },
    [peerId]
  );

  return {
    peerRef,
    connRef,
    onDataRef,
    relayChannelIdRef,
    lastRelayMsgIdRef,
    processedMsgIdsRef,
    processedPayloadIdsRef,
    sendNetworkData,
  };
}
