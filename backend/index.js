import WebSocket, { WebSocketServer } from 'ws';

const wss = new WebSocketServer({port:8080})

let sender=null,receiver=null;

wss.on('connection', function connection(ws) {
    ws.on('error', console.error);
  
    ws.on('message', function message(data) {
        const msg = JSON.parse(data);
        if(msg.type=='sender'){
            console.log("sender set")
            sender = ws;
        }else if(msg.type=='receiver'){
            console.log("receiver set")
            receiver= ws;
        }else if(msg.type=='create-offer'){
                receiver.send(JSON.stringify({
                    type:'create-offer',
                    sdp: msg.sdp
                }))
        }else if(msg.type=='create-answer'){
            sender.send(JSON.stringify({
                type:'create-answer',
                sdp:msg.sdp
            }))
        }else if(msg.type=='ice-candidate'){
            if(ws==sender){
                receiver.send(JSON.stringify({
                    type:'ice-candidate',
                    candidate:msg.candidate
                }))
            }else{
                sender.send(JSON.stringify({
                    type:'ice-candidate',
                    candidate:msg.candidate
                }))
            }
        }

    });
  
    
});