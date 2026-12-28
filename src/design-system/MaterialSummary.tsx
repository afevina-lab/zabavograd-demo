import {Icon} from '../visual/primitives/Icon.tsx';
/** Words shown in the shared lesson preview; no second title or redundant CTA. */
export function MaterialSummary({items,onRemove,empty='Выберите тему или измените условия подбора.'}:{items:{label:string}[];onRemove?:(index:number)=>void;empty?:string}){
 return <p className={items.length?'setup-material-summary':'setup-preview-message'}>{items.length?items.map((item,i)=><span className="v-word-chip v-chip--material" key={i}>{item.label}{onRemove&&<button type="button" className="v-chip-remove" title={'Убрать '+item.label} aria-label={'Убрать из материала '+item.label} onClick={()=>onRemove(i)}><Icon name="X"/></button>}</span>):empty}</p>;
}
