import { useEffect, useRef, useState } from "react";

export default function Receiver() {
  const socket = useRef(null);
  const pcRef = useRef(null);
  const videoRef = useRef(null);
  const pendingIce = useRef([]);
  const [audioEnabled, setAudioEnabled] = useState(false);

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8080");
    socket.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "receiver" }));
    };

    ws.onmessage = async (event) => {
      const msg = JSON.parse(event.data);

      // --- OFFER ---
      if (msg.type === "create-offer") {
        const pc = new RTCPeerConnection();
        pcRef.current = pc;

        // Prepare media container
        const remoteStream = new MediaStream();
        videoRef.current.srcObject = remoteStream;

        pc.ontrack = (event) => {
          remoteStream.addTrack(event.track);
        };

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            socket.current.send(
              JSON.stringify({
                type: "ice-candidate",
                candidate: event.candidate,
              })
            );
          }
        };

        await pc.setRemoteDescription(msg.sdp);

        // Flush buffered ICE
        for (const c of pendingIce.current) {
          await pc.addIceCandidate(c);
        }
        pendingIce.current = [];

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        socket.current.send(
          JSON.stringify({
            type: "create-answer",
            sdp: answer,
          })
        );

        // Autoplay muted (required by browser)
        videoRef.current.muted = true;
        await videoRef.current.play();
      }

      // --- ICE ---
      if (msg.type === "ice-candidate") {
        if (pcRef.current?.remoteDescription) {
          await pcRef.current.addIceCandidate(msg.candidate);
        } else {
          pendingIce.current.push(msg.candidate);
        }
      }
    };

    return () => {
      ws.close();
      pcRef.current?.close();
    };
  }, []);

  const enableAudio = async () => {
    videoRef.current.muted = false;
    await videoRef.current.play();
    setAudioEnabled(true);
  };

  return (
    <div>
      <h2>Receiver</h2>

      <video
        ref={videoRef}
        autoPlay
        playsInline
      />

      {!audioEnabled && (
        <div>
          <button onClick={enableAudio}>Enable Audio 🔊</button>
        </div>
      )}
    </div>
  );
}
