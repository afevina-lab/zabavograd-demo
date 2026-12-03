import type {HTMLAttributes,Ref} from 'react';
/** One transform owner for game objects only; scenery stays fixed; callers may set the measured origin. */
export function SceneCamera({className='v-scene-camera',...props}:HTMLAttributes<HTMLDivElement>&{ref?:Ref<HTMLDivElement>}){
 return <div {...props} className={['v-scene-camera',className].filter(Boolean).join(' ')}/>;
}

