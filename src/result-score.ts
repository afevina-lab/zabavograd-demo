export function starsForScore(correct:number,total:number){return total>0&&correct*100>=80*total?3:total>0&&correct*100>=60*total?2:total>0&&correct*100>=30*total?1:0;}
