(async () => {
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  const wait = async (condition, ms=40000) => {
    const end=Date.now()+ms;
    while (!condition()) {
      if (Date.now()>end) throw new Error('Timeout: '+document.querySelector('.bio-copy')?.textContent);
      await new Promise(resolve=>setTimeout(resolve,150));
    }
  };
  let tick, requested=false;
  // Что вернул нативный Vision: сколько кадров, за сколько мс, сколько лиц и какой поворот головы.
  const vision={calls:0,ms:[],faces:[],pose:null,error:null};
  const openDetector=window.polarPose.openDetector;
  window.polarPose.openDetector=async(...args)=>{
    const detector=await openDetector(...args);
    const detect=detector.detectForVideo.bind(detector);
    detector.detectForVideo=async(...frame)=>{
      const started=performance.now();
      try{
        const result=await detect(...frame);
        vision.calls++;vision.ms=[...vision.ms,Math.round(performance.now()-started)].slice(-6);
        vision.faces=[...vision.faces,result.faceLandmarks.length].slice(-6);
        if(result.faceLandmarks[0]?.pose)vision.pose=result.faceLandmarks[0].pose;
        return result;
      }catch(error){vision.error=String(error);throw error}
    };
    return detector;
  };
  const diagnostics=()=>{
    const video=document.querySelector('.bio-video');
    const stage=document.querySelector('.bio-stage');
    return {phase:stage?.dataset.phase,cause:stage?.dataset.error,requested,vision,
      status:document.querySelector('.bio-mode span')?.textContent,note:document.querySelector('.bio-camera-note')?.textContent,
      stream:video?.srcObject?.getVideoTracks().map(t=>({state:t.readyState,muted:t.muted})),
      size:[video?.videoWidth,video?.videoHeight],ready:video?.readyState,
      bridge:!!window.webkit?.messageHandlers?.smileFace,origin:location.origin};
  };
  try {
    check(window.Capacitor.getPlatform()==='ios', 'This test must run in Capacitor WKWebView');
    check(location.protocol==='capacitor:', 'Expected bundled app assets');
    check(!!window.webkit?.messageHandlers?.smileFace,'Native Vision bridge missing');
    check(typeof navigator.mediaDevices?.getUserMedia==='function', 'Camera capture is unavailable');
    const picture=new Image();
    picture.src='fixture.jpg';
    await picture.decode();
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=512;
    const ctx=canvas.getContext('2d');
    let faceVisible=false;
    const crop=Math.floor(Math.min(picture.width,picture.height)*2/3);
    const draw=()=>{ctx.fillRect(0,0,512,512);if(faceVisible)ctx.drawImage(picture,(picture.width-crop)/2,0,crop,crop,0,0,512,512);};
    document.body.append(canvas);
    canvas.style.cssText='position:fixed;left:0;bottom:0;width:1px;height:1px;pointer-events:none';
    draw();
    tick=setInterval(draw,80);
    const stream=canvas.captureStream(12);

    Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async constraints=>{
      check(constraints.audio===false && constraints.video.facingMode.ideal==='user','Unexpected capture request');
      requested=true;return stream;
    }});
    const open=document.createElement('button');
    open.dataset.action='registration';
    document.body.append(open);open.click();open.remove();
    const stage=()=>document.querySelector('.bio-stage')?.dataset.phase;
    await wait(()=>stage()==='align'||stage()==='error',90000);
    check(requested && stage()==='align','Video/model initialization: '+document.querySelector('.bio-copy')?.textContent);
    await new Promise(resolve=>setTimeout(resolve,1200));
    check(stage()==='align','Blank stream advanced');
    faceVisible=true;
    await wait(()=>stage()==='scan',60000);
    check(document.querySelector('.direction-icon').textContent==='←','First movement was not announced');
    check(document.querySelector('.bio-video').videoWidth>0,'No decoded video frames');
    check(document.querySelector('.bio-trace path').getAttribute('d')?.length>40,'Missing real landmark geometry');
    const voice=new Audio('pose/voice/left.wav');
    await voice.play();
    await wait(()=>voice.currentTime>0 || voice.ended);
    voice.pause();
    document.querySelector('#sheet .close').click();
    await wait(()=>stream.getTracks().every(t=>t.readyState==='ended'));
    window.smileWKResult={ok:true,platform:navigator.userAgent,origin:location.href,video:true,landmarks:true,blankRejected:true,voice:true,stopped:true,input:'synthetic video stream',safeTop:document.querySelector('.phone-scroll')?getComputedStyle(document.querySelector('.phone-scroll')).paddingTop:null,vision};
  } catch(error) {
    window.smileWKResult={ok:false,error:String(error),diagnostics:diagnostics(),ui:document.querySelector('.bio-copy')?.textContent};
  } finally { clearInterval(tick); }
})();
