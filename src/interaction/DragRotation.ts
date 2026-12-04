const clamp = (value:number, min:number, max:number) => Math.max(min,Math.min(max,value));
export const DRAG_THRESHOLD = 6; // CSS pixels; independent of renderer DPR.

/** Pure motion state, advanced by the existing useFrame callback, never its own loop. */
export class DragRotation {
  pointerId: number | null = null;
  dragged = false;
  targetYaw = 0; targetPitch = 0;
  currentYaw = 0; currentPitch = 0;
  velocityYaw = 0; velocityPitch = 0;
  private startX = 0; private startY = 0;
  private lastX = 0; private lastY = 0; private lastTime = 0;

  begin(id:number,x:number,y:number,time:number) {
    if (this.pointerId !== null) return false;
    this.stopMotion();
    this.pointerId=id;this.dragged=false;
    this.startX=this.lastX=x;this.startY=this.lastY=y;this.lastTime=time;
    return true;
  }
  move(id:number,x:number,y:number,time:number) {
    if(id!==this.pointerId)return false;
    if(x===this.lastX && y===this.lastY)return this.dragged;
    const wasDragging=this.dragged;
    this.dragged ||= Math.hypot(x-this.startX,y-this.startY)>=DRAG_THRESHOLD;
    const dx=x-(wasDragging?this.lastX:this.startX),dy=y-(wasDragging?this.lastY:this.startY);
    const dt=clamp((time-this.lastTime)/1000,1/240,.08);
    this.lastX=x;this.lastY=y;this.lastTime=time;
    if(!this.dragged)return false;
    this.targetYaw+=dx*.011;
    this.targetPitch=clamp(this.targetPitch+dy*.008,-.75,.75);
    this.velocityYaw=clamp(this.velocityYaw*.4+dx*.011/dt*.6,-4,4);
    this.velocityPitch=clamp(this.velocityPitch*.4+dy*.008/dt*.6,-3,3);
    return true;
  }
  end(id:number,time:number,cancel=false) {
    if(id!==this.pointerId)return false;
    this.pointerId=null;
    if(cancel||!this.dragged||time-this.lastTime>100)this.velocityYaw=this.velocityPitch=0;
    return this.dragged;
  }
  stopMotion() {
    this.velocityYaw=this.velocityPitch=0;
    this.targetYaw=this.currentYaw;this.targetPitch=this.currentPitch;
  }
  update(dt:number) {
    dt=clamp(dt,0,.05);
    if(this.pointerId===null){
      // Integrate exponential drag analytically so inertia is frame-rate independent.
      const decay=Math.exp(-6*dt),distance=(1-decay)/6;
      this.targetYaw+=this.velocityYaw*distance;
      this.targetPitch=clamp(this.targetPitch+this.velocityPitch*distance,-.75,.75);
      this.velocityYaw*=decay;this.velocityPitch*=decay;
      if(Math.abs(this.velocityYaw)<.008)this.velocityYaw=0;
      if(Math.abs(this.velocityPitch)<.008||Math.abs(this.targetPitch)>=.75)this.velocityPitch=0;
    }
    const blend=1-Math.exp(-10*dt);
    this.currentYaw+=(this.targetYaw-this.currentYaw)*blend;
    this.currentPitch+=(this.targetPitch-this.currentPitch)*blend;
    const moving=this.velocityYaw!==0||this.velocityPitch!==0||Math.abs(this.currentYaw-this.targetYaw)>.00001||Math.abs(this.currentPitch-this.targetPitch)>.00001;
    if(!moving){this.currentYaw=this.targetYaw;this.currentPitch=this.targetPitch;}
    return moving;
  }
}
