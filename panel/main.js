(()=>{var D="openchamber.sdk",V=1;var s_=`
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
`;function eT(_){let S=_.documentElement;if(S.hasAttribute("data-oc-scrollbar-activity"))return;S.setAttribute("data-oc-scrollbar-activity","");let A=new WeakMap;_.addEventListener("scroll",(N)=>{let X=N.target===_?S:N.target;if(!(X instanceof Element))return;if(!X.hasAttribute("data-oc-scrolling"))X.setAttribute("data-oc-scrolling","");let f=A.get(X);if(f!==void 0)clearTimeout(f);A.set(X,setTimeout(()=>{A.delete(X),X.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var iE=`(${eT.toString()})(document);`;var t_=128,e_=65536;var x_=128;var B_=65536;var _T=8000,TT=192000,ET=120000;var _E=(_)=>{let S=[],A=0,N=0;return{push:(X)=>{S.push(X),N+=X.length;while(N-A>_&&S.length>1){let f=S.shift();N-=f?.length??0,A=0}},pull:(X)=>{let f=0;while(f<X.length&&S.length>0){let K=S[0],z=Math.min(X.length-f,K.length-A);if(X.set(K.subarray(A,A+z),f),f+=z,A+=z,A>=K.length)S.shift(),N-=K.length,A=0}X.fill(0,f)},clear:()=>{S.length=0,A=0,N=0},get size(){return N-A}}};var OE=/^[a-z][a-z0-9-]{0,39}$/;var TE=(_)=>Object(_)===_&&!Array.isArray(_),ST=(_,S)=>Object.keys(_).every((A)=>S.includes(A)),EE=(_)=>String(_)===_&&_.length>=1&&_.length<=60,SE=(_)=>String(_)===_&&_.length>=1&&_.length<=80,AE=(_)=>{if(!Array.isArray(_)||_.length>4)return!1;let S=new Set;for(let A of _){if(!TE(A)||!OE.test(A.id)||!EE(A.label))return!1;if(A.disabled!==void 0&&A.disabled!==!0&&A.disabled!==!1)return!1;if(S.has(A.id))return!1;if(S.add(A.id),A.kind==="button"){if(!ST(A,["kind","id","label","disabled"]))return!1;continue}if(A.kind!=="select"||!ST(A,["kind","id","label","value","options","disabled"]))return!1;if(!SE(A.value)||!Array.isArray(A.options)||A.options.length<1||A.options.length>16)return!1;let N=new Set;for(let X of A.options){if(!TE(X)||!ST(X,["value","label"])||!SE(X.value)||!EE(X.label)||N.has(X.value))return!1;N.add(X.value)}if(!N.has(A.value))return!1}return!0};var UE=["{id}","{segment}","{segments+}"];var ZS=new Set(UE);var RE=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var HS=new Set(RE);var K_=20000000,F_=256;var OT=(_)=>("bytes"in _)?_.bytes.byteLength:_.content.length,ME=(_,S)=>{if(_.path!==S.path||_.readOnly!==S.readOnly)return!1;if(_.encoding==="text"||S.encoding==="text")return _.encoding==="text"&&S.encoding==="text"&&_.content===S.content;if(_.bytes.byteLength!==S.bytes.byteLength)return!1;for(let A=0;A<_.bytes.byteLength;A+=1)if(_.bytes[A]!==S.bytes[A])return!1;return!0};var IE=/^[A-Za-z0-9_-]{1,80}$/;var CE=["left","right","top","bottom"];var GE=(_,S=0,A={remaining:16000})=>{if(--A.remaining<0||S>=32)return!1;if(_===null)return!0;let N=Array.isArray(_)?_:Object(_)===_?Object.values(_):[];for(let X of N)if(!GE(X,S+1,A))return!1;return!0},AT=(_)=>{if(_===null||_===!0||_===!1)return!0;if(Array.isArray(_))return Object.keys(_).every((S)=>/^(0|[1-9]\d*)$/.test(S)&&Number(S)<_.length)&&_.every(AT);if(Object(_)===_){let S=Object.getPrototypeOf(_);return(S===null||S===Object.prototype)&&Object.values(_).every(AT)}return String(_)===_||Number.isFinite(_)},UT=(_)=>{try{if(String(_.id)!==_.id||!IE.test(_.id)||!Number.isFinite(_.anchor.x)||Math.abs(_.anchor.x)>1e5||!Number.isFinite(_.anchor.y)||Math.abs(_.anchor.y)>1e5||!Number.isFinite(_.anchor.width)||!Number.isFinite(_.anchor.height)||_.anchor.width<=0||_.anchor.height<=0||_.anchor.width>1e5||_.anchor.height>1e5||!Number.isInteger(_.width)||_.width<160||_.width>640||!Number.isInteger(_.height)||_.height<48||_.height>480||_.side!==void 0&&!CE.includes(_.side)||_.focus!==void 0&&_.focus!==!0&&_.focus!==!1||!GE(_.data)||!AT(_.data))return!1;return JSON.stringify(_.data).length<=16000}catch{return!1}};var MT=2000;var DE=["file","directory","other","missing"],IT=(_)=>Boolean(_&&"sessionId"in _),CT=(_)=>Boolean(_&&"sent"in _&&!("sessionId"in _));var VE=/^[0-9a-f]{7,64}$/i,GT=(_)=>VE.test(_),z_=500,Z_=32000,NE=16000,PE=128,LE=200,fE=2000,WE=16000,$E=80,QE=200,YE=16000;var kE=2000;var XT=20000,J_=1024,H_=2000000;var j_=64000,b_=8000,DT=4000;var VT=960000;var xE=999,BE=1e4,X_=500,KE=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","UNSUPPORTED"],FE=["stopped","starting","ready","failed"],tE=new Set(KE),zE=(_)=>tE.has(_),ZE=(_)=>_&&zE(_)?_:"HOST_REJECTED",__=(_)=>{if(_===void 0)return!1;if(_===null||_===!0||_===!1)return!0;if(String(_)===_)return!0;if(Number(_)===_)return Number.isFinite(_);if(Array.isArray(_))return _.every(__);if(Object(_)===_)return Object.values(_).every(__);return!1},JE=(_)=>__(_)&&JSON.stringify(_).length<=YE,XE=(_)=>_?.trim().slice(0,QE)??"",T_=(_)=>{let S=_.id.trim().slice(0,PE),A=_.title.trim().slice(0,LE),N=_.url.trim().slice(0,fE),X=_.text?.trim().slice(0,WE),f=_.author?.trim().slice(0,$E),K=_.kind==="pull"?"pull":"issue",z={providerId:_.providerId.trim(),id:S,title:A||S,url:N,kind:K};if(X)z.text=X;if(f)z.author=f;if(K==="pull"){let u=XE(_.branches?.head),l=XE(_.branches?.base);if(u&&l)z.branches={head:u,base:l}}if(JE(_.data))z.data=_.data;return z},NT=(_)=>{let S=T_(_);if(_.projectId)S.projectId=_.projectId;if(_.navigation)S.navigation=_.navigation;if(_.worktree)S.worktree=_.worktree;return S},PT=(_)=>{let S={text:_.text.trim().slice(0,NE)};if(_.send)S.send=!0;return S},LT=(_)=>{if(_===null||!Number.isFinite(_))return null;return Math.min(xE,Math.max(0,Math.round(_)))},fT=(_)=>{if(!Number.isFinite(_))return 0;return Math.min(BE,Math.max(0,Math.ceil(_)))};var E_=(_)=>_.length>0&&_.length<=J_&&!_.includes("\x00")&&!_.includes("\\");var w_=(_)=>{if(!_.startsWith("/")||_.includes("\x00")||_.includes("\\")||_.includes("://"))return!1;if(_.length>kE)return!1;return!_.split("/").some((A)=>A==="."||A==="..")},eE=new Set(FE),WT=(_)=>Boolean(_&&"status"in _&&eE.has(String(_.status))&&!("body"in _)),q_=(_)=>Boolean(_&&"status"in _&&"body"in _&&Number.isInteger(_.status)),$T=(_)=>Boolean(_&&"content"in _&&String(_.content)===_.content),QT=(_)=>Boolean(_&&"written"in _&&_.written===!0),YT=(_)=>Boolean(_&&"entries"in _&&Array.isArray(_.entries)),_S=new Set(DE),kT=(_)=>Boolean(_&&"kind"in _&&"size"in _&&_S.has(String(_.kind))&&Number.isFinite(_.size)),xT=(_)=>Boolean(_&&"text"in _&&String(_.text)===_.text&&!("status"in _)),TS=new Set(["workspace","shells","ready","directory","session","connection","settings","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),ES=(_)=>Object(_)===_?_:null,RT=(_)=>String(_)===_&&_.length>0,SS=(_)=>{if(!RT(_.id))return null;if(_.ok===!0){let S={channel:D,v:V,type:"result",id:_.id,ok:!0};if(Object(_.payload)===_.payload)S.payload=_.payload;return S}if(_.ok===!1&&RT(_.error))return{channel:D,v:V,type:"result",id:_.id,ok:!1,error:_.error,code:ZE(RT(_.code)?_.code:void 0)};return null},BT=(_)=>{let S=ES(_);if(!S||S.channel!==D||S.v!==V)return null;if(S.type==="result")return SS(S);if(!TS.has(String(S.type))||Object(S.payload)!==S.payload)return null;return S};var HE=(_)=>("key"in _)&&("metaKey"in _)&&("ctrlKey"in _),OS=(_)=>(_.metaKey||_.ctrlKey)&&!_.altKey&&!_.shiftKey&&_.key.toLowerCase()==="s";class M extends Error{code;constructor(_,S){super(S);this.name="HostRequestError",this.code=_}}var jE=()=>Promise.reject(new M("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),y_=()=>Promise.reject(new M("BAD_PATH",`File path must be 1 to ${J_} characters without NUL or backslash.`)),h_=(_)=>{if(_===void 0)return;if(Object(_)!==_||Array.isArray(_)||_.scope!==void 0&&_.scope!=="instance"&&_.scope!=="device")throw new M("HOST_REJECTED",'Storage scope must be "instance" or "device".');return _.scope==="device"?"device":void 0},G=(_)=>{return _.value+=1,`oc-${_.value}`},KT=(_={})=>{let S=_.target??("window"in globalThis?window:null);if(!S)throw new M("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let A=_.acceptSource??((T)=>T===S.parent),N=_.requestTimeoutMs??XT,X=new Set,f=new Set,K=new Set,z=new Set,u=new Set,l=new Set,A_=new Set,N_=new Set,P_=new Set,L_=new Set,f_=new Set,r=new Set,l_=[],U_=null,R_=null,W_=new Set,$_=new Set,M_=null,I_=null,o_=!1,i=new Map,s=new Map,t=new Map,g=!1,C={value:0},I=null,c=null,C_=!1,G_=!1,dT=null,w=null,pT=(T)=>{if(!T)return null;return{sessionId:T.id,phase:T.busy?"started":"completed"}},J=(T)=>{S.parent.postMessage(T,"*")},vT=()=>{if(g||S.parent===S||r.size===0||I?.features?.lateGenerateResults!==!0)return;J({channel:D,v:V,type:"generate-late-listen"})},W=(T,E)=>{for(let R of T)try{R(E)}catch(U){console.error(U)}},uT=(T)=>{if(!(T instanceof MessageEvent))return;if(!A(T.source))return;let E=BT(T.data);if(!E)return;if(E.type==="workspace"){let U=s.get(E.payload.subscriptionId);if(U)W([U],E.payload.snapshot);return}if(E.type==="shells"){let U=t.get(E.payload.subscriptionId);if(U)W([U],E.payload.snapshot);return}if(E.type==="microphone-audio"){w?.queue.push(E.payload.samples);return}if(E.type==="microphone-ended"){let U=w;if(!U)return;w=null,U.release(),W(U.endedListeners,E.payload.reason);return}if(E.type==="ready"){if(I=E.payload,c=pT(E.payload.session),W(X,E.payload),W(f,E.payload.directory),W(K,E.payload.session),c)W(z,c);if(W(u,E.payload.connection),W(l,E.payload.settings),W(A_,E.payload.item),E.payload.block)W(N_,E.payload.block);vT();return}if(E.type==="service-event"){W(P_,E.payload);return}if(E.type==="generate-late"){if(r.size===0)l_.push(E.payload);else W(r,E.payload);return}if(E.type==="directory"){if(I)I={...I,directory:E.payload.directory};W(f,E.payload.directory);return}if(E.type==="session"){if(I)I={...I,session:E.payload.session};if(!E.payload.session)c=null;else if(c?.sessionId!==E.payload.session.id)c=pT(E.payload.session);W(K,E.payload.session);return}if(E.type==="session-lifecycle"){c=E.payload,W(z,E.payload);return}if(E.type==="connection"){if(I)I={...I,connection:E.payload.connection};W(u,E.payload.connection);return}if(E.type==="settings"){if(I)I={...I,settings:E.payload.settings};W(l,E.payload.settings);return}if(E.type==="item"){if(I)I={...I,item:E.payload.item};W(A_,E.payload.item);return}if(E.type==="status-control-event"){W(L_,E.payload);return}if(E.type==="popover-closed"){W(f_,E.payload);return}if(E.type==="action"){let U=(L)=>{if(!g)J({channel:D,v:V,type:"action-result",id:E.id,payload:L})},P=R_;if(!P){U({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>P(E.payload)).then(()=>U({ok:!0}),(L)=>{let $=(L instanceof Error?L.message:String(L)).trim();U({ok:!1,error:($||"Action failed.").slice(0,X_)})});return}if(E.type==="file-open"){let U=E.payload;if(I_&&ME(I_,U))return;I_=U,W(W_,E.payload);return}if(E.type==="file-saved"){W($_,E.payload.version);return}if(E.type==="file-snapshot"){let U=($)=>{if(!g)J({channel:D,v:V,type:"file-snapshot-result",id:E.id,payload:$})},P=($)=>U({error:($.trim()||"Could not read the edited file.").slice(0,X_)}),L=M_;if(!L){P("This extension does not edit files.");return}Promise.resolve().then(()=>L(E.payload.purpose)).then(($)=>{if(OT($)>K_){P(`The file is over ${K_} ${"bytes"in $?"bytes":"characters"}.`);return}if($.version.length>F_){P(`The snapshot version is over ${F_} characters.`);return}U({snapshot:"bytes"in $?{bytes:$.bytes,version:$.version}:{content:$.content,version:$.version}})},($)=>P($ instanceof Error?$.message:String($)));return}if(E.type==="resolve"){let U=(L)=>{J({channel:D,v:V,type:"resolve-result",id:E.id,payload:L})},P=U_;if(!P){U({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>P(E.payload)).then((L)=>U({item:L?T_(L):null}),(L)=>{let $=(L instanceof Error?L.message:String(L)).trim();U({error:($||"Command failed.").slice(0,X_)})});return}let R=i.get(E.id);if(!R)return;if(clearTimeout(R.timer),i.delete(E.id),E.ok){R.resolve(E.payload);return}R.reject(new M(E.code,E.error))};S.addEventListener("message",uT),J({channel:D,v:V,type:"hello"});let F=(T,E=N)=>{if(g||S.parent===S)return Promise.reject(new M("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((R,U)=>{let P=setTimeout(()=>{i.delete(T.id),U(new M("HOST_TIMEOUT","Host did not answer in time."))},E);i.set(T.id,{resolve:R,reject:U,timer:P}),J(T)})},B=(T)=>F(T).then(()=>{return}),Y={channel:D,v:V},a_=(T)=>{if(!g&&S.parent!==S)J(T)},lT=()=>a_({...Y,type:"file-save"}),n_=()=>{if(!g&&S.parent!==S)J({...Y,type:"microphone-close",id:G(C)})},nE=async()=>{if(w)throw new M("HOST_REJECTED","The microphone is already open in this frame.");if(I?.features?.microphone!==!0)throw new M("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let T=globalThis.AudioContext;if(typeof T!=="function")throw new M("UNSUPPORTED","This frame has no Web Audio.");let E=new T;if(E.sampleRate<_T||E.sampleRate>TT)throw E.close().catch(()=>{return}),new M("UNSUPPORTED",`Audio at ${E.sampleRate} Hz is not supported.`);let R=E.state==="suspended"?E.resume().catch(()=>{return}):void 0,U=_E(Math.round(E.sampleRate/4)),P=E.createScriptProcessor(1024,1,1);P.onaudioprocess=(h)=>U.pull(h.outputBuffer.getChannelData(0));let L=E.createMediaStreamDestination();P.connect(L);let $=new Set,e={queue:U,endedListeners:$,release:()=>{P.onaudioprocess=null,P.disconnect(),U.clear();for(let h of L.stream.getTracks())h.stop();E.close().catch(()=>{return})}};w=e;try{let h=await F({...Y,type:"microphone-open",id:G(C),payload:{sampleRate:E.sampleRate}},ET);if(!h||!("opened"in h)||h.opened!==!0)throw new M("HOST_REJECTED","Host did not open the microphone.");if(await R,w!==e)throw new M("DISCONNECTED","The microphone closed while it was opening.")}catch(h){if(w===e)w=null;throw e.release(),n_(),h}return{stream:L.stream,close:()=>{if(w!==e)return;w=null,e.release(),n_()},onEnded:(h)=>{return $.add(h),()=>{$.delete(h)}}}},oT=(T)=>{if(!HE(T)||!OS(T))return;T.preventDefault(),lT()},aT=(T)=>{if(!HE(T)||T.key!=="Escape"||I?.surface!=="popover"||!I.popover)return;T.preventDefault(),sT(I.popover.id,"escape").catch(()=>{return})},Q_=()=>{let T=I?.surface==="popover"?I.popover:void 0;if(!T)return;let E=C_||G_;if(dT===E)return;dT=E,tT(T.id,E).catch(()=>{return})},Y_=()=>{if(I?.surface!=="popover"||C_)return;C_=!0,Q_()},nT=(T)=>{if(I?.surface!=="popover"||T.relatedTarget!==null||!C_)return;C_=!1,Q_()},rT=()=>{if(I?.surface!=="popover"||G_)return;G_=!0,Q_()},iT=()=>{if(I?.surface!=="popover"||!G_)return;G_=!1,Q_()},m=(T,E=1024)=>{if(!T.trim()||T.length>E)throw new M("HOST_REJECTED",`Identity must contain 1 to ${E} characters.`)},r_=async(T)=>{if(T.kind!=="projects")m(T.projectId);let E=await F({...Y,type:"workspace-read",id:G(C),payload:T});if(!E||!("kind"in E)||!("state"in E)||E.kind!==T.kind)throw new M("HOST_REJECTED","Host did not return workspace data.");return E},i_=async(T,E)=>{if(T.kind!=="projects")m(T.projectId);let R=G(C);s.set(R,E);try{await B({...Y,type:"workspace-subscribe",id:G(C),payload:{subscriptionId:R,query:T}})}catch(U){if(s.delete(R),!g)J({...Y,type:"workspace-unsubscribe",id:G(C),payload:{subscriptionId:R}});throw U}return()=>{if(!s.delete(R)||g)return;J({...Y,type:"workspace-unsubscribe",id:G(C),payload:{subscriptionId:R}})}},rE=async(T,E)=>{if(T.kind==="session")m(T.sessionId);if(T.kind==="project")m(T.projectId);let R=G(C);t.set(R,E);try{await B({...Y,type:"shells-subscribe",id:G(C),payload:{subscriptionId:R,scope:T}})}catch(U){if(t.delete(R),!g)J({...Y,type:"shells-unsubscribe",id:G(C),payload:{subscriptionId:R}});throw U}return()=>{if(!t.delete(R)||g)return;J({...Y,type:"shells-unsubscribe",id:G(C),payload:{subscriptionId:R}})}},k_=async(T)=>{if("key"in T&&(T.key.length===0||T.key.length>t_))throw new M("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(T.op==="set"&&!__(T.value))throw new M("HOST_REJECTED","Storage values must be JSON.");if(T.op==="set"&&new TextEncoder().encode(JSON.stringify(T.value)).length>e_)throw new M("HOST_REJECTED","Storage value exceeds 64 KiB.");if(T.scope==="device"&&I?.features?.deviceStorage!==!0)throw new M("UNSUPPORTED","This host does not support device storage.");let E=await F({...Y,type:"storage",id:G(C),payload:T});if(!E||!("storage"in E)||E.op!==T.op)throw new M("HOST_REJECTED","Host did not return storage data.");return E},sT=(T,E)=>I?.features?.popovers!==!0&&!(I?.surface==="popover"&&I.popover?.id===T)?Promise.reject(new M("UNSUPPORTED","This host does not support popovers.")):B({...Y,type:"popover-close",id:G(C),payload:E?{id:T,reason:E}:{id:T}}),tT=(T,E)=>I?.features?.popovers!==!0&&!(I?.surface==="popover"&&I.popover?.id===T)?Promise.reject(new M("UNSUPPORTED","This host does not support popovers.")):B({...Y,type:"popover-anchor",id:G(C),payload:{id:T,active:E}});return S.addEventListener("keydown",aT,!0),S.addEventListener("pointerover",Y_),S.addEventListener("pointermove",Y_),S.addEventListener("pointerout",nT),S.addEventListener("focus",rT),S.addEventListener("blur",iT),{onAction:(T)=>{return R_=T,()=>{if(R_===T)R_=null}},listProjects:async()=>{let T=await r_({kind:"projects"});if(T.kind!=="projects")throw new M("HOST_REJECTED","Expected projects.");return T},listWorktrees:async(T)=>{let E=await r_({kind:"worktrees",projectId:T});if(E.kind!=="worktrees")throw new M("HOST_REJECTED","Expected worktrees.");return E},listSessions:async(T)=>{let E=await r_({kind:"sessions",projectId:T});if(E.kind!=="sessions")throw new M("HOST_REJECTED","Expected sessions.");return E},onProjects:(T)=>i_({kind:"projects"},(E)=>{if(E.kind==="projects")T(E)}),onWorktrees:(T,E)=>i_({kind:"worktrees",projectId:T},(R)=>{if(R.kind==="worktrees")E(R)}),onSessions:(T,E)=>i_({kind:"sessions",projectId:T},(R)=>{if(R.kind==="sessions")E(R)}),onRunningShells:(T,E)=>rE(T,E),readShellOutput:async(T,E)=>{m(T,x_);let R=E?.cursor;if(R!==void 0&&(!Number.isInteger(R)||R<0))throw new M("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let U=E?.tailBytes;if(U!==void 0&&(!Number.isInteger(U)||U<1||U>B_))throw new M("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${B_}.`);let L=await F({...Y,type:"shell-output",id:G(C),payload:{shellId:T,cursor:R,tailBytes:U}});if(!L||typeof L.output!=="string"||!Number.isFinite(L.cursor))throw new M("HOST_REJECTED","Host did not return shell output.");return L},stopShell:async(T)=>{if(m(T,x_),(await F({...Y,type:"shell-stop",id:G(C),payload:{shellId:T}}))?.stopped!==!0)throw new M("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(T)=>{m(T),await B({...Y,type:"open-session",id:G(C),payload:{sessionId:T}})},storage:{get:async(T,E)=>{let R=h_(E),U={op:"get",key:T};if(R)U.scope=R;let P=await k_(U);return P.op==="get"&&P.found?P.value:void 0},set:async(T,E,R)=>{let U=h_(R),P={op:"set",key:T,value:E};if(U)P.scope=U;await k_(P)},delete:async(T,E)=>{let R=h_(E),U={op:"delete",key:T};if(R)U.scope=R;await k_(U)},keys:async(T)=>{let E=h_(T),R={op:"keys"};if(E)R.scope=E;let U=await k_(R);if(U.op!=="keys")throw new M("HOST_REJECTED","Expected storage keys.");return U.keys}},onReady:(T)=>{if(X.add(T),I)T(I);return()=>{X.delete(T)}},onDirectory:(T)=>{if(f.add(T),I)T(I.directory);return()=>{f.delete(T)}},onSession:(T)=>{if(K.add(T),I)T(I.session);return()=>{K.delete(T)}},onSessionLifecycle:(T)=>{if(z.add(T),c)T(c);return()=>{z.delete(T)}},onConnection:(T)=>{if(u.add(T),I)T(I.connection);return()=>{u.delete(T)}},onSettings:(T)=>{if(l.add(T),I)T(I.settings);return()=>{l.delete(T)}},onItem:(T)=>{if(A_.add(T),I)T(I.item);return()=>{A_.delete(T)}},onBlock:(T)=>{if(N_.add(T),I?.block)T(I.block);return()=>{N_.delete(T)}},onServiceEvent:(T)=>{return P_.add(T),()=>{P_.delete(T)}},onStatusControl:(T)=>{return L_.add(T),()=>{L_.delete(T)}},onPopoverClosed:(T)=>{return f_.add(T),()=>{f_.delete(T)}},setStatusControls:(T)=>{if(I?.features?.statusControls!==!0)return Promise.reject(new M("UNSUPPORTED","This host does not support status controls."));if(!AE(T))return Promise.reject(new M("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return B({...Y,type:"status-controls",id:G(C),payload:{controls:T}})},openPopover:(T)=>{if(I?.features?.popovers!==!0)return Promise.reject(new M("UNSUPPORTED","This host does not support popovers."));if(!UT(T))return Promise.reject(new M("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return B({...Y,type:"popover-open",id:G(C),payload:T})},closePopover:sT,setPopoverAnchorActive:tT,onResolve:(T)=>{return U_=T,()=>{if(U_===T)U_=null}},toast:(T)=>{let E=T.message.trim();if(!E||E.length>z_)return Promise.reject(new M("HOST_REJECTED",`Toast message must contain 1 to ${z_} characters.`));if(T.copy&&T.copy!==!0&&(!T.copy.text.length||T.copy.text.length>Z_))return Promise.reject(new M("HOST_REJECTED",`Toast copy text must contain 1 to ${Z_} characters.`));return B({channel:D,v:V,type:"toast",id:G(C),payload:{...T,message:E}})},openUrl:(T)=>B({channel:D,v:V,type:"open-url",id:G(C),payload:{url:T}}),openCommit:(T)=>GT(T)?B({channel:D,v:V,type:"open-commit",id:G(C),payload:{sha:T}}):Promise.reject(new M("HOST_REJECTED","Commit id must be 7 to 64 hex characters.")),answerBlock:(T)=>B({channel:D,v:V,type:"block-answer",id:G(C),payload:{text:T.trim().slice(0,MT)}}),openSurface:(T)=>B({channel:D,v:V,type:"open-surface",id:G(C),payload:{surfaceId:T}}),writeClipboard:(T)=>B({channel:D,v:V,type:"clipboard-write",id:G(C),payload:{text:T}}),compose:(T)=>B({channel:D,v:V,type:"compose",id:G(C),payload:T}),attach:(T)=>B({channel:D,v:V,type:"attach",id:G(C),payload:T_(T)}),startSession:async(T)=>{if(T.projectId!==void 0)m(T.projectId);let E=T.worktree;if(E&&E!==!0)if(E.kind==="existing")m(E.directory);else{if(E.name!==void 0)m(E.name,200);if(E.baseBranch!==void 0)m(E.baseBranch,200)}let R=await F({channel:D,v:V,type:"start-session",id:G(C),payload:NT(T)},_.requestTimeoutMs??180000);if(!IT(R))throw new M("HOST_REJECTED","Host did not return a session.");return R},prompt:(T)=>F({channel:D,v:V,type:"prompt",id:G(C),payload:PT(T)}).then((E)=>{if(!CT(E))throw new M("HOST_REJECTED","Host did not return a prompt result.");return E}),sessionLink:(T)=>B({channel:D,v:V,type:"session-link",id:G(C),payload:T_(T)}),close:()=>B({channel:D,v:V,type:"close",id:G(C)}),oauthStart:()=>B({channel:D,v:V,type:"oauth-start",id:G(C)}),oauthDisconnect:()=>B({channel:D,v:V,type:"oauth-disconnect",id:G(C)}),request:(T)=>(w_(T.path)?F({channel:D,v:V,type:"request",id:G(C),payload:T}):jE()).then((E)=>{if(!q_(E))throw new M("HOST_REJECTED","Host request result was empty.");return E}),serviceRequest:(T)=>(w_(T.path)?F({channel:D,v:V,type:"service-request",id:G(C),payload:T}):jE()).then((E)=>{if(!q_(E))throw new M("HOST_REJECTED","Host service request result was empty.");return E}),serviceStatus:()=>F({channel:D,v:V,type:"service-status",id:G(C)}).then((T)=>{if(!WT(T))throw new M("HOST_REJECTED","Host did not return service status.");return T}),readFile:(T)=>(E_(T)?F({channel:D,v:V,type:"file-read",id:G(C),payload:{path:T}}):y_()).then((E)=>{if(!$T(E))throw new M("HOST_REJECTED","Host did not return file content.");return E}),writeFile:(T,E)=>{if(!E_(T))return y_();if(E.length>H_)return Promise.reject(new M("FILE_TOO_LARGE",`Content is over ${H_} characters.`));return F({channel:D,v:V,type:"file-write",id:G(C),payload:{path:T,content:E}}).then((R)=>{if(!QT(R))throw new M("HOST_REJECTED","Host did not confirm the write.");return R})},listDir:(T)=>(E_(T)?F({channel:D,v:V,type:"file-list",id:G(C),payload:{path:T}}):y_()).then((E)=>{if(!YT(E))throw new M("HOST_REJECTED","Host did not return directory entries.");return E}),stat:(T)=>(E_(T)?F({channel:D,v:V,type:"file-stat",id:G(C),payload:{path:T}}):y_()).then((E)=>{if(!kT(E))throw new M("HOST_REJECTED","Host did not return file status.");return E}),generate:(T)=>{let E=T.prompt.trim(),R=T.system?.trim();if(E.length===0||E.length>j_)return Promise.reject(new M("HOST_REJECTED",`Prompt must be 1 to ${j_} characters.`));if(R!==void 0&&(R.length===0||R.length>b_))return Promise.reject(new M("HOST_REJECTED",`System prompt must be 1 to ${b_} characters.`));let U=T.maxOutputTokens===void 0?void 0:Math.min(DT,Math.max(1,Math.floor(T.maxOutputTokens)));if(U!==void 0&&!Number.isFinite(U))return Promise.reject(new M("HOST_REJECTED","maxOutputTokens must be a number."));let P={prompt:E};if(R!==void 0)P.system=R;if(U!==void 0)P.maxOutputTokens=U;return F({channel:D,v:V,type:"generate",id:G(C),payload:P},_.requestTimeoutMs??VT).then((L)=>{if(!xT(L))throw new M("HOST_REJECTED","Host did not return generated text.");return L})},onLateGenerateResult:(T)=>{r.add(T);for(let E of l_.splice(0))W([T],E);return vT(),()=>{r.delete(T)}},openMicrophone:nE,setBadge:(T)=>B({channel:D,v:V,type:"badge",id:G(C),payload:{count:LT(T)}}),setHeight:(T)=>B({channel:D,v:V,type:"resize",id:G(C),payload:{height:fT(T)}}),onFileOpen:(T)=>{if(W_.add(T),!o_)o_=!0,S.addEventListener("keydown",oT,!0);if(I_)T(I_);return()=>{W_.delete(T)}},onFileSnapshot:(T)=>{return M_=T,()=>{if(M_===T)M_=null}},onFileSaved:(T)=>{return $_.add(T),()=>{$_.delete(T)}},reportFileChange:(T)=>a_({...Y,type:"file-change",payload:{dirty:T.dirty,edited:T.edited}}),requestFileSave:lT,reportFileUnsupported:()=>a_({...Y,type:"file-unsupported"}),dispose:()=>{for(let T of s.keys())J({...Y,type:"workspace-unsubscribe",id:G(C),payload:{subscriptionId:T}});s.clear();for(let T of t.keys())J({...Y,type:"shells-unsubscribe",id:G(C),payload:{subscriptionId:T}});if(t.clear(),w)n_(),w.release(),w=null;if(g=!0,U_=null,R_=null,M_=null,W_.clear(),$_.clear(),o_)S.removeEventListener("keydown",oT,!0);S.removeEventListener("message",uT),S.removeEventListener("keydown",aT,!0),S.removeEventListener("pointerover",Y_),S.removeEventListener("pointermove",Y_),S.removeEventListener("pointerout",nT),S.removeEventListener("focus",rT),S.removeEventListener("blur",iT);for(let T of i.values())clearTimeout(T.timer),T.reject(new M("HOST_UNAVAILABLE","Host client was disposed."));i.clear(),X.clear(),f.clear(),K.clear(),z.clear(),u.clear(),l.clear(),A_.clear(),N_.clear(),P_.clear(),L_.clear(),f_.clear(),r.clear(),l_.length=0}}};var bE=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var nS=new Set(bE);var wE=["none","agent","user"];var iS=new Set(wE);var AS=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],US=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],qE=(_,S)=>{S.style.colorScheme=_.mode;for(let[A,N]of AS)S.style.setProperty(A,_.tokens[N]);for(let[A,N,X]of US){let f=_.tokens[X]??"";S.style.setProperty(A,f),S.style.setProperty(N,f)}S.style.setProperty("font-family",_.tokens.font),S.style.setProperty("font-size",_.tokens.fontSize??"0.875rem"),S.style.setProperty("line-height","1.45"),S.style.setProperty("color",_.tokens.foreground)},FT=(_,S)=>{if(qE(_.theme,S),S.dataset)S.dataset.ocSurface=_.surface,S.dataset.ocTheme=_.theme.mode};var RS={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},Q=(_,S)=>`var(--${_}, var(--oc-${RS[_]}, ${S}))`,p=Q("surface-background","transparent"),m_=Q("surface-elevated","transparent"),S_=Q("surface-elevated-foreground","inherit"),q=Q("surface-foreground","inherit"),k=Q("surface-muted-foreground","gray"),MS=Q("surface-muted","transparent"),o=Q("interactive-border","currentColor"),H=Q("interactive-hover","transparent"),a=Q("interactive-active","transparent"),zT=Q("interactive-selection","transparent"),ZT=Q("interactive-selection-foreground","inherit"),d=Q("primary","currentColor"),JT=Q("primary-text","inherit"),HT=Q("error-text","inherit"),IS=Q("font-sans","inherit"),jT=Q("font-mono","monospace"),mE=Q("radius","9px"),bT=`calc(${mE} - 2px)`,yE=`calc(${mE} - 4px)`,x=(_,S,A="transparent")=>`color-mix(in srgb, ${_} ${S}%, ${A})`,hE=`background-image: linear-gradient(${H}, ${H});`,wT=(_,S="0.5px")=>`box-shadow: inset 0 0 0 ${S} ${_}, var(--oc-sdk-field-lift);`,qT="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",gE="box-shadow: var(--oc-sdk-lit);",yT=`inset 0 0.5px 0 0 ${x(q,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,CS=`
:root {
  --oc-sdk-edge: ${x(q,16)};
  --oc-sdk-field-bg: ${m_};
  --oc-sdk-raised-bg: ${p};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${x(q,14)};
  --oc-sdk-field-bg: ${x(p,50,m_)};
  --oc-sdk-raised-bg: ${m_};
  --oc-sdk-field-lift: ${yT};
  --oc-sdk-raised-lift: ${yT};
  --oc-sdk-lit: ${yT};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,g_=(_)=>{let S=Q(`status-${_}`,"currentColor");return`
.oc-sdk[data-tone="${_}"], .oc-sdk [data-tone="${_}"] { --oc-sdk-tone: ${S}; --oc-sdk-tone-text: ${Q(`${_}-text`,"inherit")}; }`},O=(_)=>`calc(${_}rem / 14)`,GS=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { display: inline-flex; align-items: center; justify-content: center; gap: ${O(8)}; height: ${O(32)}; padding: 0 ${O(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${O(6)}; height: ${O(28)}; padding: 0 ${O(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${O(4)}; height: ${O(24)}; padding: 0 ${O(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn > .oc-sdk-spinner-ring { width: ${O(14)}; height: ${O(14)}; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${O(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${O(32)}; padding: 0 ${O(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${O(8)} ${O(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-left: ${O(34)}; padding-right: ${O(34)}; }
.oc-sdk-search-icon { position: absolute; left: ${O(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; right: ${O(6)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${O(24)}; height: ${O(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${O(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${O(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${O(28)}; padding: 0 ${O(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: left; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; gap: ${O(2)}; min-width: ${O(160)}; max-width: calc(100vw - ${O(16)}); max-height: min(${O(320)}, calc(100vh - ${O(16)})); overflow: auto; padding: ${O(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${O(2)} ${O(2)} ${O(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${O(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${O(8)}; width: 100%; padding: ${O(6)} ${O(8)}; font-size: 0.8125rem; text-align: left; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${O(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${O(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${O(8)}; width: 100%; text-align: left; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${O(14)}; height: ${O(14)}; margin-top: ${O(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${O(36)}; height: ${O(20)}; --oc-sdk-thumb-travel: ${O(16)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${O(2)}; left: ${O(2)}; width: ${O(16)}; height: ${O(16)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { display: inline-flex; gap: ${O(2)}; padding: ${O(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${O(6)}; height: ${O(28)}; padding: 0 ${O(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${O(1)} ${O(6)}; font-size: ${O(11)}; font-weight: 500; line-height: ${O(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${O(8)}; width: 100%; padding: ${O(6)} ${O(8)}; text-align: left; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${O(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${O(16)} ${O(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${O(4)}; padding: ${O(40)} ${O(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${O(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${O(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${O(16)}; height: ${O(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${O(12)}; height: ${O(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${O(12)}; padding: ${O(8)} ${O(12)}; border: 1px solid transparent; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${O(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${O(8)}; width: 100%; margin: ${O(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { margin: ${O(4)} 0; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${O(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${O(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${O(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${O(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${O(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${O(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${O(36)}; height: ${O(36)}; right: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${O(44)}; }
  .oc-sdk-check { min-height: ${O(36)}; padding: ${O(8)} 0; }
}
`,cE=`${CS}
.oc-sdk { color: ${q}; font-family: ${IS}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${hE} }
.oc-sdk-mono { font-family: ${jT}; }
.oc-sdk-muted { color: ${k}; }
${g_("success")}${g_("warning")}${g_("error")}${g_("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${d}; --oc-sdk-tone-text: ${JT}; }

.oc-sdk-btn { border-radius: ${bT}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${yE}; }
.oc-sdk-btn[data-variant="default"] { color: ${JT}; background: ${x(d,10,p)}; border-color: ${x(d,12)}; ${gE} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${x(d,16,p)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${x(d,22,p)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${MS}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${H}, ${H}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${a}, ${a}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${S_}; ${qT} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${H}, ${H}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${a}, ${a}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${H}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${a}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${Q("status-error","red")}; color: ${HT}; background: ${x("var(--oc-sdk-tone)",7,p)}; border-color: ${x("var(--oc-sdk-tone)",12)}; ${gE} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${x("var(--oc-sdk-tone)",9,p)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${x("var(--oc-sdk-tone)",11,p)}; box-shadow: none; }

.oc-sdk-field-note { color: ${k}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${HT}; }
.oc-sdk-input { border-radius: ${bT}; background: var(--oc-sdk-field-bg); color: ${S_}; ${wT("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${k}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${H}, ${H}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${wT(x(q,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${wT(Q("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${jT}; }

.oc-sdk-search-icon { color: ${k}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${d}; }
.oc-sdk-search-clear { border-radius: ${yE}; color: ${k}; }
.oc-sdk-search-clear:hover { background: ${H}; color: ${q}; }

.oc-sdk-trigger { border-radius: ${bT}; background: var(--oc-sdk-raised-bg); color: ${S_}; ${qT} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${H}, ${H}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${a}, ${a}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${k}; }
.oc-sdk-trigger-chevron { color: ${k}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${S_}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${m_}; background-clip: padding-box; color: ${S_}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${H}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${zT}; color: ${ZT}; }
.oc-sdk-option-check { color: ${q}; }
.oc-sdk-option[data-destructive="true"] { color: ${HT}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${x(Q("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${k}; }
.oc-sdk-popup-empty { color: ${k}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${o}; border-radius: 4px; color: ${q}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${x(q,60,o)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${o}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${p}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${d}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${hE} }
.oc-sdk-check-desc { color: ${k}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${x(q,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${k}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${q}; }
.oc-sdk-tab[aria-selected="true"] { color: ${ZT}; background: ${zT}; border-color: ${o}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${S_}; background: var(--oc-sdk-raised-bg); ${qT} }
.oc-sdk-tab-count { color: ${k}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${x(q,6)}; color: ${k}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${x("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${H}; }
.oc-sdk-row[aria-selected="true"] { background: ${zT}; color: ${ZT}; }
.oc-sdk-row-lead { font-family: ${jT}; color: ${k}; }
.oc-sdk-row-sub { color: ${k}; }
.oc-sdk-row-meta { color: ${k}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${k}; }

.oc-sdk-empty-body { color: ${k}; }

.oc-sdk-spinner { color: ${k}; }
.oc-sdk-spinner-ring { border-color: ${o}; border-top-color: ${d}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${x("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${k}; }

.oc-sdk-separator { color: ${k}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${x(o,40)}; }

.oc-sdk-progress-label { color: ${k}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${x(q,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${d}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${Q("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${Q("success-text","inherit")}; }

.oc-sdk-text a { color: ${JT}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${x(o,60)}; }
`,Z=`
${s_}
${GS}
${cE}`;var u_=KT(),lE=document.querySelector("#root");if(!lE)throw Error("Missing #root");var gT={},dE=!1,V_=0,y=(_)=>document.querySelector(_),pE=(_)=>String(_??"").replace(/[&<>"']/g,(S)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[S]);async function oE(_,S,A){return u_.serviceRequest({method:_,path:S,body:A===void 0?void 0:JSON.stringify(A)})}async function aE(_){let S=null;try{S=JSON.parse(_.body)}catch{throw Error(`服务返回了非 JSON（HTTP ${_.status}）`)}if(_.status<200||_.status>=300)throw Error(S?.error||`HTTP ${_.status}`);return S}async function mT(_,S){let N=await oE(S===void 0?"GET":"POST",`/gw?path=${encodeURIComponent(_)}`,S);return aE(N)}function n(_,S="ok"){let A=y("#toast");if(!A)return;A.textContent=_,A.className=`show ${S}`,window.setTimeout(()=>{A.className=""},S==="bad"?5000:2600)}function vE(_){let S=y("#banner");if(!S)return;if(!_){S.hidden=!0,S.textContent="";return}S.hidden=!1,S.textContent=_}lE.innerHTML=`
<style>
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{height:100%}
body{margin:0;background:var(--oc-bg,#131210);color:var(--oc-fg,#e6e1d5);font:13px/1.5 var(--oc-font,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif)}
#app{padding:10px;display:flex;flex-direction:column;gap:8px;max-width:640px}
#banner{background:#3a2220;border:1px solid #7d3a35;color:#efa49a;border-radius:8px;padding:7px 10px;font-size:12px}
#banner[hidden]{display:none}
.sec{background:var(--oc-elevated,#1e1c18);border:1px solid var(--oc-border,#35322a);border-radius:10px;padding:9px 12px 10px}
.sec h3{font-size:13px;margin:0 0 7px;color:#e8a87c;font-weight:600}
.row{display:flex;align-items:center;gap:7px;margin:5px 0;font-size:12.5px;flex-wrap:wrap}
.grow{flex:1;min-width:120px}
label.lbl{width:38px;font-size:12px;color:var(--oc-muted,#9a9484);flex:none}
input{width:100%;background:var(--oc-bg,#14120f);color:var(--oc-fg,#e6e1d5);border:1px solid var(--oc-border,#3d392f);border-radius:6px;font:inherit;font-size:12.5px;padding:5px 8px}
input:focus{outline:none;border-color:#8a5a33}
.mstat{font-size:12px;color:var(--oc-muted,#9a9484)}
.mut{font-size:12px;color:var(--oc-muted,#9a9484)}
button{font:inherit;padding:3px 10px;font-size:12.5px;border-radius:7px;border:1px solid var(--oc-border,#3d392f);background:var(--oc-elevated,#2a2721);color:var(--oc-fg,#e6e1d5);cursor:pointer;white-space:nowrap}
button:hover{border-color:var(--oc-muted,#6b6250)}
button:disabled{opacity:.5;cursor:wait}
button.pri{background:#b3542e;border-color:#b3542e;color:#fff}
.authurl{background:var(--oc-bg,#14120f);border:1px solid var(--oc-border,#3d392f);border-radius:6px;padding:5px 7px;margin:6px 0;word-break:break-all;font-size:12px;max-height:96px;overflow:auto}
#toast{position:fixed;left:10px;right:10px;bottom:10px;z-index:40;background:var(--oc-elevated,#222);border:1px solid var(--oc-border,#4a4436);border-radius:9px;padding:8px 12px;font-size:12.5px;line-height:1.45;box-shadow:0 6px 24px #0008;opacity:0;transform:translateY(8px);pointer-events:none;transition:opacity .15s,transform .15s;max-height:40%;overflow:auto}
#toast.show{opacity:1;transform:none}
#toast.bad{border-color:#7d3a35;color:#efa49a}
</style>
<div id="app">
  <div id="banner" hidden></div>
  <div class="sec" id="sec-px">
    <h3>1 · 代理出口 / 控制口（host:port，清空=直连）</h3>
    <div class="row"><label class="lbl" for="pxHttp">出口</label><span class="grow"><input id="pxHttp" type="text" /></span><button id="pxHttpSave">保存</button></div>
    <div class="row"><label class="lbl" for="pxCtl">控制口</label><span class="grow"><input id="pxCtl" type="text" /></span><button id="pxCtlSave">保存</button></div>
    <div class="row"><span class="mstat">保存后自动重启代理生效（约 10 秒）。</span></div>
  </div>
  <div class="sec" id="sec-qw">
    <h3>2 · 千问授权（OAuth）</h3>
    <div class="row"><button class="pri" id="authStart">授权登录</button><span class="mstat">走完自动入库，授权链接显示在下方</span></div>
    <div id="authBox"></div>
  </div>
</div>
<div id="toast"></div>
`;function PS(){let _=y("#pxHttp");if(_)_.value=gT.proxy||"";let S=y("#pxCtl");if(S)S.value=gT.ctl||""}async function cT(){try{let _=await oE("GET","/overview"),S=await aE(_);if(!S.ok)throw Error(S.error||"网关无响应");vE(""),gT=S.node||{},PS()}catch(_){vE(`反代管理数据读取失败：${_.message}`)}}async function uE(_){let S=_==="MUSE_PROXY_HTTP"?"#pxHttp":"#pxCtl",A=(document.querySelector(S)?.value||"").trim();if(A&&!/^[^:\s]+:\d+$/.test(A)){n("格式应为 host:port，清空=直连","bad");return}try{let N=await mT("/admin/api/secrets/set",{k:_,v:A});if(N.ok===!1)throw Error(N.error||"保存失败");n(N.message||"已写入并重启代理"),window.setTimeout(()=>void cT(),2500)}catch(N){n(`保存失败：${N.message}`,"bad")}}async function LS(){let _=y("#authBox");if(!_)return;_.innerHTML='<div class="mut" style="margin-top:6px">正在生成授权链接…</div>';try{let S=await mT("/admin/api/login/start",{});if(!S.url||!S.flowId)throw Error(S.error||"没有拿到授权链接");let{flowId:A,url:N}=S;_.innerHTML=`<div class="mut" style="margin-top:6px">打开授权链接完成登录，自动检测入库（5 分钟有效）：</div>
      <div class="authurl">${pE(N)}</div>
      <div class="row"><button id="authCopy">复制链接</button><button class="pri" id="authOpen">打开授权页</button><span class="mut" id="authMsg">等待授权…</span></div>`,y("#authCopy")?.addEventListener("click",()=>void u_.writeClipboard(N).then(()=>n("链接已复制")).catch(()=>n("复制失败","bad"))),y("#authOpen")?.addEventListener("click",()=>void u_.openUrl(N).catch(()=>n("打开失败","bad"))),window.clearInterval(V_);let X=Date.now();V_=window.setInterval(()=>{(async()=>{if(Date.now()-X>300000){window.clearInterval(V_);let f=y("#authMsg");if(f)f.textContent="授权超时，请重新生成";return}try{if((await mT(`/admin/api/login/poll?flowId=${encodeURIComponent(A)}`)).status==="ok"){window.clearInterval(V_);let K=y("#authMsg");if(K)K.textContent="授权成功，账号已添加";n("账号已添加"),await cT()}}catch(f){window.clearInterval(V_);let K=y("#authMsg");if(K)K.textContent=f.message}})()},3000)}catch(S){_.innerHTML=`<div style="color:#e08a80;margin-top:6px">生成授权链接失败：${pE(S.message)}</div>`}}function fS(){y("#pxHttpSave")?.addEventListener("click",()=>void uE("MUSE_PROXY_HTTP")),y("#pxCtlSave")?.addEventListener("click",()=>void uE("MUSE_PROXY_CTL")),y("#authStart")?.addEventListener("click",()=>void LS()),cT()}u_.onReady((_)=>{if(FT(_,document.documentElement),dE)return;dE=!0,fS()});})();
