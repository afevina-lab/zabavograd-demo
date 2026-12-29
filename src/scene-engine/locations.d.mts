export const LOCATIONS:Record<string,unknown>;
export function mountLocation(element:HTMLElement,id:string,options?:{base?:string;reducedMotion?:boolean}):{setTime(time:number):void;destroy():void};

export type LocationNode={
 id:string;
 visible:boolean;
 opacity:number;
 matrix:[number,number,number,number,number,number];
 source:{type:string;asset?:string;width:number;height:number;radius?:number;color?:string;
  parent?:string;mask?:string};
};
export function compileLocation(id:string,width:number,height:number,options?:{time?:number;reducedMotion?:boolean}):{
 nodes:LocationNode[];fill:string;
};
