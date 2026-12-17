(()=>{var N="openchamber.sdk",P=1;var IE=`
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
`;function VT(_){let T=_.documentElement;if(T.hasAttribute("data-oc-scrollbar-activity"))return;T.setAttribute("data-oc-scrollbar-activity","");let O=new WeakMap;_.addEventListener("scroll",(M)=>{let C=M.target===_?T:M.target;if(!(C instanceof Element))return;if(!C.hasAttribute("data-oc-scrolling"))C.setAttribute("data-oc-scrolling","");let L=O.get(C);if(L!==void 0)clearTimeout(L);O.set(C,setTimeout(()=>{O.delete(C),C.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var PS=`(${VT.toString()})(document);`;var GE=128,XE=65536;var w_=128;var q_=65536;var CE=8000,DE=192000,VE=120000;var NT=(_)=>{let T=[],O=0,M=0;return{push:(C)=>{T.push(C),M+=C.length;while(M-O>_&&T.length>1){let L=T.shift();M-=L?.length??0,O=0}},pull:(C)=>{let L=0;while(L<C.length&&T.length>0){let F=T[0],X=Math.min(C.length-L,F.length-O);if(C.set(F.subarray(O,O+X),L),L+=X,O+=X,O>=F.length)T.shift(),M-=F.length,O=0}C.fill(0,L)},clear:()=>{T.length=0,O=0,M=0},get size(){return M-O}}};var QT=/^[a-z][a-z0-9-]{0,39}$/;var PT=(_)=>Object(_)===_&&!Array.isArray(_),NE=(_,T)=>Object.keys(_).every((O)=>T.includes(O)),LT=(_)=>String(_)===_&&_.length>=1&&_.length<=60,WT=(_)=>String(_)===_&&_.length>=1&&_.length<=80,YT=(_)=>{if(!Array.isArray(_)||_.length>4)return!1;let T=new Set;for(let O of _){if(!PT(O)||!QT.test(O.id)||!LT(O.label))return!1;if(O.disabled!==void 0&&O.disabled!==!0&&O.disabled!==!1)return!1;if(T.has(O.id))return!1;if(T.add(O.id),O.kind==="button"){if(!NE(O,["kind","id","label","disabled"]))return!1;continue}if(O.kind!=="select"||!NE(O,["kind","id","label","value","options","disabled"]))return!1;if(!WT(O.value)||!Array.isArray(O.options)||O.options.length<1||O.options.length>16)return!1;let M=new Set;for(let C of O.options){if(!PT(C)||!NE(C,["value","label"])||!WT(C.value)||!LT(C.label)||M.has(C.value))return!1;M.add(C.value)}if(!M.has(O.value))return!1}return!0};var BT=["{id}","{segment}","{segments+}"];var RO=new Set(BT);var KT=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var IO=new Set(KT);var b_=20000000,y_=256;var PE=(_)=>("bytes"in _)?_.bytes.byteLength:_.content.length,FT=(_,T)=>{if(_.path!==T.path||_.readOnly!==T.readOnly)return!1;if(_.encoding==="text"||T.encoding==="text")return _.encoding==="text"&&T.encoding==="text"&&_.content===T.content;if(_.bytes.byteLength!==T.bytes.byteLength)return!1;for(let O=0;O<_.bytes.byteLength;O+=1)if(_.bytes[O]!==T.bytes[O])return!1;return!0};var $T=/^[A-Za-z0-9_-]{1,80}$/;var ZT=["left","right","top","bottom"];var zT=(_,T=0,O={remaining:16000})=>{if(--O.remaining<0||T>=32)return!1;if(_===null)return!0;let M=Array.isArray(_)?_:Object(_)===_?Object.values(_):[];for(let C of M)if(!zT(C,T+1,O))return!1;return!0},LE=(_)=>{if(_===null||_===!0||_===!1)return!0;if(Array.isArray(_))return Object.keys(_).every((T)=>/^(0|[1-9]\d*)$/.test(T)&&Number(T)<_.length)&&_.every(LE);if(Object(_)===_){let T=Object.getPrototypeOf(_);return(T===null||T===Object.prototype)&&Object.values(_).every(LE)}return String(_)===_||Number.isFinite(_)},WE=(_)=>{try{if(String(_.id)!==_.id||!$T.test(_.id)||!Number.isFinite(_.anchor.x)||Math.abs(_.anchor.x)>1e5||!Number.isFinite(_.anchor.y)||Math.abs(_.anchor.y)>1e5||!Number.isFinite(_.anchor.width)||!Number.isFinite(_.anchor.height)||_.anchor.width<=0||_.anchor.height<=0||_.anchor.width>1e5||_.anchor.height>1e5||!Number.isInteger(_.width)||_.width<160||_.width>640||!Number.isInteger(_.height)||_.height<48||_.height>480||_.side!==void 0&&!ZT.includes(_.side)||_.focus!==void 0&&_.focus!==!0&&_.focus!==!1||!zT(_.data)||!LE(_.data))return!1;return JSON.stringify(_.data).length<=16000}catch{return!1}};var YE=2000;var kT=["file","directory","other","missing"],BE=(_)=>Boolean(_&&"sessionId"in _),KE=(_)=>Boolean(_&&"sent"in _&&!("sessionId"in _));var fT=/^[0-9a-f]{7,64}$/i,FE=(_)=>fT.test(_),h_=500,g_=32000,jT=16000,HT=128,xT=200,wT=2000,qT=16000,bT=80,yT=200,hT=16000;var gT=2000;var $E=20000,m_=1024,c_=2000000;var v_=64000,p_=8000,ZE=4000;var zE=960000;var mT=999,cT=1e4,$_=500,vT=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","UNSUPPORTED"],pT=["stopped","starting","ready","failed"],WS=new Set(vT),dT=(_)=>WS.has(_),uT=(_)=>_&&dT(_)?_:"HOST_REJECTED",X_=(_)=>{if(_===void 0)return!1;if(_===null||_===!0||_===!1)return!0;if(String(_)===_)return!0;if(Number(_)===_)return Number.isFinite(_);if(Array.isArray(_))return _.every(X_);if(Object(_)===_)return Object.values(_).every(X_);return!1},lT=(_)=>X_(_)&&JSON.stringify(_).length<=hT,JT=(_)=>_?.trim().slice(0,yT)??"",C_=(_)=>{let T=_.id.trim().slice(0,HT),O=_.title.trim().slice(0,xT),M=_.url.trim().slice(0,wT),C=_.text?.trim().slice(0,qT),L=_.author?.trim().slice(0,bT),F=_.kind==="pull"?"pull":"issue",X={providerId:_.providerId.trim(),id:T,title:O||T,url:M,kind:F};if(C)X.text=C;if(L)X.author=L;if(F==="pull"){let f=JT(_.branches?.head),j=JT(_.branches?.base);if(f&&j)X.branches={head:f,base:j}}if(lT(_.data))X.data=_.data;return X},JE=(_)=>{let T=C_(_);if(_.projectId)T.projectId=_.projectId;if(_.navigation)T.navigation=_.navigation;if(_.worktree)T.worktree=_.worktree;return T},kE=(_)=>{let T={text:_.text.trim().slice(0,jT)};if(_.send)T.send=!0;return T},fE=(_)=>{if(_===null||!Number.isFinite(_))return null;return Math.min(mT,Math.max(0,Math.round(_)))},jE=(_)=>{if(!Number.isFinite(_))return 0;return Math.min(cT,Math.max(0,Math.ceil(_)))};var D_=(_)=>_.length>0&&_.length<=m_&&!_.includes("\x00")&&!_.includes("\\");var d_=(_)=>{if(!_.startsWith("/")||_.includes("\x00")||_.includes("\\")||_.includes("://"))return!1;if(_.length>gT)return!1;return!_.split("/").some((O)=>O==="."||O==="..")},QS=new Set(pT),HE=(_)=>Boolean(_&&"status"in _&&QS.has(String(_.status))&&!("body"in _)),u_=(_)=>Boolean(_&&"status"in _&&"body"in _&&Number.isInteger(_.status)),xE=(_)=>Boolean(_&&"content"in _&&String(_.content)===_.content),wE=(_)=>Boolean(_&&"written"in _&&_.written===!0),qE=(_)=>Boolean(_&&"entries"in _&&Array.isArray(_.entries)),YS=new Set(kT),bE=(_)=>Boolean(_&&"kind"in _&&"size"in _&&YS.has(String(_.kind))&&Number.isFinite(_.size)),yE=(_)=>Boolean(_&&"text"in _&&String(_.text)===_.text&&!("status"in _)),BS=new Set(["workspace","shells","ready","directory","session","connection","settings","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),KS=(_)=>Object(_)===_?_:null,QE=(_)=>String(_)===_&&_.length>0,FS=(_)=>{if(!QE(_.id))return null;if(_.ok===!0){let T={channel:N,v:P,type:"result",id:_.id,ok:!0};if(Object(_.payload)===_.payload)T.payload=_.payload;return T}if(_.ok===!1&&QE(_.error))return{channel:N,v:P,type:"result",id:_.id,ok:!1,error:_.error,code:uT(QE(_.code)?_.code:void 0)};return null},hE=(_)=>{let T=KS(_);if(!T||T.channel!==N||T.v!==P)return null;if(T.type==="result")return FS(T);if(!BS.has(String(T.type))||Object(T.payload)!==T.payload)return null;return T};var aT=(_)=>("key"in _)&&("metaKey"in _)&&("ctrlKey"in _),$S=(_)=>(_.metaKey||_.ctrlKey)&&!_.altKey&&!_.shiftKey&&_.key.toLowerCase()==="s";class I extends Error{code;constructor(_,T){super(T);this.name="HostRequestError",this.code=_}}var oT=()=>Promise.reject(new I("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),l_=()=>Promise.reject(new I("BAD_PATH",`File path must be 1 to ${m_} characters without NUL or backslash.`)),a_=(_)=>{if(_===void 0)return;if(Object(_)!==_||Array.isArray(_)||_.scope!==void 0&&_.scope!=="instance"&&_.scope!=="device")throw new I("HOST_REJECTED",'Storage scope must be "instance" or "device".');return _.scope==="device"?"device":void 0},V=(_)=>{return _.value+=1,`oc-${_.value}`},gE=(_={})=>{let T=_.target??("window"in globalThis?window:null);if(!T)throw new I("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let O=_.acceptSource??((E)=>E===T.parent),M=_.requestTimeoutMs??$E,C=new Set,L=new Set,F=new Set,X=new Set,f=new Set,j=new Set,w=new Set,r=new Set,u=new Set,U_=new Set,e=new Set,A_=new Set,SE=[],W_=null,Q_=null,k_=new Set,f_=new Set,Y_=null,B_=null,OE=!1,R_=new Map,M_=new Map,I_=new Map,v=!1,D={value:0},G=null,l=null,K_=!1,F_=!1,TT=null,g=null,ST=(E)=>{if(!E)return null;return{sessionId:E.id,phase:E.busy?"started":"completed"}},q=(E)=>{T.parent.postMessage(E,"*")},OT=()=>{if(v||T.parent===T||A_.size===0||G?.features?.lateGenerateResults!==!0)return;q({channel:N,v:P,type:"generate-late-listen"})},Y=(E,S)=>{for(let R of E)try{R(S)}catch(A){console.error(A)}},UT=(E)=>{if(!(E instanceof MessageEvent))return;if(!O(E.source))return;let S=hE(E.data);if(!S)return;if(S.type==="workspace"){let A=M_.get(S.payload.subscriptionId);if(A)Y([A],S.payload.snapshot);return}if(S.type==="shells"){let A=I_.get(S.payload.subscriptionId);if(A)Y([A],S.payload.snapshot);return}if(S.type==="microphone-audio"){g?.queue.push(S.payload.samples);return}if(S.type==="microphone-ended"){let A=g;if(!A)return;g=null,A.release(),Y(A.endedListeners,S.payload.reason);return}if(S.type==="ready"){if(G=S.payload,l=ST(S.payload.session),Y(C,S.payload),Y(L,S.payload.directory),Y(F,S.payload.session),l)Y(X,l);if(Y(f,S.payload.connection),Y(j,S.payload.settings),Y(w,S.payload.item),S.payload.block)Y(r,S.payload.block);OT();return}if(S.type==="service-event"){Y(u,S.payload);return}if(S.type==="generate-late"){if(A_.size===0)SE.push(S.payload);else Y(A_,S.payload);return}if(S.type==="directory"){if(G)G={...G,directory:S.payload.directory};Y(L,S.payload.directory);return}if(S.type==="session"){if(G)G={...G,session:S.payload.session};if(!S.payload.session)l=null;else if(l?.sessionId!==S.payload.session.id)l=ST(S.payload.session);Y(F,S.payload.session);return}if(S.type==="session-lifecycle"){l=S.payload,Y(X,S.payload);return}if(S.type==="connection"){if(G)G={...G,connection:S.payload.connection};Y(f,S.payload.connection);return}if(S.type==="settings"){if(G)G={...G,settings:S.payload.settings};Y(j,S.payload.settings);return}if(S.type==="item"){if(G)G={...G,item:S.payload.item};Y(w,S.payload.item);return}if(S.type==="status-control-event"){Y(U_,S.payload);return}if(S.type==="popover-closed"){Y(e,S.payload);return}if(S.type==="action"){let A=(Q)=>{if(!v)q({channel:N,v:P,type:"action-result",id:S.id,payload:Q})},W=Q_;if(!W){A({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>W(S.payload)).then(()=>A({ok:!0}),(Q)=>{let B=(Q instanceof Error?Q.message:String(Q)).trim();A({ok:!1,error:(B||"Action failed.").slice(0,$_)})});return}if(S.type==="file-open"){let A=S.payload;if(B_&&FT(B_,A))return;B_=A,Y(k_,S.payload);return}if(S.type==="file-saved"){Y(f_,S.payload.version);return}if(S.type==="file-snapshot"){let A=(B)=>{if(!v)q({channel:N,v:P,type:"file-snapshot-result",id:S.id,payload:B})},W=(B)=>A({error:(B.trim()||"Could not read the edited file.").slice(0,$_)}),Q=Y_;if(!Q){W("This extension does not edit files.");return}Promise.resolve().then(()=>Q(S.payload.purpose)).then((B)=>{if(PE(B)>b_){W(`The file is over ${b_} ${"bytes"in B?"bytes":"characters"}.`);return}if(B.version.length>y_){W(`The snapshot version is over ${y_} characters.`);return}A({snapshot:"bytes"in B?{bytes:B.bytes,version:B.version}:{content:B.content,version:B.version}})},(B)=>W(B instanceof Error?B.message:String(B)));return}if(S.type==="resolve"){let A=(Q)=>{q({channel:N,v:P,type:"resolve-result",id:S.id,payload:Q})},W=W_;if(!W){A({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>W(S.payload)).then((Q)=>A({item:Q?C_(Q):null}),(Q)=>{let B=(Q instanceof Error?Q.message:String(Q)).trim();A({error:(B||"Command failed.").slice(0,$_)})});return}let R=R_.get(S.id);if(!R)return;if(clearTimeout(R.timer),R_.delete(S.id),S.ok){R.resolve(S.payload);return}R.reject(new I(S.code,S.error))};T.addEventListener("message",UT),q({channel:N,v:P,type:"hello"});let k=(E,S=M)=>{if(v||T.parent===T)return Promise.reject(new I("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((R,A)=>{let W=setTimeout(()=>{R_.delete(E.id),A(new I("HOST_TIMEOUT","Host did not answer in time."))},S);R_.set(E.id,{resolve:R,reject:A,timer:W}),q(E)})},J=(E)=>k(E).then(()=>{return}),$={channel:N,v:P},UE=(E)=>{if(!v&&T.parent!==T)q(E)},AT=()=>UE({...$,type:"file-save"}),AE=()=>{if(!v&&T.parent!==T)q({...$,type:"microphone-close",id:V(D)})},VS=async()=>{if(g)throw new I("HOST_REJECTED","The microphone is already open in this frame.");if(G?.features?.microphone!==!0)throw new I("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let E=globalThis.AudioContext;if(typeof E!=="function")throw new I("UNSUPPORTED","This frame has no Web Audio.");let S=new E;if(S.sampleRate<CE||S.sampleRate>DE)throw S.close().catch(()=>{return}),new I("UNSUPPORTED",`Audio at ${S.sampleRate} Hz is not supported.`);let R=S.state==="suspended"?S.resume().catch(()=>{return}):void 0,A=NT(Math.round(S.sampleRate/4)),W=S.createScriptProcessor(1024,1,1);W.onaudioprocess=(c)=>A.pull(c.outputBuffer.getChannelData(0));let Q=S.createMediaStreamDestination();W.connect(Q);let B=new Set,G_={queue:A,endedListeners:B,release:()=>{W.onaudioprocess=null,W.disconnect(),A.clear();for(let c of Q.stream.getTracks())c.stop();S.close().catch(()=>{return})}};g=G_;try{let c=await k({...$,type:"microphone-open",id:V(D),payload:{sampleRate:S.sampleRate}},VE);if(!c||!("opened"in c)||c.opened!==!0)throw new I("HOST_REJECTED","Host did not open the microphone.");if(await R,g!==G_)throw new I("DISCONNECTED","The microphone closed while it was opening.")}catch(c){if(g===G_)g=null;throw G_.release(),AE(),c}return{stream:Q.stream,close:()=>{if(g!==G_)return;g=null,G_.release(),AE()},onEnded:(c)=>{return B.add(c),()=>{B.delete(c)}}}},RT=(E)=>{if(!aT(E)||!$S(E))return;E.preventDefault(),AT()},MT=(E)=>{if(!aT(E)||E.key!=="Escape"||G?.surface!=="popover"||!G.popover)return;E.preventDefault(),CT(G.popover.id,"escape").catch(()=>{return})},j_=()=>{let E=G?.surface==="popover"?G.popover:void 0;if(!E)return;let S=K_||F_;if(TT===S)return;TT=S,DT(E.id,S).catch(()=>{return})},H_=()=>{if(G?.surface!=="popover"||K_)return;K_=!0,j_()},IT=(E)=>{if(G?.surface!=="popover"||E.relatedTarget!==null||!K_)return;K_=!1,j_()},GT=()=>{if(G?.surface!=="popover"||F_)return;F_=!0,j_()},XT=()=>{if(G?.surface!=="popover"||!F_)return;F_=!1,j_()},p=(E,S=1024)=>{if(!E.trim()||E.length>S)throw new I("HOST_REJECTED",`Identity must contain 1 to ${S} characters.`)},RE=async(E)=>{if(E.kind!=="projects")p(E.projectId);let S=await k({...$,type:"workspace-read",id:V(D),payload:E});if(!S||!("kind"in S)||!("state"in S)||S.kind!==E.kind)throw new I("HOST_REJECTED","Host did not return workspace data.");return S},ME=async(E,S)=>{if(E.kind!=="projects")p(E.projectId);let R=V(D);M_.set(R,S);try{await J({...$,type:"workspace-subscribe",id:V(D),payload:{subscriptionId:R,query:E}})}catch(A){if(M_.delete(R),!v)q({...$,type:"workspace-unsubscribe",id:V(D),payload:{subscriptionId:R}});throw A}return()=>{if(!M_.delete(R)||v)return;q({...$,type:"workspace-unsubscribe",id:V(D),payload:{subscriptionId:R}})}},NS=async(E,S)=>{if(E.kind==="session")p(E.sessionId);if(E.kind==="project")p(E.projectId);let R=V(D);I_.set(R,S);try{await J({...$,type:"shells-subscribe",id:V(D),payload:{subscriptionId:R,scope:E}})}catch(A){if(I_.delete(R),!v)q({...$,type:"shells-unsubscribe",id:V(D),payload:{subscriptionId:R}});throw A}return()=>{if(!I_.delete(R)||v)return;q({...$,type:"shells-unsubscribe",id:V(D),payload:{subscriptionId:R}})}},x_=async(E)=>{if("key"in E&&(E.key.length===0||E.key.length>GE))throw new I("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(E.op==="set"&&!X_(E.value))throw new I("HOST_REJECTED","Storage values must be JSON.");if(E.op==="set"&&new TextEncoder().encode(JSON.stringify(E.value)).length>XE)throw new I("HOST_REJECTED","Storage value exceeds 64 KiB.");if(E.scope==="device"&&G?.features?.deviceStorage!==!0)throw new I("UNSUPPORTED","This host does not support device storage.");let S=await k({...$,type:"storage",id:V(D),payload:E});if(!S||!("storage"in S)||S.op!==E.op)throw new I("HOST_REJECTED","Host did not return storage data.");return S},CT=(E,S)=>G?.features?.popovers!==!0&&!(G?.surface==="popover"&&G.popover?.id===E)?Promise.reject(new I("UNSUPPORTED","This host does not support popovers.")):J({...$,type:"popover-close",id:V(D),payload:S?{id:E,reason:S}:{id:E}}),DT=(E,S)=>G?.features?.popovers!==!0&&!(G?.surface==="popover"&&G.popover?.id===E)?Promise.reject(new I("UNSUPPORTED","This host does not support popovers.")):J({...$,type:"popover-anchor",id:V(D),payload:{id:E,active:S}});return T.addEventListener("keydown",MT,!0),T.addEventListener("pointerover",H_),T.addEventListener("pointermove",H_),T.addEventListener("pointerout",IT),T.addEventListener("focus",GT),T.addEventListener("blur",XT),{onAction:(E)=>{return Q_=E,()=>{if(Q_===E)Q_=null}},listProjects:async()=>{let E=await RE({kind:"projects"});if(E.kind!=="projects")throw new I("HOST_REJECTED","Expected projects.");return E},listWorktrees:async(E)=>{let S=await RE({kind:"worktrees",projectId:E});if(S.kind!=="worktrees")throw new I("HOST_REJECTED","Expected worktrees.");return S},listSessions:async(E)=>{let S=await RE({kind:"sessions",projectId:E});if(S.kind!=="sessions")throw new I("HOST_REJECTED","Expected sessions.");return S},onProjects:(E)=>ME({kind:"projects"},(S)=>{if(S.kind==="projects")E(S)}),onWorktrees:(E,S)=>ME({kind:"worktrees",projectId:E},(R)=>{if(R.kind==="worktrees")S(R)}),onSessions:(E,S)=>ME({kind:"sessions",projectId:E},(R)=>{if(R.kind==="sessions")S(R)}),onRunningShells:(E,S)=>NS(E,S),readShellOutput:async(E,S)=>{p(E,w_);let R=S?.cursor;if(R!==void 0&&(!Number.isInteger(R)||R<0))throw new I("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let A=S?.tailBytes;if(A!==void 0&&(!Number.isInteger(A)||A<1||A>q_))throw new I("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${q_}.`);let Q=await k({...$,type:"shell-output",id:V(D),payload:{shellId:E,cursor:R,tailBytes:A}});if(!Q||typeof Q.output!=="string"||!Number.isFinite(Q.cursor))throw new I("HOST_REJECTED","Host did not return shell output.");return Q},stopShell:async(E)=>{if(p(E,w_),(await k({...$,type:"shell-stop",id:V(D),payload:{shellId:E}}))?.stopped!==!0)throw new I("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(E)=>{p(E),await J({...$,type:"open-session",id:V(D),payload:{sessionId:E}})},storage:{get:async(E,S)=>{let R=a_(S),A={op:"get",key:E};if(R)A.scope=R;let W=await x_(A);return W.op==="get"&&W.found?W.value:void 0},set:async(E,S,R)=>{let A=a_(R),W={op:"set",key:E,value:S};if(A)W.scope=A;await x_(W)},delete:async(E,S)=>{let R=a_(S),A={op:"delete",key:E};if(R)A.scope=R;await x_(A)},keys:async(E)=>{let S=a_(E),R={op:"keys"};if(S)R.scope=S;let A=await x_(R);if(A.op!=="keys")throw new I("HOST_REJECTED","Expected storage keys.");return A.keys}},onReady:(E)=>{if(C.add(E),G)E(G);return()=>{C.delete(E)}},onDirectory:(E)=>{if(L.add(E),G)E(G.directory);return()=>{L.delete(E)}},onSession:(E)=>{if(F.add(E),G)E(G.session);return()=>{F.delete(E)}},onSessionLifecycle:(E)=>{if(X.add(E),l)E(l);return()=>{X.delete(E)}},onConnection:(E)=>{if(f.add(E),G)E(G.connection);return()=>{f.delete(E)}},onSettings:(E)=>{if(j.add(E),G)E(G.settings);return()=>{j.delete(E)}},onItem:(E)=>{if(w.add(E),G)E(G.item);return()=>{w.delete(E)}},onBlock:(E)=>{if(r.add(E),G?.block)E(G.block);return()=>{r.delete(E)}},onServiceEvent:(E)=>{return u.add(E),()=>{u.delete(E)}},onStatusControl:(E)=>{return U_.add(E),()=>{U_.delete(E)}},onPopoverClosed:(E)=>{return e.add(E),()=>{e.delete(E)}},setStatusControls:(E)=>{if(G?.features?.statusControls!==!0)return Promise.reject(new I("UNSUPPORTED","This host does not support status controls."));if(!YT(E))return Promise.reject(new I("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return J({...$,type:"status-controls",id:V(D),payload:{controls:E}})},openPopover:(E)=>{if(G?.features?.popovers!==!0)return Promise.reject(new I("UNSUPPORTED","This host does not support popovers."));if(!WE(E))return Promise.reject(new I("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return J({...$,type:"popover-open",id:V(D),payload:E})},closePopover:CT,setPopoverAnchorActive:DT,onResolve:(E)=>{return W_=E,()=>{if(W_===E)W_=null}},toast:(E)=>{let S=E.message.trim();if(!S||S.length>h_)return Promise.reject(new I("HOST_REJECTED",`Toast message must contain 1 to ${h_} characters.`));if(E.copy&&E.copy!==!0&&(!E.copy.text.length||E.copy.text.length>g_))return Promise.reject(new I("HOST_REJECTED",`Toast copy text must contain 1 to ${g_} characters.`));return J({channel:N,v:P,type:"toast",id:V(D),payload:{...E,message:S}})},openUrl:(E)=>J({channel:N,v:P,type:"open-url",id:V(D),payload:{url:E}}),openCommit:(E)=>FE(E)?J({channel:N,v:P,type:"open-commit",id:V(D),payload:{sha:E}}):Promise.reject(new I("HOST_REJECTED","Commit id must be 7 to 64 hex characters.")),answerBlock:(E)=>J({channel:N,v:P,type:"block-answer",id:V(D),payload:{text:E.trim().slice(0,YE)}}),openSurface:(E)=>J({channel:N,v:P,type:"open-surface",id:V(D),payload:{surfaceId:E}}),writeClipboard:(E)=>J({channel:N,v:P,type:"clipboard-write",id:V(D),payload:{text:E}}),compose:(E)=>J({channel:N,v:P,type:"compose",id:V(D),payload:E}),attach:(E)=>J({channel:N,v:P,type:"attach",id:V(D),payload:C_(E)}),startSession:async(E)=>{if(E.projectId!==void 0)p(E.projectId);let S=E.worktree;if(S&&S!==!0)if(S.kind==="existing")p(S.directory);else{if(S.name!==void 0)p(S.name,200);if(S.baseBranch!==void 0)p(S.baseBranch,200)}let R=await k({channel:N,v:P,type:"start-session",id:V(D),payload:JE(E)},_.requestTimeoutMs??180000);if(!BE(R))throw new I("HOST_REJECTED","Host did not return a session.");return R},prompt:(E)=>k({channel:N,v:P,type:"prompt",id:V(D),payload:kE(E)}).then((S)=>{if(!KE(S))throw new I("HOST_REJECTED","Host did not return a prompt result.");return S}),sessionLink:(E)=>J({channel:N,v:P,type:"session-link",id:V(D),payload:C_(E)}),close:()=>J({channel:N,v:P,type:"close",id:V(D)}),oauthStart:()=>J({channel:N,v:P,type:"oauth-start",id:V(D)}),oauthDisconnect:()=>J({channel:N,v:P,type:"oauth-disconnect",id:V(D)}),request:(E)=>(d_(E.path)?k({channel:N,v:P,type:"request",id:V(D),payload:E}):oT()).then((S)=>{if(!u_(S))throw new I("HOST_REJECTED","Host request result was empty.");return S}),serviceRequest:(E)=>(d_(E.path)?k({channel:N,v:P,type:"service-request",id:V(D),payload:E}):oT()).then((S)=>{if(!u_(S))throw new I("HOST_REJECTED","Host service request result was empty.");return S}),serviceStatus:()=>k({channel:N,v:P,type:"service-status",id:V(D)}).then((E)=>{if(!HE(E))throw new I("HOST_REJECTED","Host did not return service status.");return E}),readFile:(E)=>(D_(E)?k({channel:N,v:P,type:"file-read",id:V(D),payload:{path:E}}):l_()).then((S)=>{if(!xE(S))throw new I("HOST_REJECTED","Host did not return file content.");return S}),writeFile:(E,S)=>{if(!D_(E))return l_();if(S.length>c_)return Promise.reject(new I("FILE_TOO_LARGE",`Content is over ${c_} characters.`));return k({channel:N,v:P,type:"file-write",id:V(D),payload:{path:E,content:S}}).then((R)=>{if(!wE(R))throw new I("HOST_REJECTED","Host did not confirm the write.");return R})},listDir:(E)=>(D_(E)?k({channel:N,v:P,type:"file-list",id:V(D),payload:{path:E}}):l_()).then((S)=>{if(!qE(S))throw new I("HOST_REJECTED","Host did not return directory entries.");return S}),stat:(E)=>(D_(E)?k({channel:N,v:P,type:"file-stat",id:V(D),payload:{path:E}}):l_()).then((S)=>{if(!bE(S))throw new I("HOST_REJECTED","Host did not return file status.");return S}),generate:(E)=>{let S=E.prompt.trim(),R=E.system?.trim();if(S.length===0||S.length>v_)return Promise.reject(new I("HOST_REJECTED",`Prompt must be 1 to ${v_} characters.`));if(R!==void 0&&(R.length===0||R.length>p_))return Promise.reject(new I("HOST_REJECTED",`System prompt must be 1 to ${p_} characters.`));let A=E.maxOutputTokens===void 0?void 0:Math.min(ZE,Math.max(1,Math.floor(E.maxOutputTokens)));if(A!==void 0&&!Number.isFinite(A))return Promise.reject(new I("HOST_REJECTED","maxOutputTokens must be a number."));let W={prompt:S};if(R!==void 0)W.system=R;if(A!==void 0)W.maxOutputTokens=A;return k({channel:N,v:P,type:"generate",id:V(D),payload:W},_.requestTimeoutMs??zE).then((Q)=>{if(!yE(Q))throw new I("HOST_REJECTED","Host did not return generated text.");return Q})},onLateGenerateResult:(E)=>{A_.add(E);for(let S of SE.splice(0))Y([E],S);return OT(),()=>{A_.delete(E)}},openMicrophone:VS,setBadge:(E)=>J({channel:N,v:P,type:"badge",id:V(D),payload:{count:fE(E)}}),setHeight:(E)=>J({channel:N,v:P,type:"resize",id:V(D),payload:{height:jE(E)}}),onFileOpen:(E)=>{if(k_.add(E),!OE)OE=!0,T.addEventListener("keydown",RT,!0);if(B_)E(B_);return()=>{k_.delete(E)}},onFileSnapshot:(E)=>{return Y_=E,()=>{if(Y_===E)Y_=null}},onFileSaved:(E)=>{return f_.add(E),()=>{f_.delete(E)}},reportFileChange:(E)=>UE({...$,type:"file-change",payload:{dirty:E.dirty,edited:E.edited}}),requestFileSave:AT,reportFileUnsupported:()=>UE({...$,type:"file-unsupported"}),dispose:()=>{for(let E of M_.keys())q({...$,type:"workspace-unsubscribe",id:V(D),payload:{subscriptionId:E}});M_.clear();for(let E of I_.keys())q({...$,type:"shells-unsubscribe",id:V(D),payload:{subscriptionId:E}});if(I_.clear(),g)AE(),g.release(),g=null;if(v=!0,W_=null,Q_=null,Y_=null,k_.clear(),f_.clear(),OE)T.removeEventListener("keydown",RT,!0);T.removeEventListener("message",UT),T.removeEventListener("keydown",MT,!0),T.removeEventListener("pointerover",H_),T.removeEventListener("pointermove",H_),T.removeEventListener("pointerout",IT),T.removeEventListener("focus",GT),T.removeEventListener("blur",XT);for(let E of R_.values())clearTimeout(E.timer),E.reject(new I("HOST_UNAVAILABLE","Host client was disposed."));R_.clear(),C.clear(),L.clear(),F.clear(),X.clear(),f.clear(),j.clear(),w.clear(),r.clear(),u.clear(),U_.clear(),e.clear(),A_.clear(),SE.length=0}}};var iT=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var zO=new Set(iT);var nT=["none","agent","user"];var kO=new Set(nT);var ZS=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],zS=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],rT=(_,T)=>{T.style.colorScheme=_.mode;for(let[O,M]of ZS)T.style.setProperty(O,_.tokens[M]);for(let[O,M,C]of zS){let L=_.tokens[C]??"";T.style.setProperty(O,L),T.style.setProperty(M,L)}T.style.setProperty("font-family",_.tokens.font),T.style.setProperty("font-size",_.tokens.fontSize??"0.875rem"),T.style.setProperty("line-height","1.45"),T.style.setProperty("color",_.tokens.foreground)},mE=(_,T)=>{if(rT(_.theme,T),T.dataset)T.dataset.ocSurface=_.surface,T.dataset.ocTheme=_.theme.mode};var JS={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},K=(_,T)=>`var(--${_}, var(--oc-${JS[_]}, ${T}))`,o=K("surface-background","transparent"),i_=K("surface-elevated","transparent"),V_=K("surface-elevated-foreground","inherit"),m=K("surface-foreground","inherit"),Z=K("surface-muted-foreground","gray"),kS=K("surface-muted","transparent"),__=K("interactive-border","currentColor"),b=K("interactive-hover","transparent"),E_=K("interactive-active","transparent"),cE=K("interactive-selection","transparent"),vE=K("interactive-selection-foreground","inherit"),a=K("primary","currentColor"),pE=K("primary-text","inherit"),dE=K("error-text","inherit"),fS=K("font-sans","inherit"),uE=K("font-mono","monospace"),_S=K("radius","9px"),lE=`calc(${_S} - 2px)`,sT=`calc(${_S} - 4px)`,z=(_,T,O="transparent")=>`color-mix(in srgb, ${_} ${T}%, ${O})`,tT=`background-image: linear-gradient(${b}, ${b});`,aE=(_,T="0.5px")=>`box-shadow: inset 0 0 0 ${T} ${_}, var(--oc-sdk-field-lift);`,oE="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",eT="box-shadow: var(--oc-sdk-lit);",iE=`inset 0 0.5px 0 0 ${z(m,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,jS=`
:root {
  --oc-sdk-edge: ${z(m,16)};
  --oc-sdk-field-bg: ${i_};
  --oc-sdk-raised-bg: ${o};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${z(m,14)};
  --oc-sdk-field-bg: ${z(o,50,i_)};
  --oc-sdk-raised-bg: ${i_};
  --oc-sdk-field-lift: ${iE};
  --oc-sdk-raised-lift: ${iE};
  --oc-sdk-lit: ${iE};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,o_=(_)=>{let T=K(`status-${_}`,"currentColor");return`
.oc-sdk[data-tone="${_}"], .oc-sdk [data-tone="${_}"] { --oc-sdk-tone: ${T}; --oc-sdk-tone-text: ${K(`${_}-text`,"inherit")}; }`},U=(_)=>`calc(${_}rem / 14)`,HS=`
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
`,ES=`${jS}
.oc-sdk { color: ${m}; font-family: ${fS}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${tT} }
.oc-sdk-mono { font-family: ${uE}; }
.oc-sdk-muted { color: ${Z}; }
${o_("success")}${o_("warning")}${o_("error")}${o_("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${a}; --oc-sdk-tone-text: ${pE}; }

.oc-sdk-btn { border-radius: ${lE}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${sT}; }
.oc-sdk-btn[data-variant="default"] { color: ${pE}; background: ${z(a,10,o)}; border-color: ${z(a,12)}; ${eT} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${z(a,16,o)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${z(a,22,o)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${kS}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${b}, ${b}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${E_}, ${E_}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${V_}; ${oE} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${b}, ${b}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${E_}, ${E_}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${b}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${E_}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${K("status-error","red")}; color: ${dE}; background: ${z("var(--oc-sdk-tone)",7,o)}; border-color: ${z("var(--oc-sdk-tone)",12)}; ${eT} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${z("var(--oc-sdk-tone)",9,o)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${z("var(--oc-sdk-tone)",11,o)}; box-shadow: none; }

.oc-sdk-field-note { color: ${Z}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${dE}; }
.oc-sdk-input { border-radius: ${lE}; background: var(--oc-sdk-field-bg); color: ${V_}; ${aE("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${Z}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${b}, ${b}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${aE(z(m,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${aE(K("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${uE}; }

.oc-sdk-search-icon { color: ${Z}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${a}; }
.oc-sdk-search-clear { border-radius: ${sT}; color: ${Z}; }
.oc-sdk-search-clear:hover { background: ${b}; color: ${m}; }

.oc-sdk-trigger { border-radius: ${lE}; background: var(--oc-sdk-raised-bg); color: ${V_}; ${oE} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${b}, ${b}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${E_}, ${E_}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${Z}; }
.oc-sdk-trigger-chevron { color: ${Z}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${V_}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${i_}; background-clip: padding-box; color: ${V_}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${b}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${cE}; color: ${vE}; }
.oc-sdk-option-check { color: ${m}; }
.oc-sdk-option[data-destructive="true"] { color: ${dE}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${z(K("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${Z}; }
.oc-sdk-popup-empty { color: ${Z}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${__}; border-radius: 4px; color: ${m}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${z(m,60,__)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${__}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${o}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${a}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${tT} }
.oc-sdk-check-desc { color: ${Z}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${z(m,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${Z}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${m}; }
.oc-sdk-tab[aria-selected="true"] { color: ${vE}; background: ${cE}; border-color: ${__}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${V_}; background: var(--oc-sdk-raised-bg); ${oE} }
.oc-sdk-tab-count { color: ${Z}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${z(m,6)}; color: ${Z}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${z("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${b}; }
.oc-sdk-row[aria-selected="true"] { background: ${cE}; color: ${vE}; }
.oc-sdk-row-lead { font-family: ${uE}; color: ${Z}; }
.oc-sdk-row-sub { color: ${Z}; }
.oc-sdk-row-meta { color: ${Z}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${Z}; }

.oc-sdk-empty-body { color: ${Z}; }

.oc-sdk-spinner { color: ${Z}; }
.oc-sdk-spinner-ring { border-color: ${__}; border-top-color: ${a}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${z("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${Z}; }

.oc-sdk-separator { color: ${Z}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${z(__,40)}; }

.oc-sdk-progress-label { color: ${Z}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${z(m,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${a}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${K("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${K("success-text","inherit")}; }

.oc-sdk-text a { color: ${pE}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${z(__,60)}; }
`,H=`
${IE}
${HS}
${ES}`;var L_=gE(),S_=!1;L_.onStatusControl((_)=>{if(_.id==="refresh")DS()});var RS=document.querySelector("#root");if(!RS)throw Error("Missing #root");var z_=["#4d9fff","#ffa51f","#37d67a","#ff5fd2","#ffe14d","#2ee6d6","#b78cff","#ff5757"],t={},P_={},e_="",TS=!1,rE=!1,sE=!1,T_="",_E=0,n=(_)=>document.querySelector(_),s=(_)=>String(_??"").replace(/[&<>"']/g,(T)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[T]),yS=(_)=>Number(_||0).toLocaleString("zh-CN"),SS=(_)=>{let T=Number(_||0);return T>=100?yS(Math.round(T)):T.toFixed(2)},hS=(_)=>`${String(_.getHours()).padStart(2,"0")}:${String(_.getMinutes()).padStart(2,"0")}:${String(_.getSeconds()).padStart(2,"0")}`,gS=(_)=>{if(!_)return"—";let T=new Date(_),O=new Date,M=hS(T);return T.toDateString()===O.toDateString()?M:`${String(T.getMonth()+1).padStart(2,"0")}/${String(T.getDate()).padStart(2,"0")} ${M}`},mS=(_)=>String(_.email||_.uid||_.id||""),cS=(_)=>{let T=String(_.name||"").trim();if(T&&!/^phone_/i.test(T)){if(/^\d{4}$/.test(T))return T;let M=T.split(/\s+/)[0];return M.length>8?M.slice(0,8):M}let O=String(_.email||"").match(/^phone_([0-9a-f-]{8})/i);if(O)return`账号 ${O[1].slice(0,8)}`;return String(_.email||_.uid||_.id||"").slice(0,8)||"—"},J_=(_)=>`千问-${cS(_)}`,tE=new Map,vS=(_)=>{let T=mS(_),O=tE.get(T);if(O)return O;let M=0,C=new Set(tE.values());while(C.has(z_[M%z_.length])&&M<z_.length)M+=1;let L=z_[M%z_.length];return tE.set(T,L),L};async function MS(_,T,O){return L_.serviceRequest({method:_,path:T,body:O===void 0?void 0:JSON.stringify(O)})}async function IS(_){let T=null;try{T=JSON.parse(_.body)}catch{throw Error(`服务返回了非 JSON（HTTP ${_.status}）`)}if(_.status<200||_.status>=300)throw Error(T?.error||`HTTP ${_.status}`);return T}async function O_(_,T){let M=await MS(T===void 0?"GET":"POST",`/gw?path=${encodeURIComponent(_)}`,T);return IS(M)}function x(_,T="ok"){let O=n("#toast");if(!O)return;O.textContent=_,O.className=`show ${T}`,window.setTimeout(()=>{O.className=""},T==="bad"?5000:2600)}function OS(_){let T=n("#banner");if(!T)return;if(!_){T.hidden=!0,T.textContent="";return}T.hidden=!1,T.textContent=_}RS.innerHTML=`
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
.empty{color:var(--oc-muted,#6b6558);padding:4px 0;font-size:11.5px}
.foot{display:flex;align-items:center;gap:6px;margin-top:4px;padding:2px 0 1px;font-size:11px;color:var(--oc-muted,#9a9484)}
.foot[hidden]{display:none}
.rtime{font-size:10.5px;font-weight:400;color:var(--oc-muted,#9a9484);font-variant-numeric:tabular-nums;white-space:nowrap}
.l1 .rtime{margin-left:auto}
.l1 .ops .rtime{margin-left:0}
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
<div class="foot" id="foot" hidden><button id="allRefresh" hidden title="刷新全部千问账号余额">刷新全部</button></div>
<div id="toast"></div>
`;function EE(){let _=document.querySelector("#root");if(!_)return;let T=Math.ceil(_.getBoundingClientRect().height);if(T>0)L_.setHeight(T).catch(()=>{return})}var US=!1;async function eE(){try{await L_.setStatusControls([{kind:"button",id:"refresh",label:S_?"↻…":"↻",disabled:S_}]),US=!0;let _=n("#foot");if(_)_.hidden=!0}catch{US=!1;let _=n("#foot");if(_)_.hidden=!1;let T=n("#allRefresh");if(T)T.hidden=!1,T.disabled=S_,T.textContent=S_?"刷新中…":"刷新全部"}}var _T="";function GS(){let _=n("#nodeRow");if(!_)return;let T=P_.ok!==!1,O=(P_.node||"—")+(P_.nodeBlocked?"（已禁用）":""),M=JSON.stringify([T,O,P_.error]);if(M===_T)return;_T=M;let C=T?`<div class="nline" title="${s(O)}">节点【${s(O)}】</div>`:`<div class="nline" title="${s(P_.error||"8788 无响应")}">节点【<span style="color:#e08a80">不可达</span>】</div>`;_.innerHTML=`${C}
    <div class="nbtns">
      <button class="sm" data-a="line" title="测速并切到最快节点">换线</button>
      <button class="sm" data-a="restart" title="重新加载代理配置">重启</button>
      <button class="sm" data-a="quota" title="真打上游，刷新全部千问账号额度">刷新额度</button>
      <button class="sm" data-a="manage" title="打开网络代理管理面板">管理</button>
    </div>`;let L=(F,X)=>{_.querySelector(`[data-a="${F}"]`)?.addEventListener("click",(f)=>X(f.currentTarget))};L("line",(F)=>void AS("speedtest",F)),L("restart",(F)=>void AS("restart",F)),L("quota",(F)=>void pS(F)),L("manage",()=>void dS())}async function AS(_,T){let O=T.textContent;T.disabled=!0,T.textContent=_==="speedtest"?"测速中…":"重启中…";try{let M=await O_("/admin/api/proxy/action",{op:_});if(M.ok===!1)throw Error(M.error||"操作失败");x(M.message||"完成"),await d()}catch(M){x(`${_==="speedtest"?"换线":"重启"}失败：${M.message}`,"bad")}finally{T.disabled=!1,T.textContent=O}}async function pS(_){let T=_.textContent;_.disabled=!0,_.textContent="刷新中…";try{let O=await O_("/admin/api/quota/refresh-all",{});if(O.ok===!1)throw Error(O.error||"刷新失败");let M=(O.results||[]).filter((C)=>C.ok).length;x(`额度已刷新（${M}/${(O.results||[]).length}）`),await d()}catch(O){x(`刷新额度失败：${O.message}`,"bad")}finally{_.disabled=!1,_.textContent=T}}function dS(){L_.openSurface("plugin:muse-proxy").catch((_)=>{x(`打开管理面板失败：${_.message||"请从右侧栏打开"}`,"bad")})}var TE="";function XS(){let _=n("#accList");if(!_)return;let T=t.accounts||[],O=t.backend||"qwenwork",M=t.primaryId,C=new Map;for(let X of t.cooling||[])if(X.account)C.set(String(X.account),X);let L=JSON.stringify([O,M,T.map((X)=>[X.id,X.name,X.status,X.quota?.remaining,X.quota?.used]),[...C.entries()]]);if(L===TE)return;if(TE=L,T_)T_="",window.clearTimeout(_E);if(!T.length){_.innerHTML='<div class="empty">还没有账号</div>';return}let F=O==="qwenwork";_.innerHTML=T.map((X)=>{let f=F&&X.id===M,j=X.status==="quota_exhausted"||X.status==="quota_low",w=J_(X),r=vS(X),u=C.get(w)||C.get(String(X.name||"")),U_=[f?'<span class="tag ok">使用中</span>':"",X.status==="quota_low"?'<span class="tag warn">需补额</span>':"",X.status==="quota_exhausted"?'<span class="tag bad">额度用尽</span>':"",u?`<span class="tag warn" title="${s(u.model||"")} 被上游限流，${u.waitSec||0} 秒后恢复">限流 ${u.waitSec||0}s</span>`:""].join(""),e=X.lastRefresh?gS(X.lastRefresh):"—";return`<div class="lacc${j?" dead":""}" data-id="${s(X.id)}">
        <div class="l1">
          <span class="lname" title="点击切换主力${f?"（当前使用中，再点恢复自动）":""}">
            <span class="adot" style="background:${r}"></span><span style="color:${r}">${s(w)}</span>
          </span>${U_}<span class="rtime" title="该号上次刷新余额 ${s(e)}">上次刷新 ${s(e)}</span>
        </div>
        <div class="l2">
          <span>剩余 <b style="color:${r}">${SS(X.quota?.remaining??0)}</b></span>
          <span>今日已用 <b>${SS(X.quota?.used??0)}</b></span>
          <span class="ops"><button class="sm" data-a="acc-refresh" title="查一次该号余额（打上游）">刷新</button><button class="sm dan" data-a="acc-del">删除</button></span>
        </div>
      </div>`}).join("");for(let X of _.querySelectorAll(".lacc")){let f=X.dataset.id||"",j=T.find((w)=>w.id===f);if(!j)continue;X.querySelector(".lname")?.addEventListener("click",()=>void uS(j)),X.querySelector('[data-a="acc-refresh"]')?.addEventListener("click",(w)=>void lS(j,w.currentTarget)),X.querySelector('[data-a="acc-del"]')?.addEventListener("click",(w)=>aS(j,w.currentTarget))}}async function uS(_){let T=(t.backend||"qwenwork")==="qwenwork"&&_.id===t.primaryId;try{let O=await O_("/admin/api/account/primary",T?{}:{id:_.id});if(O.ok===!1)throw Error(O.error||"切换失败");x(T?"已恢复自动顺序":`已切换到 ${J_(_)}`),await d()}catch(O){x(`切换主力失败：${O.message}`,"bad")}}async function lS(_,T){let O=T.textContent;T.disabled=!0,T.textContent="刷新中…";try{let M=await O_("/admin/api/account/refresh",{id:_.id});if(M.error)throw Error(M.error);x(`${J_(_)} 余额已刷新`),await d()}catch(M){x(`${J_(_)} 刷新失败：${M.message}`,"bad")}finally{T.disabled=!1,T.textContent=O}}function aS(_,T){if(T_!==_.id){T_=_.id,T.textContent="确认?",window.clearTimeout(_E),_E=window.setTimeout(()=>{if(T_===_.id)T_="",T.textContent="删除"},3000);return}T_="",window.clearTimeout(_E),oS(_,T)}async function oS(_,T){T.disabled=!0;try{let O=await O_("/admin/api/account/delete",{id:_.id});if(O.ok===!1)throw Error(O.error||"删除失败");x(`已删除 ${J_(_)}`),await d()}catch(O){T.disabled=!1,T.textContent="删除",x(`删除失败：${O.message}`,"bad")}}var ET="";function CS(){let _=n("#goRows");if(!_)return;let T=(t.backend||"qwenwork")==="opencode",O=JSON.stringify([T]);if(O===ET)return;ET=O,_.innerHTML=`<div class="lacc"><div class="l1">
      <button class="sm" data-a="switch-go" ${T?"disabled":""} title="${T?"当前走 opencode（Go 订阅直连）":"切换到 opencode（Go 订阅直连）"}">切换到 opencode</button>
      ${T?'<span class="tag ok">使用中</span>':""}
    </div></div>`,_.querySelector('[data-a="switch-go"]')?.addEventListener("click",()=>void iS())}async function iS(){try{let _=await O_("/admin/api/backend/switch",{backend:"opencode"});if(_.ok===!1)throw Error(_.error||"切换失败");x("已切到 opencode"),await d()}catch(_){x(`切换到 opencode 失败：${_.message}`,"bad")}}async function DS(){if(S_)return;S_=!0,await eE();try{let _=await O_("/admin/api/quota/refresh-all",{});if(_.ok===!1)throw Error(_.error||"刷新失败");TE="";let T=(_.results||[]).filter((O)=>O.ok).length;x(`已刷新（${T}/${(_.results||[]).length}）`),await d()}catch(_){x(`刷新失败：${_.message}`,"bad")}finally{S_=!1,await eE(),EE()}}function nS(){_T="",TE="",ET="",GS(),XS(),CS(),EE()}async function d(){if(rE){sE=!0;return}rE=!0;try{let _=await MS("GET","/overview"),T=await IS(_);if(!T.ok)throw Error(T.error||"网关无响应");if(e_)e_="",OS("");t=T.state||{},P_=T.node||{},GS(),XS(),CS(),EE()}catch(_){let T=_.message||String(_);if(T!==e_)e_=T,OS(`反代数据读取失败：${T}`),EE()}finally{if(rE=!1,sE)sE=!1,d()}}function rS(){nS(),eE(),d(),window.setInterval(()=>{if(document.hidden)return;d()},3000),document.addEventListener("visibilitychange",()=>{if(!document.hidden)d()}),n("#allRefresh")?.addEventListener("click",()=>void DS())}L_.onReady((_)=>{if(mE(_,document.documentElement),TS)return;TS=!0,rS()});})();
