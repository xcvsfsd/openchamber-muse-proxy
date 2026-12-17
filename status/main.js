(()=>{var P="openchamber.sdk",L=1;var CE=`
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [data-oc-scrolling] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [data-oc-scrolling] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [data-oc-scrolling]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [data-oc-scrolling] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;function QT(_){let T=_.documentElement;if(T.hasAttribute("data-oc-scrollbar-activity"))return;T.setAttribute("data-oc-scrollbar-activity","");let O=new WeakMap;_.addEventListener("scroll",(A)=>{let C=A.target===_?T:A.target;if(!(C instanceof Element))return;if(!C.hasAttribute("data-oc-scrolling"))C.setAttribute("data-oc-scrolling","");let N=O.get(C);if(N!==void 0)clearTimeout(N);O.set(C,setTimeout(()=>{O.delete(C),C.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var KS=`(${QT.toString()})(document);`;var DE=128,VE=65536;var y_=128;var h_=65536;var NE=8000,PE=192000,LE=120000;var YT=(_)=>{let T=[],O=0,A=0;return{push:(C)=>{T.push(C),A+=C.length;while(A-O>_&&T.length>1){let N=T.shift();A-=N?.length??0,O=0}},pull:(C)=>{let N=0;while(N<C.length&&T.length>0){let Y=T[0],I=Math.min(C.length-N,Y.length-O);if(C.set(Y.subarray(O,O+I),N),N+=I,O+=I,O>=Y.length)T.shift(),A-=Y.length,O=0}C.fill(0,N)},clear:()=>{T.length=0,O=0,A=0},get size(){return A-O}}};var FT=/^[a-z][a-z0-9-]{0,39}$/;var KT=(_)=>Object(_)===_&&!Array.isArray(_),WE=(_,T)=>Object.keys(_).every((O)=>T.includes(O)),BT=(_)=>String(_)===_&&_.length>=1&&_.length<=60,$T=(_)=>String(_)===_&&_.length>=1&&_.length<=80,ZT=(_)=>{if(!Array.isArray(_)||_.length>4)return!1;let T=new Set;for(let O of _){if(!KT(O)||!FT.test(O.id)||!BT(O.label))return!1;if(O.disabled!==void 0&&O.disabled!==!0&&O.disabled!==!1)return!1;if(T.has(O.id))return!1;if(T.add(O.id),O.kind==="button"){if(!WE(O,["kind","id","label","disabled"]))return!1;continue}if(O.kind!=="select"||!WE(O,["kind","id","label","value","options","disabled"]))return!1;if(!$T(O.value)||!Array.isArray(O.options)||O.options.length<1||O.options.length>16)return!1;let A=new Set;for(let C of O.options){if(!KT(C)||!WE(C,["value","label"])||!$T(C.value)||!BT(C.label)||A.has(C.value))return!1;A.add(C.value)}if(!A.has(O.value))return!1}return!0};var zT=["{id}","{segment}","{segments+}"];var PO=new Set(zT);var JT=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var WO=new Set(JT);var m_=20000000,g_=256;var QE=(_)=>("bytes"in _)?_.bytes.byteLength:_.content.length,kT=(_,T)=>{if(_.path!==T.path||_.readOnly!==T.readOnly)return!1;if(_.encoding==="text"||T.encoding==="text")return _.encoding==="text"&&T.encoding==="text"&&_.content===T.content;if(_.bytes.byteLength!==T.bytes.byteLength)return!1;for(let O=0;O<_.bytes.byteLength;O+=1)if(_.bytes[O]!==T.bytes[O])return!1;return!0};var jT=/^[A-Za-z0-9_-]{1,80}$/;var fT=["left","right","top","bottom"];var HT=(_,T=0,O={remaining:16000})=>{if(--O.remaining<0||T>=32)return!1;if(_===null)return!0;let A=Array.isArray(_)?_:Object(_)===_?Object.values(_):[];for(let C of A)if(!HT(C,T+1,O))return!1;return!0},YE=(_)=>{if(_===null||_===!0||_===!1)return!0;if(Array.isArray(_))return Object.keys(_).every((T)=>/^(0|[1-9]\d*)$/.test(T)&&Number(T)<_.length)&&_.every(YE);if(Object(_)===_){let T=Object.getPrototypeOf(_);return(T===null||T===Object.prototype)&&Object.values(_).every(YE)}return String(_)===_||Number.isFinite(_)},KE=(_)=>{try{if(String(_.id)!==_.id||!jT.test(_.id)||!Number.isFinite(_.anchor.x)||Math.abs(_.anchor.x)>1e5||!Number.isFinite(_.anchor.y)||Math.abs(_.anchor.y)>1e5||!Number.isFinite(_.anchor.width)||!Number.isFinite(_.anchor.height)||_.anchor.width<=0||_.anchor.height<=0||_.anchor.width>1e5||_.anchor.height>1e5||!Number.isInteger(_.width)||_.width<160||_.width>640||!Number.isInteger(_.height)||_.height<48||_.height>480||_.side!==void 0&&!fT.includes(_.side)||_.focus!==void 0&&_.focus!==!0&&_.focus!==!1||!HT(_.data)||!YE(_.data))return!1;return JSON.stringify(_.data).length<=16000}catch{return!1}};var $E=2000;var wT=["file","directory","other","missing"],FE=(_)=>Boolean(_&&"sessionId"in _),ZE=(_)=>Boolean(_&&"sent"in _&&!("sessionId"in _));var qT=/^[0-9a-f]{7,64}$/i,zE=(_)=>qT.test(_),c_=500,v_=32000,bT=16000,yT=128,hT=200,mT=2000,gT=16000,cT=80,vT=200,pT=16000;var dT=2000;var JE=20000,p_=1024,d_=2000000;var u_=64000,l_=8000,kE=4000;var jE=960000;var uT=999,lT=1e4,Z_=500,aT=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","UNSUPPORTED"],oT=["stopped","starting","ready","failed"],$S=new Set(aT),iT=(_)=>$S.has(_),nT=(_)=>_&&iT(_)?_:"HOST_REJECTED",C_=(_)=>{if(_===void 0)return!1;if(_===null||_===!0||_===!1)return!0;if(String(_)===_)return!0;if(Number(_)===_)return Number.isFinite(_);if(Array.isArray(_))return _.every(C_);if(Object(_)===_)return Object.values(_).every(C_);return!1},rT=(_)=>C_(_)&&JSON.stringify(_).length<=pT,xT=(_)=>_?.trim().slice(0,vT)??"",D_=(_)=>{let T=_.id.trim().slice(0,yT),O=_.title.trim().slice(0,hT),A=_.url.trim().slice(0,mT),C=_.text?.trim().slice(0,gT),N=_.author?.trim().slice(0,cT),Y=_.kind==="pull"?"pull":"issue",I={providerId:_.providerId.trim(),id:T,title:O||T,url:A,kind:Y};if(C)I.text=C;if(N)I.author=N;if(Y==="pull"){let k=xT(_.branches?.head),f=xT(_.branches?.base);if(k&&f)I.branches={head:k,base:f}}if(rT(_.data))I.data=_.data;return I},fE=(_)=>{let T=D_(_);if(_.projectId)T.projectId=_.projectId;if(_.navigation)T.navigation=_.navigation;if(_.worktree)T.worktree=_.worktree;return T},HE=(_)=>{let T={text:_.text.trim().slice(0,bT)};if(_.send)T.send=!0;return T},xE=(_)=>{if(_===null||!Number.isFinite(_))return null;return Math.min(uT,Math.max(0,Math.round(_)))},wE=(_)=>{if(!Number.isFinite(_))return 0;return Math.min(lT,Math.max(0,Math.ceil(_)))};var V_=(_)=>_.length>0&&_.length<=p_&&!_.includes("\x00")&&!_.includes("\\");var a_=(_)=>{if(!_.startsWith("/")||_.includes("\x00")||_.includes("\\")||_.includes("://"))return!1;if(_.length>dT)return!1;return!_.split("/").some((O)=>O==="."||O==="..")},FS=new Set(oT),qE=(_)=>Boolean(_&&"status"in _&&FS.has(String(_.status))&&!("body"in _)),o_=(_)=>Boolean(_&&"status"in _&&"body"in _&&Number.isInteger(_.status)),bE=(_)=>Boolean(_&&"content"in _&&String(_.content)===_.content),yE=(_)=>Boolean(_&&"written"in _&&_.written===!0),hE=(_)=>Boolean(_&&"entries"in _&&Array.isArray(_.entries)),ZS=new Set(wT),mE=(_)=>Boolean(_&&"kind"in _&&"size"in _&&ZS.has(String(_.kind))&&Number.isFinite(_.size)),gE=(_)=>Boolean(_&&"text"in _&&String(_.text)===_.text&&!("status"in _)),zS=new Set(["workspace","shells","ready","directory","session","connection","settings","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),JS=(_)=>Object(_)===_?_:null,BE=(_)=>String(_)===_&&_.length>0,kS=(_)=>{if(!BE(_.id))return null;if(_.ok===!0){let T={channel:P,v:L,type:"result",id:_.id,ok:!0};if(Object(_.payload)===_.payload)T.payload=_.payload;return T}if(_.ok===!1&&BE(_.error))return{channel:P,v:L,type:"result",id:_.id,ok:!1,error:_.error,code:nT(BE(_.code)?_.code:void 0)};return null},cE=(_)=>{let T=JS(_);if(!T||T.channel!==P||T.v!==L)return null;if(T.type==="result")return kS(T);if(!zS.has(String(T.type))||Object(T.payload)!==T.payload)return null;return T};var sT=(_)=>("key"in _)&&("metaKey"in _)&&("ctrlKey"in _),jS=(_)=>(_.metaKey||_.ctrlKey)&&!_.altKey&&!_.shiftKey&&_.key.toLowerCase()==="s";class X extends Error{code;constructor(_,T){super(T);this.name="HostRequestError",this.code=_}}var tT=()=>Promise.reject(new X("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),i_=()=>Promise.reject(new X("BAD_PATH",`File path must be 1 to ${p_} characters without NUL or backslash.`)),n_=(_)=>{if(_===void 0)return;if(Object(_)!==_||Array.isArray(_)||_.scope!==void 0&&_.scope!=="instance"&&_.scope!=="device")throw new X("HOST_REJECTED",'Storage scope must be "instance" or "device".');return _.scope==="device"?"device":void 0},V=(_)=>{return _.value+=1,`oc-${_.value}`},vE=(_={})=>{let T=_.target??("window"in globalThis?window:null);if(!T)throw new X("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let O=_.acceptSource??((E)=>E===T.parent),A=_.requestTimeoutMs??JE,C=new Set,N=new Set,Y=new Set,I=new Set,k=new Set,f=new Set,q=new Set,E_=new Set,i=new Set,U_=new Set,A_=new Set,R_=new Set,AE=[],Q_=null,Y_=null,H_=new Set,x_=new Set,K_=null,B_=null,RE=!1,M_=new Map,I_=new Map,X_=new Map,d=!1,D={value:0},G=null,n=null,$_=!1,F_=!1,RT=null,g=null,MT=(E)=>{if(!E)return null;return{sessionId:E.id,phase:E.busy?"started":"completed"}},b=(E)=>{T.parent.postMessage(E,"*")},IT=()=>{if(d||T.parent===T||R_.size===0||G?.features?.lateGenerateResults!==!0)return;b({channel:P,v:L,type:"generate-late-listen"})},K=(E,S)=>{for(let M of E)try{M(S)}catch(R){console.error(R)}},XT=(E)=>{if(!(E instanceof MessageEvent))return;if(!O(E.source))return;let S=cE(E.data);if(!S)return;if(S.type==="workspace"){let R=I_.get(S.payload.subscriptionId);if(R)K([R],S.payload.snapshot);return}if(S.type==="shells"){let R=X_.get(S.payload.subscriptionId);if(R)K([R],S.payload.snapshot);return}if(S.type==="microphone-audio"){g?.queue.push(S.payload.samples);return}if(S.type==="microphone-ended"){let R=g;if(!R)return;g=null,R.release(),K(R.endedListeners,S.payload.reason);return}if(S.type==="ready"){if(G=S.payload,n=MT(S.payload.session),K(C,S.payload),K(N,S.payload.directory),K(Y,S.payload.session),n)K(I,n);if(K(k,S.payload.connection),K(f,S.payload.settings),K(q,S.payload.item),S.payload.block)K(E_,S.payload.block);IT();return}if(S.type==="service-event"){K(i,S.payload);return}if(S.type==="generate-late"){if(R_.size===0)AE.push(S.payload);else K(R_,S.payload);return}if(S.type==="directory"){if(G)G={...G,directory:S.payload.directory};K(N,S.payload.directory);return}if(S.type==="session"){if(G)G={...G,session:S.payload.session};if(!S.payload.session)n=null;else if(n?.sessionId!==S.payload.session.id)n=MT(S.payload.session);K(Y,S.payload.session);return}if(S.type==="session-lifecycle"){n=S.payload,K(I,S.payload);return}if(S.type==="connection"){if(G)G={...G,connection:S.payload.connection};K(k,S.payload.connection);return}if(S.type==="settings"){if(G)G={...G,settings:S.payload.settings};K(f,S.payload.settings);return}if(S.type==="item"){if(G)G={...G,item:S.payload.item};K(q,S.payload.item);return}if(S.type==="status-control-event"){K(U_,S.payload);return}if(S.type==="popover-closed"){K(A_,S.payload);return}if(S.type==="action"){let R=(Q)=>{if(!d)b({channel:P,v:L,type:"action-result",id:S.id,payload:Q})},W=Y_;if(!W){R({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>W(S.payload)).then(()=>R({ok:!0}),(Q)=>{let B=(Q instanceof Error?Q.message:String(Q)).trim();R({ok:!1,error:(B||"Action failed.").slice(0,Z_)})});return}if(S.type==="file-open"){let R=S.payload;if(B_&&kT(B_,R))return;B_=R,K(H_,S.payload);return}if(S.type==="file-saved"){K(x_,S.payload.version);return}if(S.type==="file-snapshot"){let R=(B)=>{if(!d)b({channel:P,v:L,type:"file-snapshot-result",id:S.id,payload:B})},W=(B)=>R({error:(B.trim()||"Could not read the edited file.").slice(0,Z_)}),Q=K_;if(!Q){W("This extension does not edit files.");return}Promise.resolve().then(()=>Q(S.payload.purpose)).then((B)=>{if(QE(B)>m_){W(`The file is over ${m_} ${"bytes"in B?"bytes":"characters"}.`);return}if(B.version.length>g_){W(`The snapshot version is over ${g_} characters.`);return}R({snapshot:"bytes"in B?{bytes:B.bytes,version:B.version}:{content:B.content,version:B.version}})},(B)=>W(B instanceof Error?B.message:String(B)));return}if(S.type==="resolve"){let R=(Q)=>{b({channel:P,v:L,type:"resolve-result",id:S.id,payload:Q})},W=Q_;if(!W){R({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>W(S.payload)).then((Q)=>R({item:Q?D_(Q):null}),(Q)=>{let B=(Q instanceof Error?Q.message:String(Q)).trim();R({error:(B||"Command failed.").slice(0,Z_)})});return}let M=M_.get(S.id);if(!M)return;if(clearTimeout(M.timer),M_.delete(S.id),S.ok){M.resolve(S.payload);return}M.reject(new X(S.code,S.error))};T.addEventListener("message",XT),b({channel:P,v:L,type:"hello"});let x=(E,S=A)=>{if(d||T.parent===T)return Promise.reject(new X("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((M,R)=>{let W=setTimeout(()=>{M_.delete(E.id),R(new X("HOST_TIMEOUT","Host did not answer in time."))},S);M_.set(E.id,{resolve:M,reject:R,timer:W}),b(E)})},J=(E)=>x(E).then(()=>{return}),F={channel:P,v:L},ME=(E)=>{if(!d&&T.parent!==T)b(E)},GT=()=>ME({...F,type:"file-save"}),IE=()=>{if(!d&&T.parent!==T)b({...F,type:"microphone-close",id:V(D)})},QS=async()=>{if(g)throw new X("HOST_REJECTED","The microphone is already open in this frame.");if(G?.features?.microphone!==!0)throw new X("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let E=globalThis.AudioContext;if(typeof E!=="function")throw new X("UNSUPPORTED","This frame has no Web Audio.");let S=new E;if(S.sampleRate<NE||S.sampleRate>PE)throw S.close().catch(()=>{return}),new X("UNSUPPORTED",`Audio at ${S.sampleRate} Hz is not supported.`);let M=S.state==="suspended"?S.resume().catch(()=>{return}):void 0,R=YT(Math.round(S.sampleRate/4)),W=S.createScriptProcessor(1024,1,1);W.onaudioprocess=(v)=>R.pull(v.outputBuffer.getChannelData(0));let Q=S.createMediaStreamDestination();W.connect(Q);let B=new Set,G_={queue:R,endedListeners:B,release:()=>{W.onaudioprocess=null,W.disconnect(),R.clear();for(let v of Q.stream.getTracks())v.stop();S.close().catch(()=>{return})}};g=G_;try{let v=await x({...F,type:"microphone-open",id:V(D),payload:{sampleRate:S.sampleRate}},LE);if(!v||!("opened"in v)||v.opened!==!0)throw new X("HOST_REJECTED","Host did not open the microphone.");if(await M,g!==G_)throw new X("DISCONNECTED","The microphone closed while it was opening.")}catch(v){if(g===G_)g=null;throw G_.release(),IE(),v}return{stream:Q.stream,close:()=>{if(g!==G_)return;g=null,G_.release(),IE()},onEnded:(v)=>{return B.add(v),()=>{B.delete(v)}}}},CT=(E)=>{if(!sT(E)||!jS(E))return;E.preventDefault(),GT()},DT=(E)=>{if(!sT(E)||E.key!=="Escape"||G?.surface!=="popover"||!G.popover)return;E.preventDefault(),LT(G.popover.id,"escape").catch(()=>{return})},w_=()=>{let E=G?.surface==="popover"?G.popover:void 0;if(!E)return;let S=$_||F_;if(RT===S)return;RT=S,WT(E.id,S).catch(()=>{return})},q_=()=>{if(G?.surface!=="popover"||$_)return;$_=!0,w_()},VT=(E)=>{if(G?.surface!=="popover"||E.relatedTarget!==null||!$_)return;$_=!1,w_()},NT=()=>{if(G?.surface!=="popover"||F_)return;F_=!0,w_()},PT=()=>{if(G?.surface!=="popover"||!F_)return;F_=!1,w_()},u=(E,S=1024)=>{if(!E.trim()||E.length>S)throw new X("HOST_REJECTED",`Identity must contain 1 to ${S} characters.`)},XE=async(E)=>{if(E.kind!=="projects")u(E.projectId);let S=await x({...F,type:"workspace-read",id:V(D),payload:E});if(!S||!("kind"in S)||!("state"in S)||S.kind!==E.kind)throw new X("HOST_REJECTED","Host did not return workspace data.");return S},GE=async(E,S)=>{if(E.kind!=="projects")u(E.projectId);let M=V(D);I_.set(M,S);try{await J({...F,type:"workspace-subscribe",id:V(D),payload:{subscriptionId:M,query:E}})}catch(R){if(I_.delete(M),!d)b({...F,type:"workspace-unsubscribe",id:V(D),payload:{subscriptionId:M}});throw R}return()=>{if(!I_.delete(M)||d)return;b({...F,type:"workspace-unsubscribe",id:V(D),payload:{subscriptionId:M}})}},YS=async(E,S)=>{if(E.kind==="session")u(E.sessionId);if(E.kind==="project")u(E.projectId);let M=V(D);X_.set(M,S);try{await J({...F,type:"shells-subscribe",id:V(D),payload:{subscriptionId:M,scope:E}})}catch(R){if(X_.delete(M),!d)b({...F,type:"shells-unsubscribe",id:V(D),payload:{subscriptionId:M}});throw R}return()=>{if(!X_.delete(M)||d)return;b({...F,type:"shells-unsubscribe",id:V(D),payload:{subscriptionId:M}})}},b_=async(E)=>{if("key"in E&&(E.key.length===0||E.key.length>DE))throw new X("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(E.op==="set"&&!C_(E.value))throw new X("HOST_REJECTED","Storage values must be JSON.");if(E.op==="set"&&new TextEncoder().encode(JSON.stringify(E.value)).length>VE)throw new X("HOST_REJECTED","Storage value exceeds 64 KiB.");if(E.scope==="device"&&G?.features?.deviceStorage!==!0)throw new X("UNSUPPORTED","This host does not support device storage.");let S=await x({...F,type:"storage",id:V(D),payload:E});if(!S||!("storage"in S)||S.op!==E.op)throw new X("HOST_REJECTED","Host did not return storage data.");return S},LT=(E,S)=>G?.features?.popovers!==!0&&!(G?.surface==="popover"&&G.popover?.id===E)?Promise.reject(new X("UNSUPPORTED","This host does not support popovers.")):J({...F,type:"popover-close",id:V(D),payload:S?{id:E,reason:S}:{id:E}}),WT=(E,S)=>G?.features?.popovers!==!0&&!(G?.surface==="popover"&&G.popover?.id===E)?Promise.reject(new X("UNSUPPORTED","This host does not support popovers.")):J({...F,type:"popover-anchor",id:V(D),payload:{id:E,active:S}});return T.addEventListener("keydown",DT,!0),T.addEventListener("pointerover",q_),T.addEventListener("pointermove",q_),T.addEventListener("pointerout",VT),T.addEventListener("focus",NT),T.addEventListener("blur",PT),{onAction:(E)=>{return Y_=E,()=>{if(Y_===E)Y_=null}},listProjects:async()=>{let E=await XE({kind:"projects"});if(E.kind!=="projects")throw new X("HOST_REJECTED","Expected projects.");return E},listWorktrees:async(E)=>{let S=await XE({kind:"worktrees",projectId:E});if(S.kind!=="worktrees")throw new X("HOST_REJECTED","Expected worktrees.");return S},listSessions:async(E)=>{let S=await XE({kind:"sessions",projectId:E});if(S.kind!=="sessions")throw new X("HOST_REJECTED","Expected sessions.");return S},onProjects:(E)=>GE({kind:"projects"},(S)=>{if(S.kind==="projects")E(S)}),onWorktrees:(E,S)=>GE({kind:"worktrees",projectId:E},(M)=>{if(M.kind==="worktrees")S(M)}),onSessions:(E,S)=>GE({kind:"sessions",projectId:E},(M)=>{if(M.kind==="sessions")S(M)}),onRunningShells:(E,S)=>YS(E,S),readShellOutput:async(E,S)=>{u(E,y_);let M=S?.cursor;if(M!==void 0&&(!Number.isInteger(M)||M<0))throw new X("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let R=S?.tailBytes;if(R!==void 0&&(!Number.isInteger(R)||R<1||R>h_))throw new X("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${h_}.`);let Q=await x({...F,type:"shell-output",id:V(D),payload:{shellId:E,cursor:M,tailBytes:R}});if(!Q||typeof Q.output!=="string"||!Number.isFinite(Q.cursor))throw new X("HOST_REJECTED","Host did not return shell output.");return Q},stopShell:async(E)=>{if(u(E,y_),(await x({...F,type:"shell-stop",id:V(D),payload:{shellId:E}}))?.stopped!==!0)throw new X("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(E)=>{u(E),await J({...F,type:"open-session",id:V(D),payload:{sessionId:E}})},storage:{get:async(E,S)=>{let M=n_(S),R={op:"get",key:E};if(M)R.scope=M;let W=await b_(R);return W.op==="get"&&W.found?W.value:void 0},set:async(E,S,M)=>{let R=n_(M),W={op:"set",key:E,value:S};if(R)W.scope=R;await b_(W)},delete:async(E,S)=>{let M=n_(S),R={op:"delete",key:E};if(M)R.scope=M;await b_(R)},keys:async(E)=>{let S=n_(E),M={op:"keys"};if(S)M.scope=S;let R=await b_(M);if(R.op!=="keys")throw new X("HOST_REJECTED","Expected storage keys.");return R.keys}},onReady:(E)=>{if(C.add(E),G)E(G);return()=>{C.delete(E)}},onDirectory:(E)=>{if(N.add(E),G)E(G.directory);return()=>{N.delete(E)}},onSession:(E)=>{if(Y.add(E),G)E(G.session);return()=>{Y.delete(E)}},onSessionLifecycle:(E)=>{if(I.add(E),n)E(n);return()=>{I.delete(E)}},onConnection:(E)=>{if(k.add(E),G)E(G.connection);return()=>{k.delete(E)}},onSettings:(E)=>{if(f.add(E),G)E(G.settings);return()=>{f.delete(E)}},onItem:(E)=>{if(q.add(E),G)E(G.item);return()=>{q.delete(E)}},onBlock:(E)=>{if(E_.add(E),G?.block)E(G.block);return()=>{E_.delete(E)}},onServiceEvent:(E)=>{return i.add(E),()=>{i.delete(E)}},onStatusControl:(E)=>{return U_.add(E),()=>{U_.delete(E)}},onPopoverClosed:(E)=>{return A_.add(E),()=>{A_.delete(E)}},setStatusControls:(E)=>{if(G?.features?.statusControls!==!0)return Promise.reject(new X("UNSUPPORTED","This host does not support status controls."));if(!ZT(E))return Promise.reject(new X("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return J({...F,type:"status-controls",id:V(D),payload:{controls:E}})},openPopover:(E)=>{if(G?.features?.popovers!==!0)return Promise.reject(new X("UNSUPPORTED","This host does not support popovers."));if(!KE(E))return Promise.reject(new X("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return J({...F,type:"popover-open",id:V(D),payload:E})},closePopover:LT,setPopoverAnchorActive:WT,onResolve:(E)=>{return Q_=E,()=>{if(Q_===E)Q_=null}},toast:(E)=>{let S=E.message.trim();if(!S||S.length>c_)return Promise.reject(new X("HOST_REJECTED",`Toast message must contain 1 to ${c_} characters.`));if(E.copy&&E.copy!==!0&&(!E.copy.text.length||E.copy.text.length>v_))return Promise.reject(new X("HOST_REJECTED",`Toast copy text must contain 1 to ${v_} characters.`));return J({channel:P,v:L,type:"toast",id:V(D),payload:{...E,message:S}})},openUrl:(E)=>J({channel:P,v:L,type:"open-url",id:V(D),payload:{url:E}}),openCommit:(E)=>zE(E)?J({channel:P,v:L,type:"open-commit",id:V(D),payload:{sha:E}}):Promise.reject(new X("HOST_REJECTED","Commit id must be 7 to 64 hex characters.")),answerBlock:(E)=>J({channel:P,v:L,type:"block-answer",id:V(D),payload:{text:E.trim().slice(0,$E)}}),openSurface:(E)=>J({channel:P,v:L,type:"open-surface",id:V(D),payload:{surfaceId:E}}),writeClipboard:(E)=>J({channel:P,v:L,type:"clipboard-write",id:V(D),payload:{text:E}}),compose:(E)=>J({channel:P,v:L,type:"compose",id:V(D),payload:E}),attach:(E)=>J({channel:P,v:L,type:"attach",id:V(D),payload:D_(E)}),startSession:async(E)=>{if(E.projectId!==void 0)u(E.projectId);let S=E.worktree;if(S&&S!==!0)if(S.kind==="existing")u(S.directory);else{if(S.name!==void 0)u(S.name,200);if(S.baseBranch!==void 0)u(S.baseBranch,200)}let M=await x({channel:P,v:L,type:"start-session",id:V(D),payload:fE(E)},_.requestTimeoutMs??180000);if(!FE(M))throw new X("HOST_REJECTED","Host did not return a session.");return M},prompt:(E)=>x({channel:P,v:L,type:"prompt",id:V(D),payload:HE(E)}).then((S)=>{if(!ZE(S))throw new X("HOST_REJECTED","Host did not return a prompt result.");return S}),sessionLink:(E)=>J({channel:P,v:L,type:"session-link",id:V(D),payload:D_(E)}),close:()=>J({channel:P,v:L,type:"close",id:V(D)}),oauthStart:()=>J({channel:P,v:L,type:"oauth-start",id:V(D)}),oauthDisconnect:()=>J({channel:P,v:L,type:"oauth-disconnect",id:V(D)}),request:(E)=>(a_(E.path)?x({channel:P,v:L,type:"request",id:V(D),payload:E}):tT()).then((S)=>{if(!o_(S))throw new X("HOST_REJECTED","Host request result was empty.");return S}),serviceRequest:(E)=>(a_(E.path)?x({channel:P,v:L,type:"service-request",id:V(D),payload:E}):tT()).then((S)=>{if(!o_(S))throw new X("HOST_REJECTED","Host service request result was empty.");return S}),serviceStatus:()=>x({channel:P,v:L,type:"service-status",id:V(D)}).then((E)=>{if(!qE(E))throw new X("HOST_REJECTED","Host did not return service status.");return E}),readFile:(E)=>(V_(E)?x({channel:P,v:L,type:"file-read",id:V(D),payload:{path:E}}):i_()).then((S)=>{if(!bE(S))throw new X("HOST_REJECTED","Host did not return file content.");return S}),writeFile:(E,S)=>{if(!V_(E))return i_();if(S.length>d_)return Promise.reject(new X("FILE_TOO_LARGE",`Content is over ${d_} characters.`));return x({channel:P,v:L,type:"file-write",id:V(D),payload:{path:E,content:S}}).then((M)=>{if(!yE(M))throw new X("HOST_REJECTED","Host did not confirm the write.");return M})},listDir:(E)=>(V_(E)?x({channel:P,v:L,type:"file-list",id:V(D),payload:{path:E}}):i_()).then((S)=>{if(!hE(S))throw new X("HOST_REJECTED","Host did not return directory entries.");return S}),stat:(E)=>(V_(E)?x({channel:P,v:L,type:"file-stat",id:V(D),payload:{path:E}}):i_()).then((S)=>{if(!mE(S))throw new X("HOST_REJECTED","Host did not return file status.");return S}),generate:(E)=>{let S=E.prompt.trim(),M=E.system?.trim();if(S.length===0||S.length>u_)return Promise.reject(new X("HOST_REJECTED",`Prompt must be 1 to ${u_} characters.`));if(M!==void 0&&(M.length===0||M.length>l_))return Promise.reject(new X("HOST_REJECTED",`System prompt must be 1 to ${l_} characters.`));let R=E.maxOutputTokens===void 0?void 0:Math.min(kE,Math.max(1,Math.floor(E.maxOutputTokens)));if(R!==void 0&&!Number.isFinite(R))return Promise.reject(new X("HOST_REJECTED","maxOutputTokens must be a number."));let W={prompt:S};if(M!==void 0)W.system=M;if(R!==void 0)W.maxOutputTokens=R;return x({channel:P,v:L,type:"generate",id:V(D),payload:W},_.requestTimeoutMs??jE).then((Q)=>{if(!gE(Q))throw new X("HOST_REJECTED","Host did not return generated text.");return Q})},onLateGenerateResult:(E)=>{R_.add(E);for(let S of AE.splice(0))K([E],S);return IT(),()=>{R_.delete(E)}},openMicrophone:QS,setBadge:(E)=>J({channel:P,v:L,type:"badge",id:V(D),payload:{count:xE(E)}}),setHeight:(E)=>J({channel:P,v:L,type:"resize",id:V(D),payload:{height:wE(E)}}),onFileOpen:(E)=>{if(H_.add(E),!RE)RE=!0,T.addEventListener("keydown",CT,!0);if(B_)E(B_);return()=>{H_.delete(E)}},onFileSnapshot:(E)=>{return K_=E,()=>{if(K_===E)K_=null}},onFileSaved:(E)=>{return x_.add(E),()=>{x_.delete(E)}},reportFileChange:(E)=>ME({...F,type:"file-change",payload:{dirty:E.dirty,edited:E.edited}}),requestFileSave:GT,reportFileUnsupported:()=>ME({...F,type:"file-unsupported"}),dispose:()=>{for(let E of I_.keys())b({...F,type:"workspace-unsubscribe",id:V(D),payload:{subscriptionId:E}});I_.clear();for(let E of X_.keys())b({...F,type:"shells-unsubscribe",id:V(D),payload:{subscriptionId:E}});if(X_.clear(),g)IE(),g.release(),g=null;if(d=!0,Q_=null,Y_=null,K_=null,H_.clear(),x_.clear(),RE)T.removeEventListener("keydown",CT,!0);T.removeEventListener("message",XT),T.removeEventListener("keydown",DT,!0),T.removeEventListener("pointerover",q_),T.removeEventListener("pointermove",q_),T.removeEventListener("pointerout",VT),T.removeEventListener("focus",NT),T.removeEventListener("blur",PT);for(let E of M_.values())clearTimeout(E.timer),E.reject(new X("HOST_UNAVAILABLE","Host client was disposed."));M_.clear(),C.clear(),N.clear(),Y.clear(),I.clear(),k.clear(),f.clear(),q.clear(),E_.clear(),i.clear(),U_.clear(),A_.clear(),R_.clear(),AE.length=0}}};var eT=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var bO=new Set(eT);var _S=["none","agent","user"];var hO=new Set(_S);var fS=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],HS=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],ES=(_,T)=>{T.style.colorScheme=_.mode;for(let[O,A]of fS)T.style.setProperty(O,_.tokens[A]);for(let[O,A,C]of HS){let N=_.tokens[C]??"";T.style.setProperty(O,N),T.style.setProperty(A,N)}T.style.setProperty("font-family",_.tokens.font),T.style.setProperty("font-size",_.tokens.fontSize??"0.875rem"),T.style.setProperty("line-height","1.45"),T.style.setProperty("color",_.tokens.foreground)},pE=(_,T)=>{if(ES(_.theme,T),T.dataset)T.dataset.ocSurface=_.surface,T.dataset.ocTheme=_.theme.mode};var xS={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},$=(_,T)=>`var(--${_}, var(--oc-${xS[_]}, ${T}))`,s=$("surface-background","transparent"),s_=$("surface-elevated","transparent"),N_=$("surface-elevated-foreground","inherit"),c=$("surface-foreground","inherit"),Z=$("surface-muted-foreground","gray"),wS=$("surface-muted","transparent"),T_=$("interactive-border","currentColor"),y=$("interactive-hover","transparent"),S_=$("interactive-active","transparent"),dE=$("interactive-selection","transparent"),uE=$("interactive-selection-foreground","inherit"),r=$("primary","currentColor"),lE=$("primary-text","inherit"),aE=$("error-text","inherit"),qS=$("font-sans","inherit"),oE=$("font-mono","monospace"),US=$("radius","9px"),iE=`calc(${US} - 2px)`,TS=`calc(${US} - 4px)`,z=(_,T,O="transparent")=>`color-mix(in srgb, ${_} ${T}%, ${O})`,SS=`background-image: linear-gradient(${y}, ${y});`,nE=(_,T="0.5px")=>`box-shadow: inset 0 0 0 ${T} ${_}, var(--oc-sdk-field-lift);`,rE="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",OS="box-shadow: var(--oc-sdk-lit);",sE=`inset 0 0.5px 0 0 ${z(c,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,bS=`
:root {
  --oc-sdk-edge: ${z(c,16)};
  --oc-sdk-field-bg: ${s_};
  --oc-sdk-raised-bg: ${s};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${z(c,14)};
  --oc-sdk-field-bg: ${z(s,50,s_)};
  --oc-sdk-raised-bg: ${s_};
  --oc-sdk-field-lift: ${sE};
  --oc-sdk-raised-lift: ${sE};
  --oc-sdk-lit: ${sE};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,r_=(_)=>{let T=$(`status-${_}`,"currentColor");return`
.oc-sdk[data-tone="${_}"], .oc-sdk [data-tone="${_}"] { --oc-sdk-tone: ${T}; --oc-sdk-tone-text: ${$(`${_}-text`,"inherit")}; }`},U=(_)=>`calc(${_}rem / 14)`,yS=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { display: inline-flex; align-items: center; justify-content: center; gap: ${U(8)}; height: ${U(32)}; padding: 0 ${U(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${U(6)}; height: ${U(28)}; padding: 0 ${U(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${U(4)}; height: ${U(24)}; padding: 0 ${U(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn > .oc-sdk-spinner-ring { width: ${U(14)}; height: ${U(14)}; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${U(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${U(32)}; padding: 0 ${U(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${U(8)} ${U(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-left: ${U(34)}; padding-right: ${U(34)}; }
.oc-sdk-search-icon { position: absolute; left: ${U(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; right: ${U(6)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${U(24)}; height: ${U(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${U(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${U(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${U(28)}; padding: 0 ${U(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: left; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; gap: ${U(2)}; min-width: ${U(160)}; max-width: calc(100vw - ${U(16)}); max-height: min(${U(320)}, calc(100vh - ${U(16)})); overflow: auto; padding: ${U(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${U(2)} ${U(2)} ${U(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${U(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${U(8)}; width: 100%; padding: ${U(6)} ${U(8)}; font-size: 0.8125rem; text-align: left; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${U(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${U(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${U(8)}; width: 100%; text-align: left; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${U(14)}; height: ${U(14)}; margin-top: ${U(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${U(36)}; height: ${U(20)}; --oc-sdk-thumb-travel: ${U(16)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${U(2)}; left: ${U(2)}; width: ${U(16)}; height: ${U(16)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { display: inline-flex; gap: ${U(2)}; padding: ${U(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${U(6)}; height: ${U(28)}; padding: 0 ${U(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${U(1)} ${U(6)}; font-size: ${U(11)}; font-weight: 500; line-height: ${U(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${U(8)}; width: 100%; padding: ${U(6)} ${U(8)}; text-align: left; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${U(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${U(16)} ${U(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${U(4)}; padding: ${U(40)} ${U(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${U(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${U(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${U(16)}; height: ${U(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${U(12)}; height: ${U(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${U(12)}; padding: ${U(8)} ${U(12)}; border: 1px solid transparent; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${U(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${U(8)}; width: 100%; margin: ${U(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { margin: ${U(4)} 0; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${U(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${U(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${U(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${U(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${U(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${U(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${U(36)}; height: ${U(36)}; right: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${U(44)}; }
  .oc-sdk-check { min-height: ${U(36)}; padding: ${U(8)} 0; }
}
`,AS=`${bS}
.oc-sdk { color: ${c}; font-family: ${qS}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${SS} }
.oc-sdk-mono { font-family: ${oE}; }
.oc-sdk-muted { color: ${Z}; }
${r_("success")}${r_("warning")}${r_("error")}${r_("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${r}; --oc-sdk-tone-text: ${lE}; }

.oc-sdk-btn { border-radius: ${iE}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${TS}; }
.oc-sdk-btn[data-variant="default"] { color: ${lE}; background: ${z(r,10,s)}; border-color: ${z(r,12)}; ${OS} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${z(r,16,s)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${z(r,22,s)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${wS}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${y}, ${y}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${S_}, ${S_}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${N_}; ${rE} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${y}, ${y}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${S_}, ${S_}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${y}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${S_}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${$("status-error","red")}; color: ${aE}; background: ${z("var(--oc-sdk-tone)",7,s)}; border-color: ${z("var(--oc-sdk-tone)",12)}; ${OS} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${z("var(--oc-sdk-tone)",9,s)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${z("var(--oc-sdk-tone)",11,s)}; box-shadow: none; }

.oc-sdk-field-note { color: ${Z}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${aE}; }
.oc-sdk-input { border-radius: ${iE}; background: var(--oc-sdk-field-bg); color: ${N_}; ${nE("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${Z}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${y}, ${y}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${nE(z(c,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${nE($("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${oE}; }

.oc-sdk-search-icon { color: ${Z}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${r}; }
.oc-sdk-search-clear { border-radius: ${TS}; color: ${Z}; }
.oc-sdk-search-clear:hover { background: ${y}; color: ${c}; }

.oc-sdk-trigger { border-radius: ${iE}; background: var(--oc-sdk-raised-bg); color: ${N_}; ${rE} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${y}, ${y}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${S_}, ${S_}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${Z}; }
.oc-sdk-trigger-chevron { color: ${Z}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${N_}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${s_}; background-clip: padding-box; color: ${N_}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${y}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${dE}; color: ${uE}; }
.oc-sdk-option-check { color: ${c}; }
.oc-sdk-option[data-destructive="true"] { color: ${aE}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${z($("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${Z}; }
.oc-sdk-popup-empty { color: ${Z}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${T_}; border-radius: 4px; color: ${c}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${z(c,60,T_)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${T_}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${s}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${r}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${SS} }
.oc-sdk-check-desc { color: ${Z}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${z(c,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${Z}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${c}; }
.oc-sdk-tab[aria-selected="true"] { color: ${uE}; background: ${dE}; border-color: ${T_}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${N_}; background: var(--oc-sdk-raised-bg); ${rE} }
.oc-sdk-tab-count { color: ${Z}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${z(c,6)}; color: ${Z}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${z("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${y}; }
.oc-sdk-row[aria-selected="true"] { background: ${dE}; color: ${uE}; }
.oc-sdk-row-lead { font-family: ${oE}; color: ${Z}; }
.oc-sdk-row-sub { color: ${Z}; }
.oc-sdk-row-meta { color: ${Z}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${Z}; }

.oc-sdk-empty-body { color: ${Z}; }

.oc-sdk-spinner { color: ${Z}; }
.oc-sdk-spinner-ring { border-color: ${T_}; border-top-color: ${r}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${z("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${Z}; }

.oc-sdk-separator { color: ${Z}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${z(T_,40)}; }

.oc-sdk-progress-label { color: ${Z}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${z(c,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${r}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${$("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${$("success-text","inherit")}; }

.oc-sdk-text a { color: ${lE}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${z(T_,60)}; }
`,w=`
${CE}
${yS}
${AS}`;var W_=vE(),e=!1;W_.onStatusControl((_)=>{if(_.id==="refresh")WS()});var DS=document.querySelector("#root");if(!DS)throw Error("Missing #root");var J_=["#4d9fff","#ffa51f","#37d67a","#ff5fd2","#ffe14d","#2ee6d6","#b78cff","#ff5757"],vS={"5h":18000000,week:604800000,month:2592000000},__={},j={},L_={},TE="",RS=!1,eE=!1,_T=!1,MS=!1,O_="",SE=0,a=(_)=>document.querySelector(_),p=(_)=>String(_??"").replace(/[&<>"']/g,(T)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[T]),pS=(_)=>Number(_||0).toLocaleString("zh-CN"),IS=(_)=>{let T=Number(_||0);return T>=100?pS(Math.round(T)):T.toFixed(2)},XS=(_)=>_>=90?"#e08a80":_>=70?"#e6c07b":"#6fca8f",dS=(_)=>`${String(_.getHours()).padStart(2,"0")}:${String(_.getMinutes()).padStart(2,"0")}:${String(_.getSeconds()).padStart(2,"0")}`,UT=(_)=>{if(!_)return"—";let T=new Date(_),O=new Date,A=dS(T);return T.toDateString()===O.toDateString()?A:`${String(T.getMonth()+1).padStart(2,"0")}/${String(T.getDate()).padStart(2,"0")} ${A}`},uS=(_)=>{if(!_)return"—";let T=new Date(_),O=new Date,A=`${String(T.getHours()).padStart(2,"0")}:${String(T.getMinutes()).padStart(2,"0")}`;return T.toDateString()===O.toDateString()?A:`${String(T.getMonth()+1).padStart(2,"0")}/${String(T.getDate()).padStart(2,"0")} ${A}`},lS=(_)=>{let T=vS[_.id];if(!T||!_.resetAt)return null;let O=Math.max(0,_.resetAt-Date.now());return Math.round(Math.min(1,1-O/T)*1000)/10},aS=(_)=>String(_.email||_.uid||_.id||""),oS=(_)=>{let T=String(_.name||"").trim();if(T&&!/^phone_/i.test(T)){if(/^\d{4}$/.test(T))return T;let A=T.split(/\s+/)[0];return A.length>8?A.slice(0,8):A}let O=String(_.email||"").match(/^phone_([0-9a-f-]{8})/i);if(O)return`账号 ${O[1].slice(0,8)}`;return String(_.email||_.uid||_.id||"").slice(0,8)||"—"},k_=(_)=>`千问-${oS(_)}`,ET=new Map,iS=(_)=>{let T=aS(_),O=ET.get(T);if(O)return O;let A=0,C=new Set(ET.values());while(C.has(J_[A%J_.length])&&A<J_.length)A+=1;let N=J_[A%J_.length];return ET.set(T,N),N};async function VS(_,T,O){return W_.serviceRequest({method:_,path:T,body:O===void 0?void 0:JSON.stringify(O)})}async function NS(_){let T=null;try{T=JSON.parse(_.body)}catch{throw Error(`服务返回了非 JSON（HTTP ${_.status}）`)}if(_.status<200||_.status>=300)throw Error(T?.error||`HTTP ${_.status}`);return T}async function o(_,T){let A=await VS(T===void 0?"GET":"POST",`/gw?path=${encodeURIComponent(_)}`,T);return NS(A)}function H(_,T="ok"){let O=a("#toast");if(!O)return;O.textContent=_,O.className=`show ${T}`,window.setTimeout(()=>{O.className=""},T==="bad"?5000:2600)}function GS(_){let T=a("#banner");if(!T)return;if(!_){T.hidden=!0,T.textContent="";return}T.hidden=!1,T.textContent=_}DS.innerHTML=`
<style>
:root{color-scheme:dark}
body{margin:0;font:12.5px/1.45 var(--oc-font,system-ui,sans-serif);background:transparent;color:var(--oc-fg,inherit)}
#root{padding:2px 4px 0;display:flex;flex-direction:column}
#banner{background:#3a2220;border:1px solid #7d3a35;color:#efa49a;border-radius:6px;padding:4px 7px;font-size:11px;line-height:1.4;margin-bottom:3px}
#banner[hidden]{display:none}
#root button{font:inherit;padding:1px 7px;font-size:11px;line-height:1.5;border-radius:6px;border:1px solid var(--oc-border,#3d392f);background:var(--oc-elevated,#2a2721);color:var(--oc-fg,inherit);cursor:pointer;white-space:nowrap;text-decoration:none}
#root button:hover{border-color:var(--oc-muted,#6b6250)}
#root button:disabled{opacity:.5;cursor:wait}
#root button.dan{color:#e08a80}
#root button[hidden]{display:none}
#nodeRow{display:flex;flex-direction:column;gap:4px;font-size:12.5px;line-height:1.5;padding:1px 0 2px;min-width:0}
#nodeRow .nline{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#nodeRow .nbtns{display:flex;gap:4px;flex-wrap:wrap}
.lsep{border:none;border-top:1px solid var(--oc-border,#2e2b25);margin:4px 0}
.lacc{padding:3px 0}
.lacc + .lacc{border-top:1px dashed var(--oc-border,#2e2b25)}
.l1{display:flex;align-items:center;gap:5px;font-size:13px;min-width:0;flex-wrap:wrap}
.lname{font-weight:700;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:5px;flex:0 0 auto;max-width:100%;overflow:hidden}
.lname>span:last-child{overflow:hidden;text-overflow:ellipsis}
.lname:hover{color:#e8a87c}
.adot{display:inline-block;width:7px;height:7px;border-radius:50%;flex:none}
.l2{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--oc-muted,#9a9484);margin-top:1px;min-width:0;white-space:nowrap}
.l2 .ops{margin-left:auto;display:flex;gap:4px;flex:none}
.l2 b{color:var(--oc-fg,inherit);font-variant-numeric:tabular-nums;font-weight:700}
.lacc.dead .lname{color:#8a8478}
.tag{display:inline-block;padding:0 5px;border-radius:9px;font-size:10.5px;line-height:1.6;background:var(--oc-hover,#2e2b25);color:var(--oc-muted,#9a9484);flex:none}
.tag.ok{background:#1d3325;color:#6fca8f}
.tag.bad{background:#3a2220;color:#e08a80}
.tag.warn{background:#3a3320;color:#e6c07b}
.go-win{margin-bottom:2px}
.go-win:last-child{margin-bottom:0}
.px-line{display:flex;justify-content:space-between;gap:8px;font-size:11px;line-height:1.45}
.px-line .v{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.bar{position:relative;height:4px;border-radius:4px;background:var(--oc-hover,#2a2721);margin-top:2px;overflow:hidden}
.bar i{position:absolute;top:0;bottom:0;left:0;border-radius:4px}
.bar b{position:absolute;top:-1px;bottom:-1px;width:2px;background:var(--oc-fg,#e6e1d5);opacity:.75;border-radius:1px}
.empty{color:var(--oc-muted,#6b6558);padding:4px 0;font-size:11.5px}
.foot{display:flex;align-items:center;gap:6px;margin-top:4px;padding:2px 0 1px;font-size:11px;color:var(--oc-muted,#9a9484);font-variant-numeric:tabular-nums}
.foot .grow{flex:1}
#toast{position:fixed;left:6px;right:6px;bottom:6px;z-index:40;background:var(--oc-elevated,#222);border:1px solid var(--oc-border,#4a4436);border-radius:7px;padding:5px 9px;font-size:11px;line-height:1.4;box-shadow:0 4px 16px #0008;opacity:0;transform:translateY(6px);pointer-events:none;transition:opacity .15s,transform .15s;max-height:50%;overflow:auto}
#toast.show{opacity:1;transform:none}
#toast.bad{border-color:#7d3a35;color:#efa49a}
</style>
<div id="banner" hidden></div>
<div id="nodeRow">加载中…</div>
<hr class="lsep" />
<div id="accList"><div class="empty">加载中…</div></div>
<hr class="lsep" />
<div id="goRows"><div class="empty">加载中…</div></div>
<div class="foot"><span id="lastRef">上次刷新 —</span><span class="grow"></span><button id="allRefresh" hidden title="刷新全部千问账号余额和 Go 额度">刷新全部</button></div>
<div id="toast"></div>
`;function j_(){let _=document.querySelector("#root");if(!_)return;let T=Math.ceil(_.getBoundingClientRect().height);if(T>0)W_.setHeight(T).catch(()=>{return})}var TT=!1;async function ST(){try{await W_.setStatusControls([{kind:"button",id:"refresh",label:e?"↻…":"↻",disabled:e}]),TT=!0;let _=a("#allRefresh");if(_)_.hidden=!0}catch{TT=!1;let _=a("#allRefresh");if(_)_.hidden=!1,_.disabled=e,_.textContent=e?"刷新中…":"刷新全部"}}function nS(){let _=0;for(let T of __.accounts||[])_=Math.max(_,Number(T.lastRefresh)||0);if(j.cachedAt)_=Math.max(_,Number(j.cachedAt));return _}function UE(){let _=a("#lastRef");if(_)_.textContent=`上次刷新 ${UT(nS())}`;let T=a("#allRefresh");if(T&&!TT)T.disabled=e,T.textContent=e?"刷新中…":"刷新全部"}var OT="";function PS(){let _=a("#nodeRow");if(!_)return;let T=L_.ok!==!1,O=(L_.node||"—")+(L_.nodeBlocked?"（已禁用）":""),A=JSON.stringify([T,O,L_.error]);if(A===OT)return;OT=A;let C=T?`<div class="nline" title="${p(O)}">节点【${p(O)}】</div>`:`<div class="nline" title="${p(L_.error||"8788 无响应")}">节点【<span style="color:#e08a80">不可达</span>】</div>`;_.innerHTML=`${C}
    <div class="nbtns">
      <button class="sm" data-a="line" title="测速并切到最快节点">换线</button>
      <button class="sm" data-a="restart" title="重启 muse-proxy">重启</button>
      <button class="sm" data-a="quota" title="真打上游，刷新全部千问账号额度">刷新额度</button>
      <button class="sm" data-a="manage" title="打开网络代理管理面板">管理</button>
    </div>`;let N=(Y,I)=>{_.querySelector(`[data-a="${Y}"]`)?.addEventListener("click",(k)=>I(k.currentTarget))};N("line",(Y)=>void CS("speedtest",Y)),N("restart",(Y)=>void CS("restart",Y)),N("quota",(Y)=>void rS(Y)),N("manage",()=>void sS())}async function CS(_,T){let O=T.textContent;T.disabled=!0,T.textContent=_==="speedtest"?"测速中…":"重启中…";try{let A=await o("/admin/api/proxy/action",{op:_});if(A.ok===!1)throw Error(A.error||"操作失败");H(A.message||"完成"),await l()}catch(A){H(`${_==="speedtest"?"换线":"重启"}失败：${A.message}`,"bad")}finally{T.disabled=!1,T.textContent=O}}async function rS(_){let T=_.textContent;_.disabled=!0,_.textContent="刷新中…";try{let O=await o("/admin/api/quota/refresh-all",{});if(O.ok===!1)throw Error(O.error||"刷新失败");let A=(O.results||[]).filter((C)=>C.ok).length;H(`额度已刷新（${A}/${(O.results||[]).length}）`),await l()}catch(O){H(`刷新额度失败：${O.message}`,"bad")}finally{_.disabled=!1,_.textContent=T}}function sS(){W_.openSurface("plugin:muse-proxy").catch((_)=>{H(`打开管理面板失败：${_.message||"请从右侧栏打开"}`,"bad")})}var OE="";function LS(){let _=a("#accList");if(!_)return;let T=__.accounts||[],O=__.backend||"qwenwork",A=__.primaryId,C=new Map;for(let I of __.cooling||[])if(I.account)C.set(String(I.account),I);let N=JSON.stringify([O,A,T.map((I)=>[I.id,I.name,I.status,I.quota?.remaining,I.quota?.used]),[...C.entries()]]);if(N===OE)return;if(OE=N,O_)O_="",window.clearTimeout(SE);if(!T.length){_.innerHTML='<div class="empty">还没有账号</div>';return}let Y=O==="qwenwork";_.innerHTML=T.map((I)=>{let k=Y&&I.id===A,f=I.status==="quota_exhausted"||I.status==="quota_low",q=k_(I),E_=iS(I),i=C.get(q)||C.get(String(I.name||"")),U_=[k?'<span class="tag ok">使用中</span>':"",I.status==="quota_low"?'<span class="tag warn">需补额</span>':"",I.status==="quota_exhausted"?'<span class="tag bad">额度用尽</span>':"",i?`<span class="tag warn" title="${p(i.model||"")} 被上游限流，${i.waitSec||0} 秒后恢复">限流 ${i.waitSec||0}s</span>`:""].join(""),A_=I.lastRefresh?`（上次刷新 ${UT(I.lastRefresh)}）`:"";return`<div class="lacc${f?" dead":""}" data-id="${p(I.id)}">
        <div class="l1">
          <span class="lname" title="点击切换主力${k?"（当前使用中，再点恢复自动）":""}">
            <span class="adot" style="background:${E_}"></span><span style="color:${E_}">${p(q)}</span>
          </span>${U_}
        </div>
        <div class="l2">
          <span>剩余 <b style="color:${E_}">${IS(I.quota?.remaining??0)}</b></span>
          <span>今日已用 <b>${IS(I.quota?.used??0)}</b></span>
          <span class="ops"><button class="sm" data-a="acc-refresh" title="查一次该号余额（打上游）${p(A_)}">刷新</button><button class="sm dan" data-a="acc-del">删除</button></span>
        </div>
      </div>`}).join("");for(let I of _.querySelectorAll(".lacc")){let k=I.dataset.id||"",f=T.find((q)=>q.id===k);if(!f)continue;I.querySelector(".lname")?.addEventListener("click",()=>void tS(f)),I.querySelector('[data-a="acc-refresh"]')?.addEventListener("click",(q)=>void eS(f,q.currentTarget)),I.querySelector('[data-a="acc-del"]')?.addEventListener("click",(q)=>_O(f,q.currentTarget))}}async function tS(_){let T=(__.backend||"qwenwork")==="qwenwork"&&_.id===__.primaryId;try{let O=await o("/admin/api/account/primary",T?{}:{id:_.id});if(O.ok===!1)throw Error(O.error||"切换失败");H(T?"已恢复自动顺序":`已切换到 ${k_(_)}`),await l()}catch(O){H(`切换主力失败：${O.message}`,"bad")}}async function eS(_,T){let O=T.textContent;T.disabled=!0,T.textContent="刷新中…";try{let A=await o("/admin/api/account/refresh",{id:_.id});if(A.error)throw Error(A.error);H(`${k_(_)} 余额已刷新`),await l()}catch(A){H(`${k_(_)} 刷新失败：${A.message}`,"bad")}finally{T.disabled=!1,T.textContent=O}}function _O(_,T){if(O_!==_.id){O_=_.id,T.textContent="确认?",window.clearTimeout(SE),SE=window.setTimeout(()=>{if(O_===_.id)O_="",T.textContent="删除"},3000);return}O_="",window.clearTimeout(SE),EO(_,T)}async function EO(_,T){T.disabled=!0;try{let O=await o("/admin/api/account/delete",{id:_.id});if(O.ok===!1)throw Error(O.error||"删除失败");H(`已删除 ${k_(_)}`),await l()}catch(O){T.disabled=!1,T.textContent="删除",H(`删除失败：${O.message}`,"bad")}}var f_="";function AT(){let _=a("#goRows");if(!_)return;let T=__.backend||"qwenwork",O=JSON.stringify([T,j.ok,j.error,j.windows,j.cachedAt]);if(O===f_)return;f_=O;let A=T==="opencode",C=j.cachedAt?`（上次刷新 ${UT(j.cachedAt)}）`:"",N=`<div class="lacc">
    <div class="l1">
      <span class="lname" data-a="switch-go" style="${A?"color:#e8a87c":""}" title="点击切换到 opencode（走 Go 订阅额度）">opencode</span>
      ${A?'<span class="tag ok">使用中</span>':""}
      <span class="ops" style="margin-left:auto"><button class="sm" data-a="go-refresh" title="向 opencode.ai 查一次订阅额度${p(C)}">刷新</button></span>
    </div>`;if(j.ok===!1||j.error)_.innerHTML=`${N}<div class="l2" style="color:#e08a80">${p(j.error||"读取失败")}</div></div>`;else{let Y=(j.windows||[]).map((I)=>{let k=lS(I),f=k!=null?`按时间应 ≤ ${k}%（竖线）`:"";return`<div class="go-win">
          <div class="px-line"><span style="color:var(--oc-muted,#9a9484)">${p(I.label)}【${p(uS(I.resetAt))}】</span><span class="v"><span style="color:${XS(Number(I.percent))}">${I.percent}%</span></span></div>
          <div class="bar" title="${p(f)}"><i style="width:${Math.min(100,Number(I.percent))}%;background:${XS(Number(I.percent))}"></i>${k!=null?`<b style="left:${k}%"></b>`:""}</div>
        </div>`}).join("");_.innerHTML=`${N}${Y||'<div class="l2" style="color:#e08a80">没有额度窗口</div>'}</div>`}_.querySelector('[data-a="switch-go"]')?.addEventListener("click",()=>void TO()),_.querySelector('[data-a="go-refresh"]')?.addEventListener("click",(Y)=>void SO(Y.currentTarget))}async function TO(){try{let _=await o("/admin/api/backend/switch",{backend:"opencode"});if(_.ok===!1)throw Error(_.error||"切换失败");H("已切到 opencode"),await l()}catch(_){H(`切换到 opencode 失败：${_.message}`,"bad")}}async function SO(_){let T=_.textContent;_.disabled=!0,_.textContent="刷新中…";try{let O=await o("/admin/api/go?force=1");if(O.error)throw Error(O.error);j=O,f_="",AT(),UE(),j_(),H("Go 额度已刷新")}catch(O){H(`刷新 Go 额度失败：${O.message}`,"bad")}finally{_.disabled=!1,_.textContent=T}}async function WS(){if(e)return;e=!0,await ST();try{let[_,T]=await Promise.all([o("/admin/api/quota/refresh-all",{}),o("/admin/api/go?force=1")]);if(_.ok===!1)throw Error(_.error||"刷新失败");if(T.error)throw Error(T.error);j=T,f_="",OE="";let O=(_.results||[]).filter((A)=>A.ok).length;H(`已刷新（${O}/${(_.results||[]).length}）`),await l()}catch(_){H(`刷新失败：${_.message}`,"bad")}finally{e=!1,await ST(),UE(),j_()}}function OO(){OT="",OE="",f_="",PS(),LS(),AT(),UE(),j_()}async function l(){if(eE){_T=!0;return}eE=!0;try{let _=await VS("GET","/overview"),T=await NS(_);if(!T.ok)throw Error(T.error||"网关无响应");if(TE)TE="",GS("");if(__=T.state||{},j=T.go||{},L_=T.node||{},!MS){if(MS=!0,j.ok!==!0)try{j=await o("/admin/api/go?force=1")}catch(O){j={ok:!1,error:O.message}}}PS(),LS(),AT(),UE(),j_()}catch(_){let T=_.message||String(_);if(T!==TE)TE=T,GS(`反代数据读取失败：${T}`),j_()}finally{if(eE=!1,_T)_T=!1,l()}}function UO(){OO(),ST(),l(),window.setInterval(()=>{if(document.hidden)return;l()},3000),document.addEventListener("visibilitychange",()=>{if(!document.hidden)l()}),a("#allRefresh")?.addEventListener("click",()=>void WS())}W_.onReady((_)=>{if(pE(_,document.documentElement),RS)return;RS=!0,UO()});})();
