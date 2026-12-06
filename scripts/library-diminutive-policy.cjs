'use strict';
function diminutive(e){
 const m=e.morphology?.data||{},review=m.form_reviews?.diminutive;
 if(['disputed','rejected'].includes(review?.status)||review?.disputed||e.editorial?.disputed||['disputed','rejected'].includes(e.editorial?.status))return undefined;
 return m.diminutive|| (m.external_diminutive?.status==='machine_checked'?m.external_diminutive.value:undefined);
}
module.exports={diminutive};
