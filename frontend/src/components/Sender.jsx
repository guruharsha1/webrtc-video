import { useEffect, useRef } from "react";

export default function Sender() {
  const socket = useRef(null);
  const pcRef = useRef(null);
  const pendingIce = useRef([]);
  const videoRef = useRef(null);
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8080");
    socket.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "sender" }));
    };

    ws.onmessage = async (event) => {
      const msg = JSON.parse(event.data);

      if (msg.type === "create-answer") {
        if (!pcRef.current) return;

        await pcRef.current.setRemoteDescription(msg.sdp);

        // flush queued ICE
        for (const c of pendingIce.current) {
          await pcRef.current.addIceCandidate(c);
        }
        pendingIce.current = [];
      }

      if (msg.type === "ice-candidate") {
        if (pcRef.current?.remoteDescription) {
          await pcRef.current.addIceCandidate(msg.candidate);
        } else {
          pendingIce.current.push(msg.candidate);
        }
      }
    };
  }, []);

  async function startVideo() {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    videoRef.current.srcObject = stream
    await videoRef.current.play()
    pcRef.current = new RTCPeerConnection();

    const pc = pcRef.current;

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

    pc.onnegotiationneeded = async () => {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.current.send(
        JSON.stringify({
          type: "create-offer",
          sdp: pc.localDescription,
        })
      );
    };

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

  }

  return (
    <div>
      <h2>Sender</h2>
      <button onClick={startVideo}>Start Video</button>
      <video ref={videoRef}></video>
    </div>
  );
}
