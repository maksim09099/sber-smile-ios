(function poseEngine(){
  'use strict';
  const actions = [
    {id:'left', text:'Поверни голову влево', hint:'Плавно повернись к своему левому плечу.', sign:1,axis:'yaw',min:16},
    {id:'right', text:'Поверни голову вправо', hint:'Теперь повернись к правому плечу.', sign:-1,axis:'yaw',min:16},
    {id:'down', text:'Опусти подбородок', hint:'Слегка наклони голову вперёд.', sign:1,axis:'pitch',min:11},
    {id:'up', text:'Подними подбородок', hint:'Немного отклони голову назад.', sign:-1,axis:'pitch',min:11}
  ];
  function asset(path) {
    return window.polarEmbeddedAssets?.[path] || new URL(path, document.baseURI).href;
  }
  // options.blendshapes — оценки мимики (улыбка) для входа в банк улыбкой.
  async function openDetector(options = {}) {
    if (window.Capacitor?.getPlatform() === 'ios') {
      const handler = window.webkit?.messageHandlers?.smileFace;
      if (!handler) throw new Error('SmileVision bridge missing from WKWebView');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Camera frame canvas unavailable');
      return {
        async detectForVideo(video) {
          const width = Math.min(384, video.videoWidth);
          const height = Math.max(1, Math.round(width * video.videoHeight / video.videoWidth));
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width; canvas.height = height;
          }
          ctx.drawImage(video, 0, 0, width, height);
          const jpeg = canvas.toDataURL('image/jpeg', 0.88).split(',')[1];
          const faces = await handler.postMessage(jpeg);
          return {faceLandmarks: faces};
        },
        close() { canvas.width = canvas.height = 0; }
      };
    }
    const {FaceLandmarker} = await import(asset('pose/vision-module.js'));
    return FaceLandmarker.createFromOptions({
      wasmLoaderPath:asset('pose/vision-wasm.js'),
      wasmBinaryPath:asset('pose/vision.wasm')
    },{
      baseOptions:{modelAssetPath:asset('pose/face.task'),delegate:'CPU'},
      runningMode:'VIDEO', numFaces:2, minFaceDetectionConfidence:.60,
      minFacePresenceConfidence:.60, minTrackingConfidence:.55,
      outputFaceBlendshapes:!!options.blendshapes
    });
  }
  function measure(face,width,height) {
    // MediaPipe z is measured in units of image width. Work in unmirrored camera coordinates.
    const a=face[33], b=face[263], chin=face[152], nose=face[1];
    if(!a||!b||!chin||!nose||!width||!height)return null;
    const side=[b.x-a.x,(b.y-a.y)*height/width,b.z-a.z];
    const vertical=[chin.x-(a.x+b.x)/2,(chin.y-(a.y+b.y)/2)*height/width,chin.z-(a.z+b.z)/2];
    const nx=side[1]*vertical[2]-side[2]*vertical[1];
    const ny=side[2]*vertical[0]-side[0]*vertical[2];
    const nz=side[0]*vertical[1]-side[1]*vertical[0];
    if(nz<.001||Math.hypot(...side)<.077||nose.x<.15||nose.x>.85||nose.y<.12||nose.y>.88)return null;
    const deg=180/Math.PI;
    return {yaw:Math.atan2(-nx,nz)*deg,pitch:Math.atan2(-ny,Math.hypot(nx,nz))*deg};
  }
  function sequence() {
    let step=-1, neutral=null, since=null, last=0, samples=0, yawSum=0, pitchSum=0;
    function clearHold(){since=null;samples=0;yawSum=0;pitchSum=0}
    return {
      get step(){return step},
      update(pose,t) {
        if(step===actions.length)return {step,progress:1};
        if(!pose||t-last>650)clearHold();
        last=t;
        if(!pose)return {step,progress:0};
        const action=actions[step];
        const neutralFrame=step<0;
        const aligned=neutralFrame
          ? Math.abs(pose.yaw)<17 && Math.abs(pose.pitch)<32
          : (pose[action.axis]-neutral[action.axis])*action.sign>=action.min;
        if(!aligned){clearHold();return {step,progress:0}}
        if(since===null)since=t;
        samples++;yawSum+=pose.yaw;pitchSum+=pose.pitch;
        const elapsed=t-since, threshold=neutralFrame?650:420;
        if(elapsed<threshold||samples<3)return {step,progress:Math.min(1,elapsed/threshold)};
        if(neutralFrame)neutral={yaw:yawSum/samples,pitch:pitchSum/samples};
        step++;clearHold();return {step,progress:0};
      }
    };
  }
  window.polarPose={actions,asset,measure,sequence,openDetector};
})();
