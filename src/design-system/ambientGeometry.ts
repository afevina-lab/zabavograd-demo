export function ambientStar(index:number){
 return {x:(index*37+7)%97,y:(index*53+11)%95,
  size:(index%3+1)*4+6,swayOffset:index*900,twinkleDelay:index*650};
}
