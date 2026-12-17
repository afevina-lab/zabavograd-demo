export function RuleHeading({label,add,expanded}:{label:string;add:()=>void;expanded?:boolean}){
 return <div className="v-rule-heading"><strong>{label}</strong>
  <button type="button" className="v-control-button v-icon-button" aria-label={label} aria-expanded={expanded} onClick={add}>+</button>
 </div>
}

export function RuleChip({label,remove,edit}:{label:string;remove:()=>void;edit?:()=>void}){
 return <span className="v-rule-chip">
  {edit?<button type="button" onClick={edit}>{label}</button>:label}
  <button type="button" className="v-rule-remove" aria-label={'Убрать '+label} onClick={remove}>×</button>
 </span>
}
